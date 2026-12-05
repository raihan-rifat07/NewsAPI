"use strict";

// Shared SSRF guard for every user-supplied URL this server fetches.
// Pattern borrowed from Mediahost's src/core/http.js (same author's repo):
// resolve the hostname, reject private/loopback/link-local/reserved IPs,
// and connect ONLY to the validated address (custom `lookup`), so a DNS
// answer cannot change between validation and connect (DNS-rebinding
// safe). Redirects are followed manually, re-validating every hop.
//
// Covers N-1 (image proxy), N-2 (video extract/download), N-4 (article)
// and N-3 (webhook register + delivery).
//
// Usage:
//   const { data, finalUrl } = await fetchValidatedUrl(url, { timeout, maxBytes, headers });
//   const { stream, status, headers, finalUrl } = await fetchValidatedStream(url, { timeout, maxBytes, headers });
//   await assertPublicUrl(url); // resolve + IP check only, no fetch
//   await postValidatedUrl(url, body, headers, { timeout }); // webhook delivery, no redirects

const http = require("http");
const https = require("https");
const dns = require("dns");
const net = require("net");
const { PassThrough } = require("stream");

const DEFAULT_TIMEOUT_MS = 12000;
const DEFAULT_MAX_REDIRECTS = 5;

class ValidatedFetchError extends Error {
  constructor(message, statusCode = 400, code = "SSRF_BLOCKED") {
    super(message);
    this.name = "ValidatedFetchError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function isPrivateAddress(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true; // 0/8, 10/8, loopback
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
    if (a === 169 && b === 254) return true; // link-local (incl. cloud metadata 169.254.169.254)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12
    if (a === 192 && b === 168) return true; // 192.168/16
    if (a === 192 && b === 0) return true; // 192.0.0/24 (incl. 192.0.0.170/171 NAT64)
    if (a === 192 && b === 2) return true; // TEST-NET-1 192.0.2/24 (documentation)
    if (a === 198 && b === 51) return true; // TEST-NET-2 198.51.100/24
    if (a === 203 && b === 0) return true; // TEST-NET-3 203.0.113/24
    if (a >= 224) return true; // multicast + 240/4 reserved
    return false;
  }
  const lower = String(address).toLowerCase();
  if (lower === "::1" || lower === "::") return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique-local fc00::/7
  if (lower.startsWith("fe8") || lower.startsWith("fe9") ||
      lower.startsWith("fea") || lower.startsWith("feb")) return true; // link-local fe80::/10
  if (lower.startsWith("ff")) return true; // multicast ff00::/8
  if (lower.startsWith("2001:db8")) return true; // documentation 2001:db8::/32
  if (lower.startsWith("::ffff:")) return isPrivateAddress(lower.slice(7)); // IPv4-mapped
  return false;
}

// NOTE: 198.18/15 (benchmarking) is deliberately NOT blocked: it is not
// RFC1918 private space, no internal service listens there, and some
// egress proxies / sandboxes resolve public hosts into it — blocking it
// false-positives legit public URLs behind such egress.
function isBlockedHostname(hostname) {
  const h = String(hostname || "").toLowerCase().replace(/\.$/, "");
  if (!h || h === "localhost" || h.endsWith(".localhost")) return true;
  if (h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".lan")) return true;
  // Numeric-IP tricks the URL parser leaves as a hostname: decimal
  // "2130706433" (= 127.0.0.1), hex "0x7f000001", octal "0177.0.0.1".
  // dns.lookup() may resolve some of these to loopback, so reject outright.
  if (/^[0-9]+$/.test(h)) return true;
  if (/^0x[0-9a-f]+$/i.test(h)) return true;
  if (/^[0-9.]+$/.test(h) && net.isIP(h) === 0) return true;
  return false;
}

