// FortyOne live lobby server: Cloudflare Worker + SQLite-backed Durable Objects (Workers FREE plan).
//   Hub   (one instance): player accounts, points ledger, shard directory, daily free-quota guard.
//   Shard (one per lobby "lobby-N"): WebSockets (hibernation API), presence/movement relay, server-run games.
// Designed to fail CLOSED: when the daily budget is used up, /assign answers {solo:1} and shards send
// everyone to solo mode, long before Cloudflare's own free limits are reached. No paid plan = nothing can bill.
import { DurableObject } from "cloudflare:workers";
import { play } from "./games.js";
import { nameOk, CHARS, TINTS } from "./names.js";
import { filterChat, CHAT_HISTORY, CHAT_RATE_MS, CHAT_BURST } from "./chat.js";

const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
const cfg = env => ({
  CAP: num(env.SHARD_CAP, 25), MAX: num(env.MAX_SHARDS, 8),
  DAILY_ASSIGNS: num(env.DAILY_ASSIGNS, 3000), DAILY_MSGS: num(env.DAILY_MSGS, 1500000),
  IDLE_MS: num(env.IDLE_MS, 300000), FLUSH_MS: num(env.FLUSH_MS, 60000),
  CONTEST_MS: num(env.CONTEST_MS, 5 * 86400000), CONTEST_NEED: num(env.CONTEST_NEED, 5),
  MIN_HOLD: (() => { try { return BigInt(env.MIN_HOLD || "1"); } catch { return 1n; } })(),   // raw token units (pump.fun tokens use 6 decimals, so 1000000 = 1 token); default 1 = any nonzero balance
  RECHECK_MS: num(env.RECHECK_MS, 6 * 3600000), NONCE_MS: num(env.NONCE_MS, 300000),
  CAPS: (() => { try { return JSON.parse(env.CAPS || ""); } catch { return { spot: 1200, memory: 600, minute: 600, flip: 1500 }; } })(),   // daily points per game per player; bj/slot uncapped (rate limits only)
  PRE_MS: num(env.PRE_MS, 86400000),          // transfer review also looks this far BEFORE the contest start ("shortly before")
  REVIEW_N: num(env.REVIEW_N, 10),           // how many top wallets get the transfer review (top 3 shown first)
  REVIEW_TX: num(env.REVIEW_TX, 15),         // max transactions parsed per wallet (1 credit each)
});
const MINT = "ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump";   // $41 (pump.fun mint; decimals read from the RPC answer)
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58dec(str) {
  if (typeof str !== "string" || str.length < 32 || str.length > 44) return null;
  let n = 0n; for (const ch of str) { const i = B58.indexOf(ch); if (i < 0) return null; n = n * 58n + BigInt(i); }
  const out = []; while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; }
  for (const ch of str) { if (ch === "1") out.unshift(0); else break; }
  return out.length === 32 ? new Uint8Array(out) : null;
}
const b64dec = s => { try { const b = atob(String(s).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); } catch { return null; } };
const today = () => new Date().toISOString().slice(0, 10);
function b58enc(b) { let n = 0n; for (const x of b) n = (n << 8n) | BigInt(x); let s = ""; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x) break; s = "1" + s; } return s; }
const P25519 = (1n << 255n) - 19n;
const modp = a => (a % P25519 + P25519) % P25519;
function powp(a, e) { a = modp(a); let r = 1n; while (e > 0n) { if (e & 1n) r = r * a % P25519; a = a * a % P25519; e >>= 1n; } return r; }
const ED_D = modp(-121665n * powp(121666n, P25519 - 2n));
function onCurve(b) {   // is this 32-byte value a valid ed25519 point? (PDAs must be OFF the curve)
  let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? b[i] & 127 : b[i]); if (y >= P25519) return false;
  const y2 = y * y % P25519, u = modp(y2 - 1n), v = modp(ED_D * y2 + 1n), x2 = u * powp(v, P25519 - 2n) % P25519;
  return x2 === 0n || powp(x2, (P25519 - 1n) / 2n) === 1n;
}
const TOKEN22 = b58dec("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");   // $41 is a Token-2022 mint (checked on chain)
const ATA_PROG = b58dec("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
async function ataOf(wallet) {
  const owner = b58dec(wallet), mint = b58dec(MINT); if (!owner) return null;
  for (let bump = 255; bump >= 0; bump--) {
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", concatBytes([owner, TOKEN22, mint, new Uint8Array([bump]), ATA_PROG, enc.encode("ProgramDerivedAddress")])));
    if (!onCurve(h)) return b58enc(h);
  }
  return null;
}
function concatBytes(parts) { const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
function tokenAcctAmount(acc) {   // SPL/Token-2022 account layout: mint 0..32, owner 32..64, amount u64 LE 64..72
  if (!acc || !acc.data) return null;
  const raw = typeof acc.data[0] === "string" && acc.data[1] === "base64" ? Uint8Array.from(atob(acc.data[0]), c => c.charCodeAt(0)) : null;
  if (!raw || raw.length < 72 || b58enc(raw.slice(0, 32)) !== MINT) return null;
  let n = 0n; for (let i = 71; i >= 64; i--) n = (n << 8n) | BigInt(raw[i]); return n;
}
const fmtAmt = raw => (Number(raw) / 1e6).toString();
// Contest (owner spec): $41 holders only, all games count, 5-day clock auto-starts once 5 distinct verified holder wallets have joined (cumulative, not necessarily online together).
const PRIZES = [{ place: 1, usd: 10 }, { place: 2, usd: 6 }, { place: 3, usd: 4 }];   // $20 total, paid in SOL manually by the owner
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
const rid = n => { const b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map(x => "abcdefghijkmnpqrstuvwxyz23456789"[x & 31]).join(""); };
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = new TextEncoder();
async function hmacKey(secret) { return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
async function sha(s) { return b64u(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
async function signTicket(o, secret) { const body = b64u(enc.encode(JSON.stringify(o))); return body + "." + b64u(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body))); }
async function verifyTicket(t, secret) {
  if (typeof t !== "string" || t.length > 1800) return null; const [body, sig] = t.split("."); if (!body || !sig) return null;
  const want = b64u(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body)));
  if (want.length !== sig.length) return null; let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i); if (d) return null;
  try { const o = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))); return o.exp > Date.now() ? o : null; } catch { return null; }
}
function originOk(origin, env) {
  if (!origin) return false;
  return (env.ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean).some(p => {
    if (p === origin) return true;
    if (p.startsWith("*.")) { try { const u = new URL(origin); return u.protocol === "https:" && u.hostname.endsWith(p.slice(1)); } catch { return false; } }
    if (p.endsWith(":*")) return origin.startsWith(p.slice(0, -1));
    return false;
  });
}
async function sameSecret(a, b) { const [x, y] = await Promise.all([sha(a), sha(b)]); let d = x.length ^ y.length; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return !d; }
const cors = (res, origin) => { const h = new Headers(res.headers); h.set("access-control-allow-origin", origin); h.set("access-control-allow-headers", "content-type"); h.set("vary", "origin"); return new Response(res.body, { status: res.status, headers: h }); };

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("Origin") || "", C = cfg(env);
    const ok = originOk(origin, env);
    if (req.method === "OPTIONS") return ok ? cors(new Response(null, { status: 204 }), origin) : new Response(null, { status: 403 });
    if (url.pathname === "/health") return json({ ok: 1 });
    const hub = () => env.HUB.get(env.HUB.idFromName("hub"));
    if (url.pathname === "/assign" && req.method === "POST") {
      if (!ok) return json({ err: "origin" }, 403);
      if (num(req.headers.get("content-length"), 0) > 2048) return json({ err: "size" }, 413);
      let b = {}; try { b = await req.json(); } catch {}
      const r = await hub().assign({ pid: b.pid, key: b.key, ex: Array.isArray(b.ex) ? b.ex.slice(0, 16) : [], ip: req.headers.get("CF-Connecting-IP") || "local" });
      return cors(json(r), origin);
    }
    if (url.pathname === "/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
      if (!ok) return new Response("origin", { status: 403 });
      const n = num(url.searchParams.get("s"), 0);
      if (n < 1 || n > C.MAX) return new Response("shard", { status: 400 });
      const tk = await verifyTicket(url.searchParams.get("t"), env.TICKET_SECRET);   // bad tickets never reach a DO
      if (!tk || tk.n !== n) return new Response("ticket", { status: 401 });
      const h = new Headers(req.headers); h.set("x-tk", JSON.stringify(tk));
      return env.SHARD.get(env.SHARD.idFromName("lobby-" + n)).fetch(new Request(req.url, { headers: h }));
    }
    // ---- anonymous visitor stats: random browser id only. No IPs, names or personal data are stored.
    if (url.pathname === "/v" && req.method === "POST") {
      if (!ok) return new Response(null, { status: 403 });
      let b = {}; try { b = await req.json(); } catch {}
      if (typeof b.vid !== "string" || !/^[a-z0-9]{16,32}$/.test(b.vid) || !["load", "world", "wallet"].includes(b.e)) return cors(new Response(null, { status: 400 }), origin);
      await env.STATS.get(env.STATS.idFromName("stats")).hit(b.vid, b.e);
      return cors(new Response(null, { status: 204 }), origin);
    }
    if (url.pathname === "/stats" || url.pathname === "/stats.json") {
      const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, "") || url.searchParams.get("token") || "";
      if (!env.STATS_TOKEN || env.STATS_TOKEN.length < 24 || !(await sameSecret(tok, env.STATS_TOKEN))) return new Response("not found", { status: 404 });
      const st = await env.STATS.get(env.STATS.idFromName("stats")).report(num(url.searchParams.get("days"), 30));
      if (url.pathname === "/stats.json") return json(st);
      const rows = st.days.map(d => "<tr><td>" + d.day + "</td><td>" + d.uniq + "</td><td>" + d.newu + "</td><td>" + d.world + "</td><td>" + d.wallet + "</td></tr>").join("");
      return new Response("<!doctype html><meta name=viewport content='width=device-width'><meta name=robots content=noindex><title>$41 stats</title><style>body{font:14px system-ui;background:#14081f;color:#fff7e6;padding:16px}td,th{padding:4px 10px;border-bottom:1px solid #3a2a50;text-align:right}th{color:#f6d36b}</style>" +
        "<h2>$41 lobby visitors</h2><p>total unique visitors: <b>" + st.total + "</b> · all-time world entries: <b>" + st.worldAll + "</b> · wallet connects: <b>" + st.walletAll + "</b></p>" +
        "<table><tr><th>day (UTC)</th><th>uniques</th><th>new</th><th>entered world</th><th>wallet connects</th></tr>" + rows + "</table><p style='color:#8a7a99'>anonymous random ids only. no ips, names or personal data.</p>",
        { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
    }
    // ---- wallet connect (READ ONLY): server nonce -> wallet signMessage -> ed25519 check -> $41 balance check. No transactions, ever.
    if ((url.pathname === "/wallet/nonce" || url.pathname === "/wallet/verify") && req.method === "POST") {
      if (!ok) return json({ err: "origin" }, 403);
      if (num(req.headers.get("content-length"), 0) > 4096) return json({ err: "size" }, 413);
      let b = {}; try { b = await req.json(); } catch {}
      const r = url.pathname === "/wallet/nonce" ? await hub().walletNonce(b) : await hub().verifyWallet(b);
      return cors(json(r, r.err ? 400 : 200), origin);
    }
    if (url.pathname === "/admin" || url.pathname === "/admin.json") {   // private pre-payout review of the top 3
      const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, "") || url.searchParams.get("token") || "";
      if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 24 || !(await sameSecret(tok, env.ADMIN_TOKEN))) return new Response("not found", { status: 404 });
      const d = await hub().adminTop3(url.searchParams.get("scan") === "1");
      if (url.pathname === "/admin.json") return json(d);
      const e = t => String(t).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
      const tf = p => !p.transfers ? "<p>transfer review: not run yet" + (d.contest.state !== "waiting" ? " · <a style='color:#27e1ff' href='?scan=1&token=" + encodeURIComponent(tok) + "'>run now</a>" : "") + "</p>"
        : "<p>transfer review: " + (p.transfers.flags.length ? "<b style='color:#ff5c7a'>⚠ " + p.transfers.flags.length + " $41 transfer(s) with other registered players</b>" : "no $41 transfers with other registered players") + " · " + p.transfers.scanned + " tx scanned" + (p.transfers.truncated ? " · <b>truncated</b> (more history than the cap)" : "") + (p.transfers.err ? " · error: " + e(p.transfers.err) : "") + "</p>" +
          (p.transfers.flags.length ? "<ul>" + p.transfers.flags.map(f => "<li>" + e(f.dir) + " <b>" + e(f.otherName) + "</b> <code>" + e(f.other) + "</code> · " + e(f.amount) + " $41 · " + e(f.when) + (f.before ? " (before the start)" : "") + " · <code>" + e(f.sig.slice(0, 12)) + "…</code></li>").join("") + "</ul>" : "");
      const body = d.top.map((p, i) => "<h3>#" + (i + 1) + " " + e(p.name) + " · " + p.pts + " pts" + (i < 3 ? " · prize place" : "") + "</h3><p>wallet <code>" + e(p.wallet) + "</code> · holds " + e(p.amount) + " $41 · contest eligible " + (p.contest_ok ? "yes" : "<b style='color:#ff5c7a'>NO</b>") +
        " · start snapshot: " + (p.startSnap === null ? "none" : e(p.startSnap) + " $41" + (p.skind === "late" ? " (verified after start)" : " (slot " + p.sslot + ")")) + " · end snapshot: " + (p.endSnap === null ? "not yet" : e(p.endSnap) + " $41 (slot " + p.eslot + ")") + (p.bad ? " · <b style='color:#ff5c7a'>seen at 0 during contest</b>" : "") + " · flagged rounds: <b>" + p.flags + "</b></p>" + tf(p) + "<p>per game: " + e(JSON.stringify(p.byGame)) + "</p>" +
        "<table><tr><th>time (UTC)</th><th>game</th><th>pts</th><th>flag</th><th>ms</th></tr>" + p.log.slice(-400).map(l => "<tr><td>" + new Date(l[0]).toISOString().slice(5, 19) + "</td><td>" + l[1] + "</td><td>" + l[2] + "</td><td>" + (l[3] || "") + "</td><td>" + (l[4] || "") + "</td></tr>").join("") + "</table>").join("");
      return new Response("<!doctype html><meta name=robots content=noindex><meta name=viewport content='width=device-width'><title>$41 contest review</title><style>body{font:13px system-ui;background:#14081f;color:#fff7e6;padding:16px}td,th{padding:2px 8px;border-bottom:1px solid #3a2a50}th{color:#f6d36b;text-align:left}code{color:#27e1ff}</style><h2>contest #" + d.contest.id + " · " + d.contest.state + "</h2>" + (body || "<p>no eligible scores yet.</p>"),
        { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }
    if (url.pathname === "/admin/cleanup" && req.method === "POST") {
      const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
      if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 24 || !(await sameSecret(tok, env.ADMIN_TOKEN))) return new Response("not found", { status: 404 });
      let b = {}; try { b = await req.json(); } catch {}
      const hubR = await hub().adminCleanup(b);
      const stR = b.resetStats ? await env.STATS.get(env.STATS.idFromName("stats")).resetAll() : null;
      return json({ hub: hubR, stats: stR });
    }
    if (url.pathname === "/contest" && req.method === "GET") return cors(json(await hub().contest()), ok ? origin : "null");
    // Local testing only: mark a player as an eligible holder. Disabled unless DEV_MODE=1 (never set in wrangler.jsonc).
    // The real path will be POST /verify: wallet signMessage nonce (read-only) + Helius $41 balance check (Phase 3).
    if (url.pathname === "/dev/eligible" && env.DEV_MODE === "1" && req.method === "POST") { const b = await req.json(); return json(await hub().setEligible(b.pid, b.wallet, true)); }
    if (url.pathname === "/dev/runalarm" && env.DEV_MODE === "1" && req.method === "POST") { await hub().runScheduled(); return json({ ok: 1 }); }   // local tests: run the scheduled snapshot/review now
    if (url.pathname === "/top" && req.method === "GET") return cors(json(await hub().top(num(url.searchParams.get("n"), 20))), ok ? origin : "null");
    return new Response("not found", { status: 404 });
  },
};

