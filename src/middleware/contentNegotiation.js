"use strict";

const ACCEPT = {
  "application/json": "json",
  "application/rss+xml": "rss",
  "application/xml": "xml",
  "text/xml": "xml",
  "text/csv": "csv"
};

module.exports = function contentNegotiation() {
  return (req, res, next) => {
    const explicit = req.query.format;
    if (explicit) {
      req.outputFormat = String(explicit).toLowerCase();
      return next();
    }
    const accept = String(req.headers.accept || "").toLowerCase();
    for (const [mime, fmt] of Object.entries(ACCEPT)) {
      if (accept.includes(mime)) {
        req.outputFormat = fmt;
        return next();
      }
    }
    req.outputFormat = "json";
    next();
  };
};
