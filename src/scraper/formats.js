"use strict";

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function toCSV(items) {
  const head = "title,link,description,pubDate,category,source,lang";
  const row = (i) => [i.title, i.link, i.description, i.pubDate, i.category, i.source && i.source.name, i.source && i.source.lang]
    .map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(",");
  return [head, ...items.map(row)].join("\n");
}

function toXML(items, meta = {}) {
  const itemsXml = items.map((i) => `
    <item>
      <title>${esc(i.title)}</title>
      <link>${esc(i.link)}</link>
      <description>${esc(i.description)}</description>
      <pubDate>${esc(i.pubDate)}</pubDate>
      <category>${esc(i.category)}</category>
      <source>${esc(i.source && i.source.name)}</source>
      <language>${esc(i.source && i.source.lang)}</language>
      ${i.image ? `<enclosure url="${esc(i.image)}" type="image/jpeg" />` : ""}
    </item>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>NewsAPI - ${esc(meta.category || "top")}</title>
  <link>${esc(meta.link || "/")}</link>
  <description>Multi-source Bangla and English news feed</description>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  ${itemsXml}
</channel></rss>`;
}

module.exports = { toCSV, toXML };