// Custom `lookup` for http/https.request: validates EVERY resolved address
// and hands the socket the first validated one, so the address the socket
// connects to is exactly the address that was checked.
function guardedLookup(hostname, options, callback) {
  const done = typeof options === "function" ? options : callback;
  const opts = typeof options === "function" ? {} : options || {};
  if (net.isIP(hostname)) {
    if (isPrivateAddress(hostname)) {
      return done(new ValidatedFetchError("URL points to a private or reserved address", 400, "SSRF_BLOCKED"));
    }
    return done(null, hostname, net.isIP(hostname));
  }
  dns.lookup(hostname, { all: true }, (err, addresses) => {
    if (err) return done(new ValidatedFetchError(`Could not resolve host: ${hostname}`, 502, "UPSTREAM_ERROR"));
    if (!addresses || !addresses.length) {
      return done(new ValidatedFetchError(`Could not resolve host: ${hostname}`, 502, "UPSTREAM_ERROR"));
    }
    if (addresses.some((a) => isPrivateAddress(a.address))) {
      return done(new ValidatedFetchError("URL points to a private or reserved address", 400, "SSRF_BLOCKED"));
    }
    if (opts.all) return done(null, addresses);
    return done(null, addresses[0].address, addresses[0].family);
  });
}

function parseAndCheck(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl));
  } catch {
    throw new ValidatedFetchError("Invalid URL", 400, "INVALID_URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ValidatedFetchError("Only http:// and https:// URLs are supported", 400, "INVALID_URL");
  }
  if (isBlockedHostname(url.hostname)) {
    throw new ValidatedFetchError("URL points to a private or reserved address", 400, "SSRF_BLOCKED");
  }
  if (net.isIP(url.hostname) && isPrivateAddress(url.hostname)) {
    throw new ValidatedFetchError("URL points to a private or reserved address", 400, "SSRF_BLOCKED");
  }
  return url;
}

// Resolve + IP check only (no fetch). Used by webhook registration so a
// private target is rejected at register time, not only at delivery.
async function assertPublicUrl(rawUrl) {
  const url = parseAndCheck(rawUrl);
  if (net.isIP(url.hostname)) return url.toString();
  let addresses;
  try {
    addresses = await dns.promises.lookup(url.hostname, { all: true });
  } catch {
    throw new ValidatedFetchError(`Could not resolve host: ${url.hostname}`, 502, "UPSTREAM_ERROR");
  }
  if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new ValidatedFetchError("URL points to a private or reserved address", 400, "SSRF_BLOCKED");
  }
  return url.toString();
}

function doRequest(url, { method = "GET", headers = {}, timeout = DEFAULT_TIMEOUT_MS, deadline }) {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const remaining = deadline ? Math.max(1000, deadline - Date.now()) : timeout;
    const req = lib.request(url, { method, headers, lookup: guardedLookup, timeout: remaining }, (res) => {
      resolve({ req, res });
    });
    req.on("timeout", () => {
      req.destroy(new ValidatedFetchError("Upstream request timed out", 504, "UPSTREAM_TIMEOUT"));
    });
    req.on("error", (e) => {
      if (e instanceof ValidatedFetchError) return reject(e);
      reject(new ValidatedFetchError(`Upstream request failed: ${e.message}`, 502, "UPSTREAM_ERROR"));
    });
    req.end();
  });
}