// ------------------------------------------------------------------ HUB
export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.C = cfg(env); this.sql = ctx.storage.sql; this.res = {}; this.ipHits = new Map();
    this.sql.exec("CREATE TABLE IF NOT EXISTS players(pid TEXT PRIMARY KEY, kh TEXT, created INTEGER, name TEXT);" +
      "CREATE TABLE IF NOT EXISTS points(pid TEXT, game TEXT, pts INTEGER, plays INTEGER, best INTEGER, PRIMARY KEY(pid, game));" +
      "CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);" +
      // holder check (Phase 3 fills this): one wallet per player AND one player per wallet
      "CREATE TABLE IF NOT EXISTS wallets(pid TEXT PRIMARY KEY, wallet TEXT UNIQUE, eligible INTEGER, checked INTEGER);" +
      "CREATE TABLE IF NOT EXISTS contests(id INTEGER PRIMARY KEY, state TEXT, start INTEGER, end INTEGER);" +
      // contest score = points earned by an eligible player while the clock runs (all games); 'at' breaks ties
      "CREATE TABLE IF NOT EXISTS cpoints(cid INTEGER, pid TEXT, pts INTEGER, plays INTEGER, at INTEGER, PRIMARY KEY(cid, pid));");
    // saved profile (name + character + tint), so it follows the account; keyed to the wallet once wallet connect lands
    for (const col of ["ch TEXT", "tn TEXT", "merged TEXT"]) { try { this.sql.exec("ALTER TABLE players ADD COLUMN " + col); } catch {} }
    for (const col of ["amt TEXT", "joined INTEGER", "sraw TEXT", "sat INTEGER", "skind TEXT", "sslot INTEGER", "eraw TEXT", "eat INTEGER", "eslot INTEGER", "bad INTEGER"]) { try { this.sql.exec("ALTER TABLE wallets ADD COLUMN " + col); } catch {} }
    this.sql.exec("CREATE TABLE IF NOT EXISTS devkeys(kh TEXT PRIMARY KEY, pid TEXT);" +              // extra device keys for a wallet account
      "CREATE TABLE IF NOT EXISTS wnames(lname TEXT PRIMARY KEY, pid TEXT);" +                         // names are unique across wallets
      "CREATE TABLE IF NOT EXISTS nonces(n TEXT PRIMARY KEY, pid TEXT, wallet TEXT, msg TEXT, exp INTEGER);" +
      "CREATE TABLE IF NOT EXISTS daily(pid TEXT, day TEXT, game TEXT, pts INTEGER, PRIMARY KEY(pid, day, game));" +
      // append-only play log of eligible players during the contest window (one row per flushed batch; never updated or deleted)
      "CREATE TABLE IF NOT EXISTS plays(id INTEGER PRIMARY KEY AUTOINCREMENT, cid INTEGER, pid TEXT, ts INTEGER, log TEXT);");
  }
  kv(k, d) { const r = this.sql.exec("SELECT v FROM kv WHERE k=?", k).toArray()[0]; return r ? JSON.parse(r.v) : d; }
  setkv(k, v) { this.sql.exec("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, JSON.stringify(v)); }
  usage() { const day = new Date().toISOString().slice(0, 10), u = this.kv("usage", null); return u && u.day === day ? u : { day, as: 0, msg: 0, closed: 0 }; }
  balance(pid) { return this.sql.exec("SELECT COALESCE(SUM(pts),0) AS b FROM points WHERE pid=?", pid).one().b; }

  async assign({ pid, key, ex, ip }) {
    const C = this.C, now = Date.now(), u = this.usage();
    if (u.closed || u.as >= C.DAILY_ASSIGNS || u.msg >= C.DAILY_MSGS) return { solo: 1, why: "daily-limit" };
    const hits = (this.ipHits.get(ip) || []).filter(t => t > now - 600000);          // 30 joins / 10 min / IP
    if (hits.length >= 30) return { solo: 1, why: "rate" }; hits.push(now); this.ipHits.set(ip, hits);
    let p = null, newKey;
    if (typeof pid === "string" && typeof key === "string" && pid.length <= 24 && key.length <= 64) {
      p = await this.auth(pid, key);
    }
    if (!p) { p = rid(12); newKey = rid(32); this.sql.exec("INSERT INTO players(pid,kh,created,name) VALUES(?,?,?,?)", p, await sha(newKey), now, ""); }
    const shards = this.kv("shards", {}); let n = 0;
    for (let i = 1; i <= C.MAX; i++) {
      if (ex.includes(i)) continue;
      const rep = shards[i], c = rep && now - rep.at < 900000 ? rep.c : 0;
      this.res[i] = (this.res[i] || []).filter(t => t > now - 20000 && (!rep || t > rep.at));
      if (c + this.res[i].length < C.CAP) { n = i; break; }
    }
    if (!n) return { solo: 1, why: "full" };
    this.res[n].push(now); u.as++; this.setkv("usage", u);
    let wl = this.sql.exec("SELECT wallet, eligible, checked, amt FROM wallets WHERE pid=?", p).toArray()[0] || null;
    if (wl && now - wl.checked > C.RECHECK_MS) { await this.recheck(p, wl.wallet); wl = this.sql.exec("SELECT wallet, eligible, checked, amt FROM wallets WHERE pid=?", p).toArray()[0]; }
    const bal = this.balance(p), pr = this.sql.exec("SELECT name, ch, tn FROM players WHERE pid=?", p).one();
    const dc = Object.fromEntries(this.sql.exec("SELECT game, pts FROM daily WHERE pid=? AND day=?", p, today()).toArray().map(r => [r.game, r.pts]));
    const wallet = wl ? { addr: wl.wallet, eligible: !!wl.eligible, amount: wl.amt } : null;
    return { pid: p, key: newKey, n, bal, prof: pr.name ? pr : null, wallet,
      t: await signTicket({ pid: p, n, bal, w: wl ? 1 : 0, wn: wl ? pr.name : "", wch: wl ? pr.ch : "", wtn: wl ? pr.tn : "", day: today(), dc, exp: now + 60000 }, this.env.TICKET_SECRET) };
  }

  // ---- accounts: primary key, extra device keys (wallet restore), merged anonymous accounts
  async auth(pid, key) {
    if (typeof pid !== "string" || typeof key !== "string" || pid.length > 24 || key.length > 64) return null;
    const kh = await sha(key), row = this.sql.exec("SELECT kh, merged FROM players WHERE pid=?", pid).toArray()[0];
    if (row && row.kh === kh) return row.merged || pid;
    const dk = this.sql.exec("SELECT pid FROM devkeys WHERE kh=?", kh).toArray()[0];
    return dk ? dk.pid : null;
  }

  // ---- $41 balance via Helius (or RPC_URL). Read-only JSON-RPC; the key is a Worker secret.
  async holdings(wallet) {
    const url = this.env.RPC_URL || (this.env.HELIUS_KEY ? "https://mainnet.helius-rpc.com/?api-key=" + this.env.HELIUS_KEY : "");
    if (!url) throw new Error("no rpc configured");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTokenAccountsByOwner", params: [wallet, { mint: MINT }, { encoding: "jsonParsed", commitment: "confirmed" }] }) });
    const j = await r.json(); if (!r.ok || j.error) throw new Error("rpc " + (j.error && j.error.message || r.status));
    let raw = 0n, dec = 6; for (const a of j.result.value || []) { const info = a.account.data.parsed.info; if (info.mint === MINT) { raw += BigInt(info.tokenAmount.amount); dec = info.tokenAmount.decimals | 0; } }
    return { raw, dec };
  }
  rpcUrl() { return this.env.RPC_URL || (this.env.HELIUS_KEY ? "https://mainnet.helius-rpc.com/?api-key=" + this.env.HELIUS_KEY : ""); }
  async rpc(method, params) {
    const url = this.rpcUrl(); if (!url) throw new Error("no rpc configured");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
    const j = await r.json(); if (!r.ok || j.error) throw new Error("rpc " + (j.error && j.error.message || r.status)); return j.result;
  }
  // ONE getMultipleAccounts call for up to 100 wallets' $41 token accounts: every balance is read at the same slot.
  async snapshotBatch(rows) {   // rows: [{pid, wallet}]
    const atas = await Promise.all(rows.map(r => ataOf(r.wallet)));
    const out = new Map(); let slot = null;
    for (let i = 0; i < atas.length; i += 100) {
      const chunk = atas.slice(i, i + 100), res = await this.rpc("getMultipleAccounts", [chunk, { encoding: "base64", commitment: "confirmed" }]);
      slot = res.context && res.context.slot;
      chunk.forEach((_, k) => { const amt = tokenAcctAmount(res.value[k]); out.set(rows[i + k].pid, amt === null ? 0n : amt); });
    }
    return { out, slot };
  }
  // kind: 'start' (contest start, all wallets) | 'late' (verified after the start) | 'end' (contest end, wallets with points)
  async snapshot(kind, cid, rows) {
    if (!rows.length || !this.rpcUrl()) return { ok: true, n: 0, skipped: !this.rpcUrl() };
    try {
      const { out, slot } = await this.snapshotBatch(rows), now = Date.now();
      this.ctx.storage.transactionSync(() => {
        for (const r of rows) {
          const raw = out.get(r.pid), held = raw > 0n && raw >= this.C.MIN_HOLD;
          if (kind === "end") this.sql.exec("UPDATE wallets SET eraw=?, eat=?, eslot=?, bad=CASE WHEN ?=0 THEN 1 ELSE bad END WHERE pid=?", raw.toString(), now, slot, held ? 1 : 0, r.pid);
          else this.sql.exec("UPDATE wallets SET sraw=?, sat=?, skind=?, sslot=?, bad=CASE WHEN ?=0 THEN 1 ELSE bad END WHERE pid=?", raw.toString(), now, kind, slot, held ? 1 : 0, r.pid);
        }
      });
      return { ok: true, n: rows.length, slot };
    } catch (e) { return { ok: false, err: String(e && e.message).slice(0, 80) }; }
  }
  async snapshotStart(cid) {
    const rows = this.sql.exec("SELECT pid, wallet FROM wallets WHERE joined IS NOT NULL").toArray();
    const r = await this.snapshot("start", cid, rows);
    this.setkv("snapstart_" + cid, { ...r, at: Date.now(), tries: (this.kv("snapstart_" + cid, { tries: 0 }).tries || 0) + 1 });
    return r;
  }

  async recheck(pid, wallet) {
    try { const { raw, dec } = await this.holdings(wallet), el = raw > 0n && raw >= this.C.MIN_HOLD ? 1 : 0, amt = (Number(raw) / 10 ** dec).toString();
      this.sql.exec("UPDATE wallets SET eligible=?, amt=?, checked=?, joined=COALESCE(joined, CASE WHEN ?=1 THEN ? END) WHERE pid=?", el, amt, Date.now(), el, Date.now(), pid);
      if (!el && this.sql.exec("SELECT state FROM contests ORDER BY id DESC LIMIT 1").toArray()[0]?.state === "running") this.sql.exec("UPDATE wallets SET bad=1 WHERE pid=?", pid);   // periodic recheck saw 0 during the contest: out for this contest
      return { ok: 1, eligible: !!el, amount: amt };
    } catch (e) { return { err: "balance check failed, try again", detail: String(e && e.message).slice(0, 80) }; }
  }

  async walletNonce({ pid, key, wallet }) {
    const p = await this.auth(pid, key); if (!p) return { err: "account" };
    if (!b58dec(wallet)) return { err: "wallet" };
    const n = rid(16), now = Date.now();
    const msg = "fortyone lobby sign-in\n\nwallet: " + wallet + "\nnonce: " + n + "\nissued: " + new Date(now).toISOString() +
      "\n\nread only. this proves you own this wallet so we can check that you hold 41. it is not a transaction and cannot move funds.";
    this.sql.exec("DELETE FROM nonces WHERE exp < ?", now);
    this.sql.exec("INSERT INTO nonces(n,pid,wallet,msg,exp) VALUES(?,?,?,?,?)", n, p, wallet, msg, now + this.C.NONCE_MS);
    return { msg };
  }

  uniqueName(want, pid) {   // names are unique per wallet: first come keeps it, others get a short suffix
    let base = nameOk(want) ? want.trim() : "player_" + pid.slice(0, 4), name = base, i = 0;
    while (true) { const o = this.sql.exec("SELECT pid FROM wnames WHERE lname=?", name.toLowerCase()).toArray()[0]; if (!o || o.pid === pid) break; name = base.slice(0, 13) + "_" + (++i + 1); }
    return name;
  }
  claimName(pid, name) { this.sql.exec("DELETE FROM wnames WHERE pid=?", pid); this.sql.exec("INSERT INTO wnames(lname,pid) VALUES(?,?)", name.toLowerCase(), pid); }

  async verifyWallet({ pid, key, wallet, sig, local }) {
    const p0 = await this.auth(pid, key); if (!p0) return { err: "account" };
    const pub = b58dec(wallet), sb = b64dec(sig); if (!pub || !sb || sb.length !== 64) return { err: "bad signature" };
    const nrow = this.sql.exec("SELECT * FROM nonces WHERE pid=? AND wallet=? AND exp>? ORDER BY exp DESC LIMIT 1", p0, wallet, Date.now()).toArray()[0];
    if (!nrow) return { err: "sign-in expired, try again" };
    this.sql.exec("DELETE FROM nonces WHERE n=?", nrow.n);                              // single use
    let good = false;
    try { const k = await crypto.subtle.importKey("raw", pub, { name: "Ed25519" }, false, ["verify"]); good = await crypto.subtle.verify({ name: "Ed25519" }, k, sb, enc.encode(nrow.msg)); } catch {}
    if (!good) return { err: "bad signature" };
    const mine = this.sql.exec("SELECT wallet FROM wallets WHERE pid=?", p0).toArray()[0];
    if (mine && mine.wallet !== wallet) return { err: "this player is already linked to another wallet (one wallet per player)" };
    const owner = this.sql.exec("SELECT pid FROM wallets WHERE wallet=?", wallet).toArray()[0];
    let target = p0, newKey, restored = false;
    if (owner && owner.pid !== p0) {        // same wallet on another device: switch to the wallet's account, fold this device's points in
      target = owner.pid; newKey = rid(32); restored = true;
      this.ctx.storage.transactionSync(() => {
        this.sql.exec("INSERT INTO points(pid,game,pts,plays,best) SELECT ?, game, pts, plays, best FROM points WHERE pid=? ON CONFLICT(pid,game) DO UPDATE SET pts=pts+excluded.pts, plays=plays+excluded.plays, best=MAX(best,excluded.best)", target, p0);
        this.sql.exec("DELETE FROM points WHERE pid=?", p0);
        this.sql.exec("UPDATE players SET merged=? WHERE pid=?", target, p0);
      });
      newKey && this.sql.exec("INSERT INTO devkeys(kh,pid) VALUES(?,?)", await sha(newKey), target);
    } else if (!owner) {
      this.sql.exec("INSERT INTO wallets(pid,wallet,eligible,checked) VALUES(?,?,0,0)", target, wallet);
    }
    const chk = await this.recheck(target, wallet);
    await this.checkStart(Date.now());   // this verify may be the 5th holder: start snapshot includes it
    { const c = this.contestRow(Date.now()), w0 = this.sql.exec("SELECT sraw, wallet FROM wallets WHERE pid=?", target).toArray()[0];
      if (c.state === "running" && w0 && w0.sraw === null && !chk.err) await this.snapshot("late", c.id, [{ pid: target, wallet: w0.wallet }]);   // verified after the start: own snapshot now
    }
    // profile: first connect migrates the local save (f41lobby.v1); later devices restore the wallet's saved profile
    const pr = this.sql.exec("SELECT name, ch, tn FROM players WHERE pid=?", target).one();
    let prof;
    if (restored && pr.name) prof = { name: pr.name, ch: pr.ch || CHARS[0], tn: pr.tn || "none" };
    else {
      const l = local || {}; const name = this.uniqueName(l.name || pr.name, target);
      prof = { name, ch: CHARS.includes(l.ch) ? l.ch : (pr.ch || CHARS[0]), tn: TINTS.includes(l.tn) ? l.tn : (pr.tn || "none") };
      this.sql.exec("UPDATE players SET name=?, ch=?, tn=? WHERE pid=?", prof.name, prof.ch, prof.tn, target);
    }
    this.claimName(target, prof.name);
    const w = this.sql.exec("SELECT eligible, amt FROM wallets WHERE pid=?", target).one();
    return { pid: target, key: newKey, restored, wallet, eligible: !!w.eligible, amount: w.amt, balanceErr: chk.err, prof,
      renamed: !restored && local && local.name && prof.name !== local.name ? prof.name : undefined, contest: this.summary(Date.now()) };
  }

  // wallet players rename through here so names stay unique per wallet
  async setName(pid, name, ch, tn) {
    const pr = this.sql.exec("SELECT name FROM players WHERE pid=?", pid).one();
    let final = pr.name, err;
    if (name && name !== pr.name) {
      if (!nameOk(name)) err = "name not allowed";
      else { const o = this.sql.exec("SELECT pid FROM wnames WHERE lname=?", name.toLowerCase()).toArray()[0]; if (o && o.pid !== pid) err = "name taken"; else { final = name; this.claimName(pid, name); } }
    }
    this.sql.exec("UPDATE players SET name=?, ch=?, tn=? WHERE pid=?", final, CHARS.includes(ch) ? ch : CHARS[0], TINTS.includes(tn) ? tn : "none", pid);
    return { name: final, err };
  }

  // Shards call this in batches (on leave, and at most about once a minute while active).
  async report({ n, c, msgs, deltas, live }) {
    const now = Date.now(), u = this.usage(), shards = this.kv("shards", {});
    const ct = this.contestRow(now);
    const elig = new Set(this.sql.exec("SELECT pid FROM wallets w WHERE w.eligible=1 AND COALESCE(w.bad,0)=0" + (this.rpcUrl() && ct.state !== "waiting" ? " AND w.sraw IS NOT NULL AND CAST(w.sraw AS INTEGER) > 0" : "")).toArray().map(r => r.pid));
    this.ctx.storage.transactionSync(() => {
      // count points EARNED inside the window (d.ps = when the batch started), even if the batch lands up to 5 min after the end
      const counting = ct.state === "running" || (ct.state === "ended" && now - ct.end < 300000);
      if (counting) for (const d of deltas || []) {
        if (!elig.has(d.pid) || !d.ps || d.ps < ct.start || d.ps >= ct.end) continue; let pts = 0, plays = 0;
        for (const v of Object.values(d.g || {})) { pts += v[0] | 0; plays += v[1] | 0; }
        if (d.log && d.log.length) this.sql.exec("INSERT INTO plays(cid,pid,ts,log) VALUES(?,?,?,?)", ct.id, d.pid, now, JSON.stringify(d.log.map(l => [d.lb + l[1], l[0], l[2], l[3], l[4]])));
        if (pts || plays) this.sql.exec("INSERT INTO cpoints(cid,pid,pts,plays,at) VALUES(?,?,?,?,?) ON CONFLICT(cid,pid) DO UPDATE SET pts=pts+excluded.pts, plays=plays+excluded.plays, at=CASE WHEN excluded.pts>0 THEN excluded.at ELSE at END", ct.id, d.pid, pts, plays, now);
      }
      const lv = this.kv("live", {}); lv[n] = { p: (live || []).slice(0, 64), at: now }; this.setkv("live", lv);
      for (const d of deltas || []) {
        for (const [g, v] of Object.entries(d.g || {})) {
          this.sql.exec("INSERT INTO points(pid,game,pts,plays,best) VALUES(?,?,?,?,?) ON CONFLICT(pid,game) DO UPDATE SET pts=pts+excluded.pts, plays=plays+excluded.plays, best=MAX(best,excluded.best)", d.pid, g, v[0] | 0, v[1] | 0, v[2] | 0);
          if (v[0] | 0) this.sql.exec("INSERT INTO daily(pid,day,game,pts) VALUES(?,?,?,?) ON CONFLICT(pid,day,game) DO UPDATE SET pts=pts+excluded.pts", d.pid, d.day || today(), g, v[0] | 0);
        }
        if (d.name && !d.w) this.sql.exec("UPDATE players SET name=?, ch=?, tn=? WHERE pid=?", d.name, d.ch || null, d.tn || null, d.pid);
      }
      shards[n] = { c, at: now }; this.setkv("shards", shards);
      u.msg += msgs | 0; if (u.msg >= this.C.DAILY_MSGS) u.closed = 1; this.setkv("usage", u);
    });
    await this.checkStart(now);
    return { closed: u.closed, contest: this.summary(now), lb: await this.lbBoard() };
  }

  // ---- contest state machine: waiting -> running (auto, 5 distinct holder wallets joined) -> ended (frozen for manual payout)
  contestRow(now) {
    let c = this.sql.exec("SELECT * FROM contests ORDER BY id DESC LIMIT 1").toArray()[0];
    if (!c) { this.sql.exec("INSERT INTO contests(id,state,start,end) VALUES(1,'waiting',0,0)"); c = { id: 1, state: "waiting", start: 0, end: 0 }; }
    if (c.state === "running" && now >= c.end) { this.sql.exec("UPDATE contests SET state='ended' WHERE id=?", c.id); c.state = "ended"; }
    return c;
  }
  eligibleLive(now) {
    const lv = this.kv("live", {}), pids = new Set();
    for (const s of Object.values(lv)) if (now - s.at < 900000) s.p.forEach(p => pids.add(p));
    if (!pids.size) return 0;
    const el = new Set(this.sql.exec("SELECT pid FROM wallets WHERE eligible=1").toArray().map(r => r.pid));
    let k = 0; for (const p of pids) if (el.has(p)) k++; return k;
  }
  joinedCount() { return this.sql.exec("SELECT COUNT(*) AS n FROM wallets WHERE joined IS NOT NULL").one().n; }   // distinct verified holder wallets, ever
  async checkStart(now) {
    const c = this.contestRow(now);
    if (c.state === "waiting" && this.joinedCount() >= this.C.CONTEST_NEED) {
      this.sql.exec("UPDATE contests SET state='running', start=?, end=? WHERE id=?", now, now + this.C.CONTEST_MS, c.id);
      this.ctx.storage.setAlarm(now + this.C.CONTEST_MS + 1000);
      const r = await this.snapshotStart(c.id);   // all holder wallets read in one call, at one slot
      if (!r.ok) await this.ctx.storage.setAlarm(Date.now() + 60000);   // retry the start snapshot soon (alarm re-arms the end alarm after)
    }
  }
  async runScheduled() { return this.alarm(); }
  async alarm() {   // retries the start snapshot, or at contest end: freeze, end snapshot of every wallet with points, transfer review
    const now = Date.now(), c = this.contestRow(now);
    if (c.state === "running") {
      const ss = this.kv("snapstart_" + c.id, null);
      if (ss && !ss.ok && ss.tries < 10) { const r = await this.snapshotStart(c.id); if (!r.ok && ss.tries + 1 < 10) { await this.ctx.storage.setAlarm(now + 60000); return; } }
      await this.ctx.storage.setAlarm(c.end + 1000); return;
    }
    if (c.state !== "ended") return;
    const rows = this.sql.exec("SELECT c.pid, w.wallet FROM cpoints c JOIN wallets w ON w.pid=c.pid WHERE c.cid=?", c.id).toArray();
    const r = await this.snapshot("end", c.id, rows);
    if (!r.ok && (this.kv("snapend_tries_" + c.id, 0) < 10)) { this.setkv("snapend_tries_" + c.id, this.kv("snapend_tries_" + c.id, 0) + 1); await this.ctx.storage.setAlarm(now + 60000); return; }
    try { await this.transferReview(c); } catch (e) { console.log("review failed", e && e.message); }
    this.setkv("final_" + c.id, { at: now, top: this.summary(now).top });
  }

  // ---- transfer-history review (payout review only, never automatic disqualification)
  // Standard RPC only (free plan): getSignaturesForAddress on the wallet's $41 token account (1 credit) + getTransaction jsonParsed (1 credit each, capped).
  async transferReview(c) {
    if (!this.rpcUrl()) return null;
    const top = this.sql.exec("SELECT c.pid, w.wallet, p.name FROM cpoints c JOIN wallets w ON w.pid=c.pid JOIN players p ON p.pid=c.pid WHERE c.cid=? ORDER BY c.pts DESC, c.at ASC LIMIT ?", c.id, this.C.REVIEW_N).toArray();
    const reg = new Map(this.sql.exec("SELECT w.wallet, p.name FROM wallets w JOIN players p ON p.pid=w.pid").toArray().map(r => [r.wallet, r.name]));
    const from = Math.floor(((c.start || Date.now()) - this.C.PRE_MS) / 1000), to = Math.floor((c.end || Date.now()) / 1000) + 300;
    const res = { at: Date.now(), from, to, calls: 0, wallets: [] };
    for (const t of top) {
      const w = { name: t.name, wallet: t.wallet, flags: [], scanned: 0, truncated: false, err: null };
      try {
        const ata = await ataOf(t.wallet);
        const sigs = await this.rpc("getSignaturesForAddress", [ata, { limit: 100 }]); res.calls++;
        const inWin = sigs.filter(x => !x.err && x.blockTime && x.blockTime >= from && x.blockTime <= to);
        if (inWin.length > this.C.REVIEW_TX || sigs.length === 100 && sigs[sigs.length - 1].blockTime >= from) w.truncated = true;
        for (const sg of inWin.slice(0, this.C.REVIEW_TX)) {
          const tx = await this.rpc("getTransaction", [sg.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }]); res.calls++; w.scanned++;
          if (!tx || !tx.meta) continue;
          const delta = {};
          for (const [arr, sign] of [[tx.meta.preTokenBalances || [], -1n], [tx.meta.postTokenBalances || [], 1n]])
            for (const b of arr) if (b.mint === MINT && b.owner) delta[b.owner] = (delta[b.owner] || 0n) + sign * BigInt(b.uiTokenAmount.amount);
          const mine = delta[t.wallet] || 0n; if (mine === 0n) continue;
          for (const [o, d] of Object.entries(delta)) {
            if (o === t.wallet || !reg.has(o)) continue;
            if ((mine < 0n && d > 0n) || (mine > 0n && d < 0n)) w.flags.push({ dir: mine < 0n ? "sent to" : "received from", other: o, otherName: reg.get(o), amount: fmtAmt(mine < 0n ? -mine : mine),
              when: new Date(sg.blockTime * 1000).toISOString(), before: c.start ? sg.blockTime * 1000 < c.start : false, sig: sg.signature });
          }
        }
      } catch (e) { w.err = String(e && e.message).slice(0, 80); }
      res.wallets.push(w);
    }
    this.setkv("review_" + c.id, res); return res;
  }
  async adminTop3(scan) {
    if (scan) { const c = this.contestRow(Date.now()); if (c.state !== "waiting") await this.transferReview(c); }
    const now = Date.now(), c = this.contestRow(now);
    const top = this.sql.exec("SELECT c.pid, c.pts, p.name, w.wallet, w.amt AS amount, w.eligible, w.checked, w.sraw, w.sat, w.skind, w.sslot, w.eraw, w.eat, w.eslot, w.bad, CASE WHEN " + this.eligSql(c) + " THEN 1 ELSE 0 END AS contest_ok FROM cpoints c JOIN players p ON p.pid=c.pid JOIN wallets w ON w.pid=c.pid WHERE c.cid=? ORDER BY c.pts DESC, c.at ASC LIMIT ?", c.id, this.C.REVIEW_N).toArray();
    const review = this.kv("review_" + c.id, null);
    for (const t of top) { t.startSnap = t.sraw === null ? null : fmtAmt(BigInt(t.sraw)); t.endSnap = t.eraw === null ? null : fmtAmt(BigInt(t.eraw));
      t.transfers = review ? (review.wallets.find(x => x.wallet === t.wallet) || null) : null; }
    for (const t of top) {
      t.log = this.sql.exec("SELECT log FROM plays WHERE cid=? AND pid=? ORDER BY id", c.id, t.pid).toArray().flatMap(r => JSON.parse(r.log));
      t.flags = t.log.filter(l => l[3]).length; t.byGame = {};
      for (const l of t.log) { const g = t.byGame[l[1]] || (t.byGame[l[1]] = { rounds: 0, pts: 0 }); g.rounds++; g.pts += l[2]; }
      delete t.pid;
    }
    return { contest: this.summary(now), top, review, snapstart: this.kv("snapstart_" + c.id, null), final: this.kv("final_" + c.id, null) };
  }
  // contest-eligible = current holder AND never seen at 0 by a snapshot/periodic recheck AND (if rpc configured) has a nonzero start/late snapshot AND (after end) a nonzero end snapshot
  eligSql(c) {
    let q = "w.eligible=1 AND COALESCE(w.bad,0)=0";
    if (this.rpcUrl()) { q += " AND w.sraw IS NOT NULL AND CAST(w.sraw AS INTEGER) > 0"; if (c.state === "ended") q += " AND w.eraw IS NOT NULL AND CAST(w.eraw AS INTEGER) > 0"; }
    return q;
  }
  summary(now) {
    const c = this.contestRow(now);
    const top = this.sql.exec("SELECT p.name AS name, c.pts AS pts FROM cpoints c JOIN players p ON p.pid=c.pid JOIN wallets w ON w.pid=c.pid AND " + this.eligSql(c) + " WHERE c.cid=? ORDER BY c.pts DESC, c.at ASC LIMIT 3", c.id).toArray();
    return { id: c.id, state: c.state, start: c.start, end: c.end, now, need: this.C.CONTEST_NEED, joined: this.joinedCount(), prizes: PRIZES, currency: "SOL", top };
  }
  async contest() { return this.summary(Date.now()); }
  async setEligible(pid, wallet, ok) {
    try { this.sql.exec("INSERT INTO wallets(pid,wallet,eligible,checked) VALUES(?,?,?,?) ON CONFLICT(pid) DO UPDATE SET wallet=excluded.wallet, eligible=excluded.eligible, checked=excluded.checked", pid, wallet, ok ? 1 : 0, Date.now()); }
    catch (e) { return { err: "wallet already linked to another player" }; }
    if (ok) this.sql.exec("UPDATE wallets SET joined=COALESCE(joined, ?) WHERE pid=?", Date.now(), pid);
    await this.checkStart(Date.now()); return { ok: 1, contest: this.summary(Date.now()) };
  }

  // Deletes players whose CURRENT name matches one of the given patterns (SQL LIKE, case-insensitive), plus everything keyed to them.
  async adminCleanup({ patterns, dry }) {
    const pats = (Array.isArray(patterns) ? patterns : []).filter(p => typeof p === "string" && p.length >= 3 && p.length <= 32);
    if (!pats.length) return { err: "no patterns" };
    const found = new Map();
    for (const p of pats) for (const r of this.sql.exec("SELECT pid, name FROM players WHERE lower(name) LIKE lower(?)", p).toArray()) found.set(r.pid, r.name);
    const pids = [...found.keys()];
    if (!dry && pids.length) this.ctx.storage.transactionSync(() => {
      for (const pid of pids) for (const t of ["points", "wallets", "cpoints", "daily", "plays", "devkeys", "wnames", "nonces"]) this.sql.exec("DELETE FROM " + t + " WHERE pid=?", pid);
      for (const pid of pids) this.sql.exec("DELETE FROM players WHERE pid=?", pid);
      const lv = this.kv("live", {}); for (const k of Object.keys(lv)) lv[k].p = lv[k].p.filter(p => !found.has(p)); this.setkv("live", lv);
    });
    const left = this.sql.exec("SELECT name FROM players").toArray().map(r => r.name);
    return { dry: !!dry, deleted: pids.map(p => found.get(p)), contest: this.summary(Date.now()), remainingPlayers: left.length, remainingNames: left };
  }
  async top(limit) {   // all games count toward the ledger total; only named players with points
    limit = Math.max(1, Math.min(50, limit | 0));
    return this.sql.exec("SELECT p.name AS name, SUM(t.pts) AS pts FROM points t JOIN players p ON p.pid=t.pid WHERE p.name<>'' GROUP BY t.pid HAVING SUM(t.pts)>0 ORDER BY pts DESC LIMIT ?", limit).toArray();
  }
  async lbBoard() {   // VIP leaderboard: top 8 by server points + the contest state and its top 3 (shown while the contest runs)
    const c = this.summary(Date.now());
    return { rows: (await this.top(8)).map(r => ({ name: r.name, pts: r.pts | 0 })), contest: { state: c.state, top: c.top } };
  }
  async debug() { return { usage: this.usage(), shards: this.kv("shards", {}), players: this.sql.exec("SELECT COUNT(*) AS n FROM players").one().n }; }
}

