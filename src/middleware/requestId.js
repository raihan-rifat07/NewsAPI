"use strict";

const { randomUUID } = require("crypto");

module.exports = function requestId() {
  return (req, res, next) => {
    const incoming = req.headers["x-request-id"];
    const id = typeof incoming === "string" && incoming.length <= 128
      ? incoming
      : randomUUID();
    req.id = id;
    res.setHeader("X-Request-ID", id);
    next();
  };
};
