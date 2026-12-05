"use strict";

const { Router } = require("express");
const sse = require("../services/sse");

const router = Router();

router.get("/", sse.handler);

router.get("/status", (req, res) => {
  res.json({ status: true, ...sse.stats() });
});

module.exports = router;