// ------------------------------------------------------------------ SHARD
const r2 = v => Math.round(v * 100) / 100;
const pub = a => [a.id, a.name, a.ch, a.tn, r2(a.x), r2(a.z), r2(a.yaw), a.an];
export class Shard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.C = cfg(env); this.lastHk = 0;
    this.chat = [];   // last CHAT_HISTORY room messages in memory only
    this.reports = [];
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));   // keep-alive without waking the DO
  }
  live() { return this.ctx.getWebSockets().map(w => [w, w.deserializeAttachment()]).filter(([, a]) => a && !a.gone); }
  send(w, o) { try { w.send(typeof o === "string" ? o : JSON.stringify(o)); } catch {} }
  bcast(o, except) { const s = JSON.stringify(o); for (const [w, a] of this.live()) if (w !== except && a.j) this.send(w, s); }

  async fetch(req) {
    const tk = JSON.parse(req.headers.get("x-tk")), now = Date.now(), C = this.C;
    for (const [w, a] of this.live()) if (a.pid === tk.pid) await this.leave(w, a, "replaced");   // one session per player per lobby
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    const others = this.live().filter(([w]) => w !== server);
    if (others.length >= C.CAP) { server.serializeAttachment({ gone: 1 }); this.send(server, { t: "full" }); server.close(4001, "full"); return new Response(null, { status: 101, webSocket: client }); }
    const used = new Set(others.map(([, a]) => a.id)); let id = 1; while (used.has(id)) id++;
    const a = { pid: tk.pid, n: tk.n, id, j: 0, name: "", ch: CHARS[0], tn: "none", x: 0, z: 4, yaw: 0, an: 0, mt: now, tpt: 0,
      bal: tk.bal, gs: {}, pend: {}, ps: 0, mc: 0, rl: [16, now], drop: 0, last: now,
      w: tk.w || 0, wn: tk.wn || "", day: tk.day || today(), dc: tk.dc || {}, log: [], lb: 0 };
    server.serializeAttachment(a);
    await this.flush();   // tell the hub the new head-count + live players (1 small request per join)
    this.send(server, { t: "hi", id, n: tk.n, cap: C.CAP, bal: tk.bal, contest: (await this.ctx.storage.get("contest")) || null, lb: (await this.ctx.storage.get("lb")) || null, players: others.filter(([, o]) => o.j).map(([, o]) => pub(o)), chat: this.chat.slice(-CHAT_HISTORY) });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(); if (!a || a.gone) return;
    const now = Date.now(); a.mc++;
    let [tok, t] = a.rl; tok = Math.min(16, tok + (now - t) / 1000 * 8);           // 8 msg/s sustained, burst 16
    if (tok < 1 || typeof raw !== "string" || raw.length > 600) {
      a.rl = [tok, now]; ws.serializeAttachment(a);
      if (++a.drop > 300) await this.leave(ws, a, "abuse");
      else ws.serializeAttachment(a);
      return;
    }
    a.rl = [tok - 1, now]; a.last = now;
    let m; try { m = JSON.parse(raw); } catch { ws.serializeAttachment(a); return; }
    if (Array.isArray(m) && m[0] === "m") this.move(ws, a, m, now);
    else if (m && m.t === "p") await this.profile(ws, a, m);
    else if (m && m.t === "g") this.game(ws, a, m, now);
    else if (m && m.t === "c") this.chatMsg(ws, a, m, now);
    else if (m && m.t === "report") this.reportMsg(ws, a, m, now);
    ws.serializeAttachment(a);
    await this.housekeep(now);
  }

  chatMsg(ws, a, m, now) {
    if (!a.j) return;
    // separate chat bucket: 1 msg / 2s sustained, burst CHAT_BURST
    let [tok, t] = a.crl || [CHAT_BURST, now];
    tok = Math.min(CHAT_BURST, tok + (now - t) / CHAT_RATE_MS);
    if (tok < 1) { a.crl = [tok, now]; this.send(ws, { t: "cerr", err: "slow" }); return; }
    a.crl = [tok - 1, now];
    const r = filterChat(m.txt);
    if (r.err) { this.send(ws, { t: "cerr", err: r.err }); return; }
    const msg = { id: a.id, name: a.name || ("player" + a.id), txt: r.text, at: now };
    this.chat.push(msg);
    if (this.chat.length > CHAT_HISTORY) this.chat = this.chat.slice(-CHAT_HISTORY);
    this.bcast({ t: "c", m: msg });
  }

  reportMsg(ws, a, m, now) {
    if (!a.j) return;
    const target = Number.isInteger(m.id) ? m.id : 0;
    const why = typeof m.why === "string" ? m.why.slice(0, 120) : "";
    const row = { by: a.id, byName: a.name, target, why, at: now };
    this.reports.push(row);
    if (this.reports.length > 100) this.reports = this.reports.slice(-100);
    console.log("chat-report", JSON.stringify(row));
    this.send(ws, { t: "reported" });
  }

  move(ws, a, m, now) {
    if (!a.j) return;
    let [, x, z, yaw, an, tp] = m;
    if (![x, z, yaw].every(Number.isFinite)) return;
    x = Math.max(-80, Math.min(80, x)); z = Math.max(-120, Math.min(80, z)); an = [0, 1, 2, 3].includes(an) ? an : 0;
    const dt = Math.max(0.05, (now - a.mt) / 1000), dist = Math.hypot(x - a.x, z - a.z);
    if (dist > 14 * dt + 1.5) { if (!(tp === 1 && now - a.tpt > 1500)) return; a.tpt = now; }   // too fast and not a (rate-limited) quick-travel
    Object.assign(a, { x, z, yaw, an, mt: now });
    this.bcast(["m", a.id, r2(x), r2(z), r2(yaw), an], ws);
  }

  async profile(ws, a, m) {
    if (a.w) {                     // wallet player: the name is stored server-side, unique per wallet
      if (!a.j) m = { ...m, name: a.wn || m.name };
      else if (m.name !== a.name || m.ch !== a.ch || m.tn !== a.tn) {
        if (Date.now() - (a.rn || 0) < 3000) return; a.rn = Date.now();
        const r = await this.env.HUB.get(this.env.HUB.idFromName("hub")).setName(a.pid, m.name, m.ch, m.tn);
        if (r.err) this.send(ws, { t: "nameerr", err: r.err, name: r.name }); m = { ...m, name: r.name };
      }
    }
    const name = nameOk(m.name) ? m.name.trim() : "player" + a.id;
    const taken = this.live().some(([w, o]) => w !== ws && o.j && o.name.toLowerCase() === name.toLowerCase());
    a.name = taken && !a.w ? (name.slice(0, 13) + "_" + a.id) : name;
    a.ch = CHARS.includes(m.ch) ? m.ch : CHARS[0]; a.tn = TINTS.includes(m.tn) ? m.tn : "none";
    if (Number.isFinite(m.x) && Number.isFinite(m.z) && !a.j) { a.x = Math.max(-80, Math.min(80, m.x)); a.z = Math.max(-120, Math.min(80, m.z)); }
    const first = !a.j; a.j = 1;
    this.send(ws, { t: "me", name: a.name });
    this.bcast(first ? { t: "j", p: pub(a) } : { t: "u", p: pub(a) }, ws);
  }

  game(ws, a, m, now) {
    const q = Number.isInteger(m.q) ? m.q : 0;
    if (typeof m.g !== "string" || typeof m.a !== "string") return this.send(ws, { t: "r", q, err: "bad" });
    const r = play(a.gs, m.g, m.a, m, now);
    if (r.err) return this.send(ws, { t: "r", q, err: r.err, bal: a.bal });
    const day = today(); if (a.day !== day) { a.day = day; a.dc = {}; }
    const cap = this.C.CAPS[m.g]; let capped = 0;
    if (cap && r.win) { const used = a.dc[m.g] || 0; if (used + r.win > cap) { r.win = Math.max(0, cap - used); capped = 1; if (r.r) r.r.win = r.win; } }
    if (r.win) a.dc[m.g] = (a.dc[m.g] || 0) + r.win;
    if (a.w && r.done) {           // play log for wallet players (kept by the hub only during the contest window)
      if (!a.lb) a.lb = now; a.log.push([m.g, now - a.lb, r.win | 0, r.flag || (capped ? "cap" : 0), r.el | 0]);
      if (a.log.length >= 30 && !a.ps) a.ps = 1;   // forces a flush on the next housekeeping pass
    }
    if (r.win || r.done) {
      const p = a.pend[m.g] || (a.pend[m.g] = [0, 0, 0]);
      p[0] += r.win | 0; p[1] += r.done ? 1 : 0; p[2] = Math.max(p[2], r.win | 0);
      a.bal += r.win | 0; if (!a.ps) a.ps = now;
    }
    this.send(ws, { t: "r", q, ...r.r, capped, bal: a.bal });
  }

  // Runs on incoming messages only (no timers, so idle lobbies hibernate and cost nothing).
  async housekeep(now) {
    if (now - this.lastHk < Math.min(15000, this.C.FLUSH_MS)) return; this.lastHk = now;
    const L = this.live();
    for (const [w, a] of L) if (now - a.last > this.C.IDLE_MS) await this.leave(w, a, "idle");
    if (L.some(([, a]) => a.ps && now - a.ps > this.C.FLUSH_MS)) await this.flush();
  }

  takeDeltas(list) {
    const deltas = []; let msgs = 0;
    for (const [w, a] of list) {
      msgs += a.mc; a.mc = 0;
      if (Object.keys(a.pend).length || a.name || a.log.length) deltas.push({ pid: a.pid, name: a.j ? a.name : "", ch: a.ch, tn: a.tn, ps: a.ps === 1 ? (a.lb || Date.now()) : a.ps, day: a.day, w: a.w, log: a.log, lb: a.lb, g: a.pend });
      a.pend = {}; a.ps = 0; a.log = []; a.lb = 0; try { w.serializeAttachment(a); } catch {}
    }
    return { deltas: deltas.filter(d => Object.keys(d.g).length || d.name || d.log.length), msgs };
  }

  async flush(extra = []) {
    const L = this.live(), n = (L[0] && L[0][1].n) || (extra[0] && extra[0][1].n) || 0;
    if (!n) return;
    const { deltas, msgs } = this.takeDeltas([...L, ...extra]);
    let r = { closed: 0 };
    try { r = await this.env.HUB.get(this.env.HUB.idFromName("hub")).report({ n, c: L.length, msgs, deltas, live: L.map(([, a]) => a.pid) }); } catch (e) { console.log("report failed", e && e.message); }
    if (r.contest) {   // push contest changes to everyone; stored so new arrivals get it in "hi"
      const k = JSON.stringify({ ...r.contest, now: 0 }), old = await this.ctx.storage.get("ck");
      if (k !== old) { await this.ctx.storage.put("ck", k); await this.ctx.storage.put("contest", r.contest); this.bcast({ t: "contest", c: r.contest }); }
    }
    if (r.lb) {   // push leaderboard changes to everyone (only when something changed)
      const k = JSON.stringify(r.lb), old = await this.ctx.storage.get("lbk");
      if (k !== old) { await this.ctx.storage.put("lbk", k); await this.ctx.storage.put("lb", r.lb); this.bcast({ t: "lb", lb: r.lb }); }
    }
    if (r.closed) for (const [w, a] of this.live()) { this.send(w, { t: "solo", why: "daily-limit" }); await this.leave(w, a, "daily-limit", true); }
  }

  async leave(ws, a, why, noFlush) {
    if (a.gone) return; a.gone = 1;
    const snap = { ...a }; a.pend = {}; a.mc = 0;
    try { ws.serializeAttachment(a); } catch {}
    if (why !== "closed") { this.send(ws, { t: "bye", why }); try { ws.close(4000, why); } catch {} }
    if (snap.j) this.bcast(["l", snap.id], ws);
    if (!noFlush) await this.flush([[{ serializeAttachment() {} }, snap]]);
  }
  async webSocketClose(ws) { const a = ws.deserializeAttachment(); if (a && !a.gone) await this.leave(ws, a, "closed"); }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a && !a.gone) await this.leave(ws, a, "closed"); }
}

