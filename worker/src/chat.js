// FortyOne lobby chat: filters + sanitize. Pure functions so unit tests can import them.
// Official mint is allowed through the wallet-address block so people can paste the real CA.
export const OFFICIAL_CA = "ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump";
export const CHAT_MAX = 200;
export const CHAT_RATE_MS = 2000;   // ~1 msg / 2s sustained
export const CHAT_BURST = 3;       // burst cap
export const CHAT_HISTORY = 50;

// Basic profanity / slur list (lowercase). Keep short; false positives are better than letting hate through.
const BAD = [
  "nigger","nigga","faggot","fag","retard","retarded","tranny","kike","chink","spic","wetback",
  "rape","rapist","pedophile","pedo","child porn","cp ","kill yourself","kys"
];

const URL_RE = /(?:https?:\/\/|www\.)\S+/i;
const DOMAIN_RE = /\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z]{2,}){1,3}\b/i;
// Solana base58 pubkey / mint-ish: 32–44 chars of base58 alphabet
const BASE58_RE = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;

export function escHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}

export function hasLinkOrDomain(text) {
  if (URL_RE.test(text)) return true;
  // strip the official CA first so it doesn't trip the domain-looking check
  const t = text.replaceAll(OFFICIAL_CA, "");
  return DOMAIN_RE.test(t);
}

export function hasBlockedWallet(text) {
  const matches = text.match(BASE58_RE) || [];
  return matches.some(m => m !== OFFICIAL_CA);
}

export function hasProfanity(text) {
  const low = text.toLowerCase();
  return BAD.some(w => low.includes(w));
}

/** Return { ok:1, text } or { err }. Never returns HTML-unsafe text. */
export function filterChat(raw) {
  if (typeof raw !== "string") return { err: "bad" };
  // Normalize whitespace, drop control chars, hard-cap length.
  let t = raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return { err: "empty" };
  if (t.length > CHAT_MAX) return { err: "long" };
  if (hasLinkOrDomain(t)) return { err: "links" };
  if (hasBlockedWallet(t)) return { err: "wallet" };
  if (hasProfanity(t)) return { err: "words" };
  return { ok: 1, text: t };
}
