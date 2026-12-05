"use strict";

const KEYWORDS = {
  sports: ["cricket","football","match","tournament","goal","player","team","olympic","fifa","bpl","t20","odi","wicket","batting","bowling","ক্রিকেট","ফুটবল","ম্যাচ","খেলা","টিম","খেলোয়াড়","গোল","টুর্নামেন্ট"],
  tech: ["tech","technology","ai","artificial","software","startup","google","apple","microsoft","facebook","meta","openai","chatgpt","computer","mobile","internet","প্রযুক্তি","মোবাইল","ইন্টারনেট","কম্পিউটার","সফটওয়্যার"],
  entertainment: ["film","movie","actor","actress","music","song","cinema","bollywood","hollywood","drama","series","নাটক","সিনেমা","অভিনেতা","অভিনেত্রী","গান","বিনোদন","ছবি"],
  politics: ["politics","election","minister","parliament","party","vote","pm","president","mp","রাজনীতি","নির্বাচন","মন্ত্রী","সংসদ","দল","ভোট","নেতা"],
  international: ["world","global","un","usa","china","india","russia","europe","international","washington","london","বিশ্ব","আন্তর্জাতিক","ভারত","চীন","আমেরিকা","রাশিয়া"],
  bangladesh: ["bangladesh","dhaka","bnp","awami","jatiya","bangladeshi","বাংলাদেশ","ঢাকা","বিএনপি","আওয়ামী","জাতীয়","চট্টগ্রাম","সিলেট","খুলনা"]
};

function detectCategory(title = "", desc = "") {
  const text = (title + " " + desc).toLowerCase();
  let best = null, bestScore = 0;
  for (const [cat, kws] of Object.entries(KEYWORDS)) {
    let s = 0;
    for (const k of kws) if (text.includes(k)) s++;
    if (s > bestScore) { bestScore = s; best = cat; }
  }
  return bestScore > 0 ? best : null;
}

module.exports = { detectCategory, KEYWORDS };