// ------------------------------------------------------------------ STATS (anonymous visitor counts)
// Deduped per id per day: a repeat event the same day costs zero writes.
export class Stats extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS ids(vid TEXT PRIMARY KEY, first TEXT, world INTEGER, wallet INTEGER);" +
      "CREATE TABLE IF NOT EXISTS seen(day TEXT, vid TEXT, f INTEGER, PRIMARY KEY(day, vid));" +
      "CREATE TABLE IF NOT EXISTS daily(day TEXT PRIMARY KEY, uniq INTEGER, newu INTEGER, world INTEGER, wallet INTEGER);");
  }
  async hit(vid, e) {
    const day = new Date().toISOString().slice(0, 10), bit = { load: 1, world: 2, wallet: 4 }[e];
    const row = this.sql.exec("SELECT f FROM seen WHERE day=? AND vid=?", day, vid).toArray()[0];
    if (row && (row.f & bit)) return;
    this.ctx.storage.transactionSync(() => {
      let uniq = 0, newu = 0, world = 0, wallet = 0;
      if (!row) {
        uniq = 1; this.sql.exec("INSERT INTO seen(day,vid,f) VALUES(?,?,?)", day, vid, bit);
        const known = this.sql.exec("SELECT 1 FROM ids WHERE vid=?", vid).toArray().length;
        if (!known) { newu = 1; this.sql.exec("INSERT INTO ids(vid,first,world,wallet) VALUES(?,?,0,0)", vid, day); }
        if (this.lastPrune !== day) { this.lastPrune = day; this.sql.exec("DELETE FROM seen WHERE day < ?", new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10)); }
      } else this.sql.exec("UPDATE seen SET f=f|? WHERE day=? AND vid=?", bit, day, vid);
      if (e === "world") { world = 1; this.sql.exec("UPDATE ids SET world=world+1 WHERE vid=?", vid); }
      if (e === "wallet") { wallet = 1; this.sql.exec("UPDATE ids SET wallet=wallet+1 WHERE vid=?", vid); }
      this.sql.exec("INSERT INTO daily(day,uniq,newu,world,wallet) VALUES(?,?,?,?,?) ON CONFLICT(day) DO UPDATE SET uniq=uniq+excluded.uniq, newu=newu+excluded.newu, world=world+excluded.world, wallet=wallet+excluded.wallet", day, uniq, newu, world, wallet);
    });
  }
  async resetAll() { this.sql.exec("DELETE FROM ids; DELETE FROM seen; DELETE FROM daily;"); return { reset: 1 }; }
  async report(days) {
    days = Math.max(1, Math.min(365, days | 0));
    const t = this.sql.exec("SELECT COUNT(*) AS n FROM ids").one().n, a = this.sql.exec("SELECT COALESCE(SUM(world),0) AS w, COALESCE(SUM(wallet),0) AS k FROM daily").one();
    return { total: t, worldAll: a.w, walletAll: a.k, days: this.sql.exec("SELECT * FROM daily ORDER BY day DESC LIMIT ?", days).toArray() };
  }
}
