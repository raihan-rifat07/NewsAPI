"use strict";

const scraper = require("../scraper/scraper");
const { err } = require("../lib/errors");
const entity = require("../services/entity");
const textRank = require("../services/textRank");
const { toCSV, toXML } = require("../scraper/formats");
const { detectCategory } = require("../scraper/categorize");
const { translate } = require("../scraper/translate");

function clamp(v, min, max, fb) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? fb : Math.min(max, Math.max(min, n));
}

function asBool(v, def = false) {
  if (v === undefined) return def;
  return v === "true" || v === "1" || v === true;
}

module.exports = async function newsV2(req, res, next) {
  try {
    const {
      source,
      cat = "top",
      lang,
      q,
      limit: lStr = "30",
      page: pStr = "1",
      cursor,
      format,
      dedupe: dStr = "true",
      summary: sStr = "false",
      entities: eStr = "false",
      autoCat: aStr = "false",
      translate: trLang = ""
    } = req.query;

    const limit = clamp(lStr, 1, 100, 30);
    const page = clamp(pStr, 1, 1000, 1);
    const category = scraper.CATEGORIES.includes(cat) ? cat : "top";
    const wantDedupe = asBool(dStr, true);
    const wantSummary = asBool(sStr, false);
    const wantEntities = asBool(eStr, false);
    const wantAutoCat = asBool(aStr, false);

    let news;

    if (q && q.trim()) {
      news = await scraper.search(q.trim(), 500);
    } else if (source) {
      if (!Object.hasOwn(scraper.FEEDS, source)) {
        return next(err.badRequest(`Unknown source: ${source}`, { available: Object.keys(scraper.FEEDS) }));
      }
      news = await scraper.fetchSource(source, category);
    } else {
      news = await scraper.fetchAll(category, 500, { dedupeMode: wantDedupe });
    }

    if (lang) news = news.filter((n) => n.source.lang === lang);

    if (wantSummary) {
      news = news.map((n) => ({
        ...n,
        summary: textRank.summarize(n.description || n.title, { sentences: 2 })
      }));
    }

    if (wantEntities) {
      news = entity.extractBatch(news);
    }

    if (wantAutoCat) {
      news = news.map((n) => ({ ...n, autoCategory: detectCategory(n.title, n.description || "") }));
    }

    if (trLang) {
      news = await Promise.all(news.map(async (n) => ({
        ...n,
        titleTranslated: await translate(n.title, trLang),
        descriptionTranslated: n.description ? await translate(n.description, trLang) : null
      })));
    }

    let start;
    if (cursor) {
      const idx = news.findIndex((n) => n.link === cursor);
      start = idx >= 0 ? idx + 1 : 0;
    } else {
      start = (page - 1) * limit;
    }

    const sliced = news.slice(start, start + limit);
    const nextCursor = sliced.length === limit ? sliced[sliced.length - 1].link : null;

    const outFormat = format || req.outputFormat || "json";

    if (outFormat === "rss" || outFormat === "xml") {
      res.set("Content-Type", "application/rss+xml; charset=utf-8");
      return res.send(toXML(sliced, { category, link: req.originalUrl }));
    }

    if (outFormat === "csv") {
      res.set("Content-Type", "text/csv; charset=utf-8");
      res.set("Content-Disposition", `attachment; filename="news-${category}.csv"`);
      return res.send(toCSV(sliced));
    }

    res.json({
      status: true,
      apiVersion: "v2",
      creator: "raihan07",
      meta: {
        category,
        source: source || "all",
        lang: lang || "all",
        dedupe: wantDedupe,
        total: news.length,
        returned: sliced.length
      },
      pagination: {
        page,
        limit,
        hasMore: !!nextCursor,
        nextCursor
      },
      news: sliced
    });
  } catch (e) {
    next(e);
  }
};
