"use strict";

const { Router } = require("express");
const scraper = require("../scraper/scraper");
const cache = require("../lib/cache");
const sse = require("../services/sse");

module.exports = function mountRoutes() {
  const router = Router();

  const pairs = [];

  try { pairs.push(["/",          require("./news")]); }      catch (e) { console.warn("[routes] skipped ./news:", e.message); }
  try { pairs.push(["/search",    require("./search")]); }    catch (e) { console.warn("[routes] skipped ./search:", e.message); }
  try { pairs.push(["/trending",  require("./trending")]); }  catch (e) { console.warn("[routes] skipped ./trending:", e.message); }
  try { pairs.push(["/translate", require("./translate")]); } catch (e) { console.warn("[routes] skipped ./translate:", e.message); }
  try { pairs.push(["/ask",       require("./ask")]); }       catch (e) { console.warn("[routes] skipped ./ask:", e.message); }
  try { pairs.push(["/stream",    require("./stream")]); }    catch (e) { console.warn("[routes] skipped ./stream:", e.message); }
  try { pairs.push(["/webhooks",  require("./webhooks")]); }  catch (e) { console.warn("[routes] skipped ./webhooks:", e.message); }
  try { pairs.push(["/images",    require("./images")]); }    catch (e) { console.warn("[routes] skipped ./images:", e.message); }
  try { pairs.push(["/stats",     require("./stats")]); }     catch (e) { console.warn("[routes] skipped ./stats:", e.message); }
  try { pairs.push(["/mobile",    require("./mobile")]); }    catch (e) { console.warn("[routes] skipped ./mobile:", e.message); }
  try { pairs.push(["/bundle",    require("./bundle")]); }    catch (e) { console.warn("[routes] skipped ./bundle:", e.message); }
  try { pairs.push(["/country",   require("./country")]); }   catch (e) { console.warn("[routes] skipped ./country:", e.message); }
  try { pairs.push(["/digest",    require("./digest")]); }    catch (e) { console.warn("[routes] skipped ./digest:", e.message); }
  try { pairs.push(["/",          require("./video")]); }     catch (e) { console.warn("[routes] skipped ./video:", e.message); }
  try { pairs.push(["/article",   require("./article")]); }  catch (e) { console.warn("[routes] skipped ./article:", e.message); }
  try { pairs.push(["/weather",   require("./weather")]); }  catch (e) { console.warn("[routes] skipped ./weather:", e.message); }
  try { pairs.push(["/breaking",  require("./breaking")]); } catch (e) { console.warn("[routes] skipped ./breaking:", e.message); }

  for (const [mount, mod] of pairs) {
    router.use(mount, mod);
  }

  router.get("/", async (req, res) => {
    res.json({
      status: true,
      creator: "raihan07",
      version: req.apiVersion || "v1",
      endpoints: {
        news:      `/api/${req.apiVersion || "v1"}/news`,
        sources:   `/api/${req.apiVersion || "v1"}/news/sources`,
        search:    `/api/${req.apiVersion || "v1"}/search?q=...`,
        trending:  `/api/${req.apiVersion || "v1"}/trending`,
        ask:       `/api/${req.apiVersion || "v1"}/ask?q=...`,
        translate: `/api/${req.apiVersion || "v1"}/translate?text=hello&to=bn`,
        stream:    `/api/${req.apiVersion || "v1"}/stream`,
        webhooks:  `/api/${req.apiVersion || "v1"}/webhooks`,
        stats:     `/api/${req.apiVersion || "v1"}/stats`,
        videos:    `/api/${req.apiVersion || "v1"}/videos`,
        article:   `/api/${req.apiVersion || "v1"}/article?url=...`,
        weather:   `/api/${req.apiVersion || "v1"}/weather?city=Dhaka`,
        breaking:  `/api/${req.apiVersion || "v1"}/breaking`
      },
      sources:    scraper && scraper.FEEDS      ? Object.keys(scraper.FEEDS) : [],
      categories: scraper && scraper.CATEGORIES ? scraper.CATEGORIES          : [],
      cache:      cache  && cache.stats         ? await cache.stats()          : null,
      realtime:   sse    && sse.stats           ? sse.stats()                  : null
    });
  });

  return router;
};
       
