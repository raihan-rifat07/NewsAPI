"use strict";

const scraper = require("../scraper/scraper");
const { err } = require("../lib/errors");

function clamp(v, min, max, fb) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fb : Math.min(max, Math.max(min, n));
}

module.exports = async function newsV1(req, res, next) {
  try {
    const {
      source,
      cat = "top",
      lang,
      q,
      limit: lStr = "30",
      page: pStr = "1"
    } = req.query;

    const limit = clamp(lStr, 1, 100, 30);
    const page = clamp(pStr, 1, 1000, 1);
    const category = scraper.CATEGORIES.includes(cat) ? cat : "top";

    let news;

    if (q && q.trim()) {
      news = await scraper.search(q.trim(), 500);
    } else if (source) {
      if (!Object.hasOwn(scraper.FEEDS, source)) {
        return next(err.badRequest(`Unknown source: ${source}`));
      }
      news = await scraper.fetchSource(source, category);
    } else {
      news = await scraper.fetchAll(category, 500, { dedupeMode: true });
    }

    if (lang) news = news.filter((n) => n.source.lang === lang);

    const start = (page - 1) * limit;
    const sliced = news.slice(start, start + limit);

    res.json({
      status: true,
      category,
      page,
      limit,
      hasMore: start + sliced.length < news.length,
      total: news.length,
      news: sliced.map((n) => ({
        title: n.title,
        link: n.link,
        description: n.description,
        image: n.image,
        pubDate: n.pubDate,
        source: {
          id: n.source.id,
          name: n.source.name,
          lang: n.source.lang
        }
      }))
    });
  } catch (e) {
    next(e);
  }
};
