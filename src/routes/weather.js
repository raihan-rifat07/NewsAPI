"use strict";

// GET /api/weather?city=Dhaka | ?lat=..&lon=.. — Open-Meteo, no key.
// GET /api/weather/cities — preset city list.
const { Router } = require("express");
const { err } = require("../lib/errors");
const weather = require("../services/weather");

const router = Router();

router.get("/cities", (req, res) => {
  res.json({ status: true, total: Object.keys(weather.CITIES).length, cities: weather.CITIES });
});

router.get("/", async (req, res, next) => {
  try {
    const out = await weather.getWeather({ city: req.query.city, lat: req.query.lat, lon: req.query.lon, name: req.query.name });
    if (!out) return next(err.badRequest(`Unknown place: ${req.query.city || "?"}`));
    res.json({ status: true, ...out });
  } catch (e) {
    const status = e.response && e.response.status;
    if (status === 429) {
      return res.status(502).json({ status: false, error: { code: "UPSTREAM_RATE_LIMITED", message: "Open-Meteo rate-limited this server IP (shared egress). Try again later — no data was faked." } });
    }
    next(err.upstream(e.message));
  }
});

module.exports = router;
