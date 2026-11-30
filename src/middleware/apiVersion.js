"use strict";

const env = require("../config/env");

module.exports = function apiVersion() {
  return (req, res, next) => {
    const header = req.headers["accept-version"];
    const fromPath = req.path.match(/^\/api\/(v\d+)/);
    const detected = fromPath ? fromPath[1] : header || env.apiVersion;
    req.apiVersion = detected;
    res.setHeader("API-Version", detected);
    res.setHeader("X-API-Version", detected);
    next();
  };
};