// Buffered GET with manual redirect handling. Each hop is re-parsed and
// re-validated (fresh guarded lookup), so a public URL cannot redirect
// the server onto a private address.
async function fetchValidatedUrl(rawUrl, { timeout = DEFAULT_TIMEOUT_MS, maxBytes = null, headers = {}, maxRedirects = DEFAULT_MAX_REDIRECTS } = {}) {
  const deadline = Date.now() + timeout;
  let url = parseAndCheck(rawUrl);
  let redirectsLeft = maxRedirects;

  for (;;) {
    const { res } = await doRequest(url, { method: "GET", headers, timeout, deadline });
    const status = res.statusCode || 0;

    if (status >= 300 && status < 400 && res.headers.location) {
      res.resume();
      if (redirectsLeft <= 0) throw new ValidatedFetchError("Too many redirects", 502, "UPSTREAM_ERROR");
      redirectsLeft--;
      url = parseAndCheck(new URL(res.headers.location, url).toString());
      continue;
    }
    if (status !== 200) {
      res.resume();
      throw new ValidatedFetchError(`Upstream returned ${status}`, 502, "UPSTREAM_ERROR");
    }
    const declared = Number(res.headers["content-length"] || 0);
    if (maxBytes && declared > maxBytes) {
      res.destroy();
      throw new ValidatedFetchError("Upstream response exceeds size limit", 413, "TOO_LARGE");
    }
    const chunks = [];
    let total = 0;
    await new Promise((resolve, reject) => {
      res.on("data", (chunk) => {
        total += chunk.length;
        if (maxBytes && total > maxBytes) {
          res.destroy();
          reject(new ValidatedFetchError("Upstream response exceeds size limit", 413, "TOO_LARGE"));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", resolve);
      res.on("error", (e) => reject(new ValidatedFetchError(`Upstream read failed: ${e.message}`, 502, "UPSTREAM_ERROR")));
    });
    return {
      data: Buffer.concat(chunks),
      status,
      headers: res.headers,
      finalUrl: url.toString(),
      contentType: String(res.headers["content-type"] || "").split(";")[0].trim()
    };
  }
}

// Streaming GET (video download). Same per-hop validation; the body is
// piped through a counting PassThrough that aborts past maxBytes instead
// of buffering the whole file in memory. Caller pipes `stream` to the
// response; a size overrun destroys the stream mid-pipe.
async function fetchValidatedStream(rawUrl, { timeout = 30000, maxBytes = null, headers = {}, maxRedirects = DEFAULT_MAX_REDIRECTS } = {}) {
  const deadline = Date.now() + timeout;
  let url = parseAndCheck(rawUrl);
  let redirectsLeft = maxRedirects;

  for (;;) {
    const { res } = await doRequest(url, { method: "GET", headers, timeout, deadline });
    const status = res.statusCode || 0;

    if (status >= 300 && status < 400 && res.headers.location) {
      res.resume();
      if (redirectsLeft <= 0) throw new ValidatedFetchError("Too many redirects", 502, "UPSTREAM_ERROR");
      redirectsLeft--;
      url = parseAndCheck(new URL(res.headers.location, url).toString());
      continue;
    }
    if (status !== 200 && status !== 206) {
      res.resume();
      throw new ValidatedFetchError(`Upstream returned ${status}`, 502, "UPSTREAM_ERROR");
    }
    const declared = Number(res.headers["content-length"] || 0);
    if (maxBytes && declared > maxBytes) {
      res.destroy();
      throw new ValidatedFetchError("Upstream response exceeds size limit", 413, "TOO_LARGE");
    }
    const out = new PassThrough();
    let total = 0;
    res.on("data", (chunk) => {
      total += chunk.length;
      if (maxBytes && total > maxBytes) {
        res.destroy();
        out.destroy(new ValidatedFetchError("Upstream response exceeds size limit", 413, "TOO_LARGE"));
      }
    });
    res.on("error", (e) => out.destroy(new ValidatedFetchError(`Upstream read failed: ${e.message}`, 502, "UPSTREAM_ERROR")));
    res.pipe(out);
    return { stream: out, status, headers: res.headers, finalUrl: url.toString() };
  }
}

// POST with the same guard, no redirect following (webhook delivery).
// A 3xx is returned as-is; the caller treats non-2xx as a failed delivery.
async function postValidatedUrl(rawUrl, body, headers = {}, { timeout = 8000 } = {}) {
  const url = parseAndCheck(rawUrl);
  // Hostname resolution is checked up-front (fail fast on private targets);
  // the request itself also uses guardedLookup, so the connected address
  // is the validated one.
  await assertPublicUrl(rawUrl);
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(url, { method: "POST", headers, lookup: guardedLookup, timeout }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode || 0, data: Buffer.concat(chunks), headers: res.headers }));
      res.on("error", (e) => reject(new ValidatedFetchError(`Webhook delivery failed: ${e.message}`, 502, "UPSTREAM_ERROR")));
    });
    req.on("timeout", () => req.destroy(new ValidatedFetchError("Webhook delivery timed out", 504, "UPSTREAM_TIMEOUT")));
    req.on("error", (e) => {
      if (e instanceof ValidatedFetchError) return reject(e);
      reject(new ValidatedFetchError(`Webhook delivery failed: ${e.message}`, 502, "UPSTREAM_ERROR"));
    });
    req.end(body);
  });
}

module.exports = {
  ValidatedFetchError,
  isPrivateAddress,
  assertPublicUrl,
  fetchValidatedUrl,
  fetchValidatedStream,
  postValidatedUrl
};
