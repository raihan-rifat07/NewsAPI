"use strict";

const { createHash } = require("crypto");

module.exports = function etag() {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      try {
        const hash = createHash("sha1").update(JSON.stringify(body)).digest("base64url");
        const tag = `"${hash}"`;
        res.setHeader("ETag", tag);
        const inm = req.headers["if-none-match"];
        if (inm && (inm === tag || inm === "*" || inm.includes(tag))) {
          return res.status(304).end();
        }
      } catch {}
      return originalJson(body);
    };
    next();
  };
};
