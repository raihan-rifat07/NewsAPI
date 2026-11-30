"use strict";

const { Router } = require("express");
const imageProxy = require("../services/imageProxy");
const { err } = require("../lib/errors");

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { url, w, f, q } = req.query;
    if (!url || !/^https?:\/\/[^\s]+/i.test(url)) {
      return res.status(400).json({
        status: false,
        error: {
          code: "BAD_REQUEST",
          message: "Missing or invalid url"
        }
      });
    }

    const buffer = await imageProxy.process(url, { w, f, q });
    const format = f === "png" ? "image/png" : f === "jpeg" ? "image/jpeg" : f === "avif" ? "image/avif" : "image/webp";

    res.setHeader("Content-Type", format);
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, immutable");
    res.send(buffer);
  } catch (e) {
    next(err.upstream("Image fetch failed"));
  }
});

module.exports = router;
