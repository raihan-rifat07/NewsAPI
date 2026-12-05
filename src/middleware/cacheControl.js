"use strict";

module.exports = function cacheControl(opts = {}) {
  const { maxAge = 60, swr = 300, immutable = false, isPublic = true } = opts;
  return (req, res, next) => {
    if (!res.getHeader("Cache-Control")) {
      const parts = [];
      parts.push(isPublic ? "public" : "private");
      parts.push(`max-age=${maxAge}`);
      if (swr) parts.push(`stale-while-revalidate=${swr}`);
      if (immutable) parts.push("immutable");
      res.setHeader("Cache-Control", parts.join(", "));
    }
    next();
  };
};
