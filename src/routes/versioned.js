"use strict";

const versions = new Map();
let defaultVersion = "v1";

function register(version, handler, options = {}) {
  if (!versions.has(version)) {
    versions.set(version, {
      handler,
      deprecated: options.deprecated || false,
      sunsetDate: options.sunsetDate || null,
      deprecatedAt: options.deprecatedAt || null,
      releasedAt: options.releasedAt || new Date().toISOString()
    });
  }
}

function setDefault(version) {
  defaultVersion = version;
}

function get(version) {
  return versions.get(version) || null;
}

function getDefault() {
  return versions.get(defaultVersion) || null;
}

function list() {
  const out = [];
  for (const [name, info] of versions.entries()) {
    out.push({
      version: name,
      default: name === defaultVersion,
      deprecated: info.deprecated,
      sunsetDate: info.sunsetDate,
      deprecatedAt: info.deprecatedAt,
      releasedAt: info.releasedAt
    });
  }
  return out;
}

function middleware(versionName) {
  return (req, res, next) => {
    const info = versions.get(versionName);

    if (!info) {
      return res.status(404).json({
        status: false,
        error: {
          code: "VERSION_NOT_FOUND",
          message: `API version ${versionName} not found`,
          available: [...versions.keys()]
        }
      });
    }

    req.apiVersion = versionName;
    res.setHeader("API-Version", versionName);

    if (info.deprecated) {
      res.setHeader("Deprecation", "true");
      if (info.sunsetDate) {
        res.setHeader("Sunset", new Date(info.sunsetDate).toUTCString());
      }
      res.setHeader("Warning", `299 - "This API version is deprecated. Please migrate."`);
    }

    next();
  };
}

module.exports = {
  register,
  setDefault,
  get,
  getDefault,
  list,
  middleware,
  get defaultVersion() { return defaultVersion; }
};
