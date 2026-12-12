/* Decide from a transaction label whether the money came in online or offline.  */
/* Add new spellings to the two lists below.                                     */

const ONLINE_WORDS = [
  "on\\s?l+i?ne?", // online, on line, on-line, onlne, onlin
  "onile", "onlie", "onlien", "olnine", "oline", "onine", // common typos
  "upi", "g\\s?pay", "google\\s?pay", "phone\\s?pe\\b", "pay\\s?tm", "bhim",
  "neft", "rtgs", "imps", "net\\s?banking", "bank\\s?transfer",
  "(?:debit|credit)\\s?card", "swipe", "qr\\b", "pos\\b",
];

const OFFLINE_WORDS = [
  "cash", "csh\\b", "cahs\\b", "casg\\b", "cach\\b",
  "off\\s?line", "by\\s?hand",
  "cheque", "chq", "demand\\s?draft",
];

// A keyword may be glued to "by" or "rs", e.g. BYCASH, RSCASH
const WORD = `\\b(?:by\\s?|rs)?(?:(${ONLINE_WORDS.join("|")})|(${OFFLINE_WORDS.join("|")}))`;

// "by cash", "via upi", "by cash and online" — says how the fee was actually paid
const NEXT = `\\b(?:by|via|through|thru|mode)\\s*(?:${[...ONLINE_WORDS, ...OFFLINE_WORDS, "card\\b", "dd\\b"].join("|")})[a-z]*` +
  `(?:\\s+(?:(?:and|rs|by)\\s+)*(?:${[...ONLINE_WORDS, ...OFFLINE_WORDS].join("|")})[a-z]*)*`;

export function getPaymentMode(label) {
  // Lower-case and turn digits/punctuation into spaces: "500CASH/-" -> " cash "
  const text = String(Array.isArray(label) ? label.join(" ") : label ?? "")
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim();

  // An explicit "by ..." phrase wins, so "ONLINE COURSE FEES BY CASH" is cash
  const phrases = text.match(new RegExp(NEXT, "g"));
  const target = phrases ? phrases.join(" ") : text;

  let online = false;
  let offline = false;
  for (const m of target.matchAll(new RegExp(WORD, "g"))) {
    if (m[1]) online = true;
    if (m[2]) offline = true;
  }
  // "by card" and "by dd" are only trusted after "by", as "card"/"dd" alone are ambiguous
  if (/\b(?:by|via)\s*card\b/.test(target)) online = true;
  if (/\b(?:by|via)\s*dd\b/.test(target)) offline = true;

  if (online && offline) return "mixed";
  if (online) return "online";
  if (offline) return "offline";
  return "unknown";
}