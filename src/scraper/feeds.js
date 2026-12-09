"use strict";

const FEEDS = {
  prothomalo: {
    id: "prothomalo", name: "Prothom Alo", nameLocal: "প্রথম আলো",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://www.prothomalo.com",
    rss: {
      top: "https://www.prothomalo.com/feed",
      bangladesh: "https://www.prothomalo.com/bangladesh/feed",
      international: "https://www.prothomalo.com/international/feed",
      sports: "https://www.prothomalo.com/sports/feed",
      tech: "https://www.prothomalo.com/technology/feed",
      entertainment: "https://www.prothomalo.com/entertainment/feed",
      politics: "https://www.prothomalo.com/politics/feed"
    }
  },
  jugantor: {
    id: "jugantor", name: "Jugantor", nameLocal: "যুগান্তর",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://www.jugantor.com",
    rss: { top: "https://www.jugantor.com/rss.xml", sports: "https://www.jugantor.com/sports/rss.xml" }
  },
  kalerkantho: {
    id: "kalerkantho", name: "Kaler Kantho", nameLocal: "কালের কণ্ঠ",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://www.kalerkantho.com",
    rss: { top: "https://www.kalerkantho.com/rss.xml", sports: "https://www.kalerkantho.com/rss/sports.xml" }
  },
  ittefaq: {
    id: "ittefaq", name: "Ittefaq", nameLocal: "ইত্তেফাক",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://www.ittefaq.com.bd",
    rss: { top: "https://www.ittefaq.com.bd/rss.xml" }
  },
  samakal: {
    id: "samakal", name: "Samakal", nameLocal: "সমকাল",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://samakal.com",
    rss: { top: "https://samakal.com/rss" }
  },
  bangladeshpratidin: {
    id: "bangladeshpratidin", name: "Bangladesh Pratidin", nameLocal: "বাংলাদেশ প্রতিদিন",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://www.bd-pratidin.com",
    rss: { top: "https://www.bd-pratidin.com/rss.xml" }
  },
  dhakapost: {
    id: "dhakapost", name: "Dhaka Post", nameLocal: "ঢাকা পোস্ট",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://www.dhakapost.com",
    rss: { top: "https://www.dhakapost.com/rss" }
  },
  dailystar: {
    id: "dailystar", name: "The Daily Star", lang: "en", flag: "BD", color: "#737373",
    base: "https://www.thedailystar.net",
    rss: {
      top: "https://www.thedailystar.net/rss.xml",
      bangladesh: "https://www.thedailystar.net/country/rss.xml",
      international: "https://www.thedailystar.net/world/rss.xml",
      sports: "https://www.thedailystar.net/sports/rss.xml",
      tech: "https://www.thedailystar.net/tech-startup/rss.xml",
      entertainment: "https://www.thedailystar.net/entertainment/rss.xml"
    }
  },
  bdnews24: {
    id: "bdnews24", name: "BD News 24", lang: "en", flag: "BD", color: "#737373",
    base: "https://bdnews24.com",
    rss: {
      top: "https://bdnews24.com/feed/",
      bangladesh: "https://bdnews24.com/category/bangladesh/feed/",
      international: "https://bdnews24.com/category/world/feed/",
      sports: "https://bdnews24.com/category/sport/feed/",
      tech: "https://bdnews24.com/category/technology/feed/",
      entertainment: "https://bdnews24.com/category/entertainment/feed/"
    }
  },
  dhakatribune: {
    id: "dhakatribune", name: "Dhaka Tribune", lang: "en", flag: "BD", color: "#737373",
    base: "https://www.dhakatribune.com",
    rss: { top: "https://www.dhakatribune.com/feed/" }
  },
  newage: {
    id: "newage", name: "New Age", lang: "en", flag: "BD", color: "#737373",
    base: "https://www.newagebd.net",
    rss: { top: "https://www.newagebd.net/rss.xml" }
  },
  dainikazadi: {
    id: "dainikazadi", name: "Dainik Azadi", nameLocal: "দৈনিক আজাদী",
    lang: "bn", flag: "BD", color: "#737373",
    base: "https://dainikazadi.net",
    rss: { top: "https://dainikazadi.net/rss" }
  },
  tbs: {
    id: "tbs", name: "The Business Standard", lang: "en", flag: "BD", color: "#737373",
    base: "https://www.tbsnews.net",
    rss: { top: "https://www.tbsnews.net/rss.xml" }
  },
  bbcbengali: {
    id: "bbcbengali", name: "BBC Bengali", nameLocal: "বিবিসি বাংলা",
    lang: "bn", flag: "WW", color: "#737373", base: "https://www.bbc.com/bengali",
    rss: {
      top: "https://feeds.bbci.co.uk/bengali/rss.xml",
      international: "https://feeds.bbci.co.uk/bengali/world/rss.xml",
      sports: "https://feeds.bbci.co.uk/bengali/sport/rss.xml"
    }
  },
  anandabazar: {
    id: "anandabazar", name: "Anandabazar", nameLocal: "আনন্দবাজার",
    lang: "bn", flag: "IN", color: "#737373", base: "https://www.anandabazar.com",
    rss: {
      top: "https://www.anandabazar.com/rss",
      sports: "https://www.anandabazar.com/sports/rss",
      tech: "https://www.anandabazar.com/technology/rss"
    }
  },
  espncricinfo: {
    id: "espncricinfo", name: "ESPNcricinfo", lang: "en", flag: "SP", color: "#737373",
    base: "https://www.espncricinfo.com",
    rss: { top: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml", sports: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml" }
  },
  techcrunch: {
    id: "techcrunch", name: "TechCrunch", lang: "en", flag: "TC", color: "#737373",
    base: "https://techcrunch.com",
    rss: { top: "https://techcrunch.com/feed/", tech: "https://techcrunch.com/category/technology/feed/" }
  },
  aljazeera: {
    id: "aljazeera", name: "Al Jazeera", lang: "en", flag: "WW", color: "#737373",
    base: "https://www.aljazeera.com",
    rss: { top: "https://www.aljazeera.com/rss", international: "https://www.aljazeera.com/rss" }
  },
  bbcnews: {
    id: "bbcnews", name: "BBC News", lang: "en", flag: "WW", color: "#737373",
    base: "https://www.bbc.com/news",
    rss: { top: "https://feeds.bbci.co.uk/news/rss.xml", international: "https://feeds.bbci.co.uk/news/world/rss.xml" }
  },
  bbcworld: {
    id: "bbcworld", name: "BBC World", lang: "en", flag: "WW", color: "#737373",
    base: "https://www.bbc.com/news/world",
    rss: { top: "https://feeds.bbci.co.uk/news/world/rss.xml", international: "https://feeds.bbci.co.uk/news/world/rss.xml" }
  },
  ndtv: {
    id: "ndtv", name: "NDTV", lang: "en", flag: "IN", color: "#737373",
    base: "https://www.ndtv.com",
    rss: { top: "https://feeds.feedburner.com/ndtvnews-top-stories", international: "https://feeds.feedburner.com/ndtvnews-top-stories" }
  },
  toi: {
    id: "toi", name: "Times of India", lang: "en", flag: "IN", color: "#737373",
    base: "https://timesofindia.indiatimes.com",
    rss: { top: "https://timesofindia.indiatimes.com/rssfeedstopstories.cms", international: "https://timesofindia.indiatimes.com/rssfeedsworld.cms" }
  },
  thehindu: {
    id: "thehindu", name: "The Hindu", lang: "en", flag: "IN", color: "#737373",
    base: "https://www.thehindu.com",
    rss: { top: "https://www.thehindu.com/news/national/feeder/default.rss", international: "https://www.thehindu.com/news/international/feeder/default.rss" }
  },
  guardian: {
    id: "guardian", name: "The Guardian", lang: "en", flag: "WW", color: "#737373",
    base: "https://www.theguardian.com",
    rss: { top: "https://www.theguardian.com/world/rss", international: "https://www.theguardian.com/world/rss", tech: "https://www.theguardian.com/technology/rss" }
  },
  cnn: {
    id: "cnn", name: "CNN", lang: "en", flag: "WW", color: "#737373",
    base: "https://www.cnn.com",
    rss: { top: "http://rss.cnn.com/rss/edition.rss", international: "http://rss.cnn.com/rss/edition_world.rss" }
  },
  dwnews: {
    id: "dwnews", name: "DW News", lang: "en", flag: "WW", color: "#737373",
    base: "https://www.dw.com",
    rss: { top: "https://rss.dw.com/rdf/rss-en-all", international: "https://rss.dw.com/rdf/rss-en-all" }
  },
};

const CATEGORIES = ["top", "bangladesh", "international", "sports", "tech", "entertainment", "politics"];

module.exports = { FEEDS, CATEGORIES };
