"use strict";

// Weather via Open-Meteo (free, no API key). Geocoding first, then the
// forecast API. Cached 30 minutes. If Open-Meteo rate-limits the shared
// egress IP (seen in this VM: 429 "Daily API request limit exceeded"),
// the endpoint returns 502 with a clear message instead of fake data.
const axiosRaw = require("axios");
const cache = require("../lib/cache");

const client = axiosRaw.create({ timeout: 12000 });

const CITIES = {
  dhaka: { name: "Dhaka", country: "Bangladesh", lat: 23.81, lon: 90.41 },
  chattogram: { name: "Chattogram", country: "Bangladesh", lat: 22.35, lon: 91.78 },
  sylhet: { name: "Sylhet", country: "Bangladesh", lat: 24.89, lon: 91.88 },
  khulna: { name: "Khulna", country: "Bangladesh", lat: 22.85, lon: 89.54 },
  rajshahi: { name: "Rajshahi", country: "Bangladesh", lat: 24.37, lon: 88.60 },
  barishal: { name: "Barishal", country: "Bangladesh", lat: 22.70, lon: 90.35 },
  rangpur: { name: "Rangpur", country: "Bangladesh", lat: 25.75, lon: 89.25 },
  mymensingh: { name: "Mymensingh", country: "Bangladesh", lat: 24.75, lon: 90.40 },
  coxsbazar: { name: "Cox's Bazar", country: "Bangladesh", lat: 21.43, lon: 92.01 },
  kolkata: { name: "Kolkata", country: "India", lat: 22.57, lon: 88.36 },
  delhi: { name: "Delhi", country: "India", lat: 28.61, lon: 77.21 },
  london: { name: "London", country: "United Kingdom", lat: 51.50, lon: -0.12 },
  newyork: { name: "New York", country: "United States", lat: 40.71, lon: -74.00 }
};

const CODES = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Depositing rime fog", 51: "Light drizzle", 53: "Drizzle",
  55: "Dense drizzle", 61: "Slight rain", 63: "Rain", 65: "Heavy rain",
  71: "Slight snow", 73: "Snow", 75: "Heavy snow", 80: "Slight rain showers",
  81: "Rain showers", 82: "Violent rain showers", 95: "Thunderstorm",
  96: "Thunderstorm with hail", 99: "Thunderstorm with heavy hail"
};

async function geocode(q) {
  const res = await client.get("https://geocoding-api.open-meteo.com/v1/search", {
    params: { name: q, count: 1, language: "en", format: "json" }
  });
  const hit = res.data && res.data.results && res.data.results[0];
  if (!hit) return null;
  return { name: hit.name, country: hit.country || null, lat: hit.latitude, lon: hit.longitude };
}

async function getWeather({ city, lat, lon, name }) {
  let place = null;
  if (lat != null && lon != null) {
    place = { name: name || `${lat},${lon}`, country: null, lat: Number(lat), lon: Number(lon) };
  } else if (city) {
    const key = String(city).toLowerCase().replace(/[^a-z]/g, "");
    if (Object.hasOwn(CITIES, key)) place = CITIES[key];
    else place = await geocode(city);
    if (!place) return null;
  } else {
    place = CITIES.dhaka;
  }
  const cacheKey = `weather:${place.lat.toFixed(2)}:${place.lon.toFixed(2)}`;
  const cached = await cache.get(cacheKey);
  if (cached) return cached;
  const res = await client.get("https://api.open-meteo.com/v1/forecast", {
    params: {
      latitude: place.lat, longitude: place.lon, timezone: "auto",
      current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
      hourly: "temperature_2m,precipitation_probability",
      daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      forecast_days: 3
    }
  });
  const d = res.data;
  const cur = d.current || {};
  const out = {
    place: { name: place.name, country: place.country, latitude: place.lat, longitude: place.lon, timezone: d.timezone },
    current: {
      temperatureC: cur.temperature_2m, humidity: cur.relative_humidity_2m,
      windKmh: cur.wind_speed_10m, code: cur.weather_code,
      condition: CODES[cur.weather_code] || "Unknown", time: cur.time
    },
    today: d.daily ? {
      maxC: d.daily.temperature_2m_max && d.daily.temperature_2m_max[0],
      minC: d.daily.temperature_2m_min && d.daily.temperature_2m_min[0],
      rainChance: d.daily.precipitation_probability_max && d.daily.precipitation_probability_max[0]
    } : null,
    forecast: (d.daily && d.daily.time || []).map((t, i) => ({
      date: t, maxC: d.daily.temperature_2m_max[i], minC: d.daily.temperature_2m_min[i],
      rainChance: d.daily.precipitation_probability_max ? d.daily.precipitation_probability_max[i] : null
    })),
    source: "Open-Meteo (no key)"
  };
  await cache.set(cacheKey, out, 30 * 60 * 1000);
  return out;
}

module.exports = { getWeather, geocode, CITIES, CODES };
