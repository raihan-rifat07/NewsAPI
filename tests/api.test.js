"use strict";
const request = require("supertest");
const app = require("../src/app");

jest.setTimeout(20000);

describe("NewsAPI v2", () => {
  test("GET /api health", async () => {
    const res = await request(app).get("/api");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe(true);
    expect(res.body.creator).toBe("raihan07");
  });

  test("GET /api/news/sources", async () => {
    const res = await request(app).get("/api/news/sources");
    expect(res.status).toBe(200);
    expect(res.body.sources.length).toBeGreaterThan(5);
  });

  test("GET /api/translate", async () => {
    const res = await request(app).get("/api/translate").query({ text: "hello", to: "bn" });
    expect(res.status).toBe(200);
    expect(res.body.translated).toBeTruthy();
  });

  test("GET /api/trending", async () => {
    const res = await request(app).get("/api/trending").query({ limit: 5 });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.topics)).toBe(true);
  });

  test("POST /api/webhooks validates URL", async () => {
    const res = await request(app).post("/api/webhooks").send({ url: "not-a-url" });
    expect(res.status).toBe(422);
  });

  test("POST /api/webhooks registers", async () => {
    const res = await request(app).post("/api/webhooks").send({ url: "https://example.com/hook" });
    expect(res.status).toBe(200);
    expect(res.body.webhook.id).toBeTruthy();
  });

  test("GET /api/stats", async () => {
    const res = await request(app).get("/api/stats");
    expect(res.status).toBe(200);
    expect(res.body.uptime_s).toBeGreaterThanOrEqual(0);
  });

  test("404 fallback", async () => {
    const res = await request(app).get("/api/nothing-here");
    expect(res.status).toBe(404);
  });
});

describe("NewsAPI v4 additions", () => {
  test("GET /api/news/sources lists 25 sources", async () => {
    const res = await request(app).get("/api/news/sources");
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThanOrEqual(25);
    const ids = res.body.sources.map((s) => s.id);
    for (const id of ["aljazeera", "bbcnews", "guardian", "cnn", "espncricinfo", "dwnews"]) expect(ids).toContain(id);
    expect(ids).not.toContain("voabangla");
  });
  test("GET /api/videos returns video news", async () => {
    const res = await request(app).get("/api/videos?limit=5");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.videos)).toBe(true);
  });
  test("GET /api/news/related validates link", async () => {
    const res = await request(app).get("/api/news/related");
    expect([400, 422]).toContain(res.status);
  });
  test("GET /api/news/for-you ranks", async () => {
    const res = await request(app).get("/api/news/for-you?interest=cricket&limit=5");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.news)).toBe(true);
  });
  test("GET /api/breaking returns fresh stories", async () => {
    const res = await request(app).get("/api/breaking?minutes=1440&limit=5");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.news)).toBe(true);
  });
  test("GET /api/weather/cities lists Dhaka", async () => {
    const res = await request(app).get("/api/weather/cities");
    expect(res.status).toBe(200);
    expect(res.body.cities.dhaka.name).toBe("Dhaka");
  });
  test("GET /api/article rejects non-news host", async () => {
    const res = await request(app).get("/api/article").query({ url: "https://example.com/x" });
    expect(res.status).toBe(400);
  });
  test("GET /api/video/download rejects non-video URL", async () => {
    const res = await request(app).get("/api/video/download").query({ url: "https://example.com/page" });
    expect([400, 422]).toContain(res.status);
  });
});
