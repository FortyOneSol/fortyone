// Simultaneous snapshots (start / late / end) + transfer-history review. Mock Helius (read-only RPC methods only).
// Run against: wrangler dev --port 8790 --var DEV_MODE:1 --var RPC_URL:http://127.0.0.1:8897 --var FLUSH_MS:1000 --var CONTEST_MS:20000 --var RECHECK_MS:99999999 --persist-to /tmp/f41-sn
import WebSocket from "ws"; import fs from "fs"; import http from "http"; import crypto from "crypto";
const BASE = process.argv[2] || "http://127.0.0.1:8790", ORIGIN = "http://localhost:8851", MINT = "ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump";
const ADMIN = fs.readFileSync(new URL("../../secrets/admin-token.txt", import.meta.url), "utf8").trim();
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + m); };
const post = async (p, b) => (await fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json", Origin: ORIGIN }, body: JSON.stringify(b) })).json();
// base58 + ATA (node side, to build mock data)
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const dec = s => { let n = 0n; for (const c of s) n = n * 58n + BigInt(B58.indexOf(c)); let h = n.toString(16); if (h.length % 2) h = "0" + h; const b = Buffer.from(h, "hex"); let z = 0; for (const c of s) { if (c === "1") z++; else break; } return Buffer.concat([Buffer.alloc(z), b]); };
const b58 = b => { let n = BigInt("0x" + (b.toString("hex") || "0")), s = ""; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x) break; s = "1" + s; } return s; };
const PP = 2n ** 255n - 19n, mod = a => (a % PP + PP) % PP, pw = (a, e) => { a = mod(a); let r = 1n; while (e) { if (e & 1n) r = r * a % PP; a = a * a % PP; e >>= 1n; } return r; };
const D = mod(-121665n * pw(121666n, PP - 2n));
const onCurve = b => { let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? b[i] & 127 : b[i]); if (y >= PP) return false; const y2 = y * y % PP, x2 = mod(y2 - 1n) * pw(mod(D * y2 + 1n), PP - 2n) % PP; return x2 === 0n || pw(x2, (PP - 1n) / 2n) === 1n; };
const ata = owner => { for (let bump = 255; bump >= 0; bump--) { const h = crypto.createHash("sha256").update(Buffer.concat([dec(owner), dec("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"), dec(MINT), Buffer.from([bump]), dec("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"), Buffer.from("ProgramDerivedAddress")])).digest(); if (!onCurve(h)) return b58(h); } };
const wallet = () => { const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519"); return { addr: b58(Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url")), sign: m => crypto.sign(null, Buffer.from(m), privateKey).toString("base64") }; };
// ---- mock chain
const BAL = {}, OWNER_OF_ATA = {}, SIGS = {}, TXS = {}, CALLS = []; let SLOT = 300000000;
const tokenAcct = (owner, raw) => { const b = Buffer.alloc(170); dec(MINT).copy(b, 0); dec(owner).copy(b, 32); b.writeBigUInt64LE(BigInt(raw), 64); return b.toString("base64"); };
http.createServer((req, res) => { let s = ""; req.on("data", d => s += d); req.on("end", () => {
  const j = JSON.parse(s); CALLS.push(j.method); let result;
  if (j.method === "getTokenAccountsByOwner") { const [o, f] = j.params; const amt = BAL[o] || 0;
    result = { value: amt ? [{ pubkey: "x", account: { data: { parsed: { info: { mint: f.mint, owner: o, tokenAmount: { amount: String(amt), decimals: 6 } } } } } }] : [] }; }
  else if (j.method === "getMultipleAccounts") { SLOT++; result = { context: { slot: SLOT }, value: j.params[0].map(a => { const o = OWNER_OF_ATA[a]; const amt = o ? BAL[o] || 0 : 0; return amt ? { owner: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb", data: [tokenAcct(o, amt), "base64"] } : null; }) }; }
  else if (j.method === "getSignaturesForAddress") result = SIGS[j.params[0]] || [];
  else if (j.method === "getTransaction") result = TXS[j.params[0]] || null;
  res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ jsonrpc: "2.0", id: j.id, result })); }); }).listen(8897);
const W = []; for (let i = 0; i < 7; i++) { const w = wallet(); W.push(w); OWNER_OF_ATA[ata(w.addr)] = w.addr; BAL[w.addr] = 10e6; }
const [A, Bp, Cp, Dp, Ep, LATE, MID] = W;
const connect = async (acct, w, name) => { const n = await post("/wallet/nonce", { pid: acct.pid, key: acct.key, wallet: w.addr }); return post("/wallet/verify", { pid: acct.pid, key: acct.key, wallet: w.addr, sig: w.sign(n.msg), local: { name } }); };
class C { constructor() { this.q = 0; this.w = new Map(); }
  async join(a) { await new Promise(res => { const ws = this.ws = new WebSocket(BASE.replace("http", "ws") + "/ws?s=" + a.n + "&t=" + encodeURIComponent(a.t), { headers: { Origin: ORIGIN } });
    ws.on("message", d => { const m = JSON.parse(d); if (m.t === "hi") res(); if (m.t === "r" && this.w.has(m.q)) { this.w.get(m.q)(m); this.w.delete(m.q); } }); ws.on("error", res); });
    this.ws.send(JSON.stringify({ t: "p", name: "x", ch: "male-suit", tn: "none" })); }
  g(g, a, x = {}) { const q = ++this.q; this.ws.send(JSON.stringify({ t: "g", q, g, a, ...x })); return new Promise(r => { this.w.set(q, r); setTimeout(() => r({ timeout: 1 }), 4000); }); }
  nudge() { this.ws.send(JSON.stringify(["m", Math.random() * 0.1, 4, 0, 0])); } }
const admin = async (scan) => (await fetch(BASE + "/admin.json?token=" + ADMIN + (scan ? "&scan=1" : ""))).json();

// 1. five holders join -> start snapshot in one getMultipleAccounts call
const PL = [];
for (const [i, w] of [A, Bp, Cp, Dp, Ep].entries()) { const a = await post("/assign", {}); const v = await connect(a, w, "snap" + i); PL.push({ a: { pid: v.pid, key: v.key || a.key }, w }); }
let c = await (await fetch(BASE + "/contest")).json();
ok(c.state === "running" && c.joined === 5, "5 holders joined -> contest running");
const multi = CALLS.filter(m => m === "getMultipleAccounts").length;
ok(multi === 1, "start snapshot: all holder wallets read in ONE getMultipleAccounts call (" + multi + ")");
let ad = await admin();
ok(ad.snapstart && ad.snapstart.ok && ad.snapstart.n === 5 && ad.snapstart.slot, "start snapshot covered all 5 holders in one call at slot " + (ad.snapstart && ad.snapstart.slot));

// 2. late joiner after the start gets its own snapshot
{ const a = await post("/assign", {}); await connect(a, LATE, "latejoin"); PL.push({ a: { pid: (await post("/assign", { pid: a.pid, key: a.key })).pid }, w: LATE }); }
const multi2 = CALLS.filter(m => m === "getMultipleAccounts").length;
ok(multi2 === 2, "holder verified after the start gets its own snapshot at verify time (getMultipleAccounts calls: " + multi2 + ")");

// 3. play: A passes tokens to MID-style? Use MID wallet registered: B sends to C? We'll set transfer history later.
const CL = [];
for (const p of PL) { const cl = new C(); await cl.join(await post("/assign", p.a)); CL.push(cl); }
for (let k = 0; k < 3; k++) { for (const cl of CL) { await cl.g("flip", "call", { c: "4" }); } await sleep(1100); }
// MID: a player who sold everything between snapshots (periodic recheck disabled in this test) -> caught only by end snapshot
BAL[Dp.addr] = 0;
CL.forEach(cl => cl.nudge()); await sleep(1300); CL.forEach(cl => cl.nudge()); await sleep(1500);

// 4. transfer history mock: A sent 5 $41 to B during the contest; C received from an unregistered wallet; E sent to B before the window
const now = Math.floor(Date.now() / 1000), OUT = wallet().addr;
const tb = (owner, amt) => ({ mint: MINT, owner, uiTokenAmount: { amount: String(amt), decimals: 6 } });
const tx = (pre, post_) => ({ meta: { preTokenBalances: pre, postTokenBalances: post_ } });
SIGS[ata(A.addr)] = [{ signature: "sigAtoB", blockTime: now - 2 }]; TXS.sigAtoB = tx([tb(A.addr, 10e6), tb(Bp.addr, 10e6)], [tb(A.addr, 5e6), tb(Bp.addr, 15e6)]);
SIGS[ata(Cp.addr)] = [{ signature: "sigOutC", blockTime: now - 2 }]; TXS.sigOutC = tx([tb(OUT, 3e6), tb(Cp.addr, 10e6)], [tb(OUT, 0), tb(Cp.addr, 13e6)]);
SIGS[ata(Ep.addr)] = [{ signature: "sigOld", blockTime: now - 3 * 86400 }]; TXS.sigOld = tx([tb(Ep.addr, 10e6), tb(Bp.addr, 0)], [tb(Ep.addr, 5e6), tb(Bp.addr, 5e6)]);

// 5. contest end (20s) -> alarm: end snapshot of all wallets with points + transfer review
await sleep(21000); await post("/dev/runalarm", {});
c = await (await fetch(BASE + "/contest")).json();
ok(c.state === "ended", "contest ended (state=" + c.state + ")");
ad = await admin();
const by = n => ad.top.find(t => t.name === n);
ok(ad.snapstart && ad.snapstart.ok, "start snapshot recorded as ok");
const dd = by("snap3");
ok(dd && dd.endSnap === "0" && dd.contest_ok === 0, "wallet that sold before the end: end snapshot 0 -> not contest eligible (snap3 endSnap=" + (dd && dd.endSnap) + ")");
ok(by("snap0") && by("snap0").endSnap === "10" && by("snap0").contest_ok === 1, "wallet holding at start and end stays eligible");
ok(!c.top.some(t => t.name === "snap3"), "public board drops the wallet that failed the end snapshot: " + JSON.stringify(c.top));
const es = new Set(ad.top.filter(t => t.eslot).map(t => t.eslot));
ok(es.size === 1, "end snapshot: all wallets with points read at one slot " + [...es][0]);
const ta = by("snap0");
ok(ta && ta.transfers && ta.transfers.flags.length === 1 && ta.transfers.flags[0].dir === "sent to" && ta.transfers.flags[0].other === Bp.addr && ta.transfers.flags[0].amount === "5", "transfer review flags: snap0 sent 5 $41 to registered player snap1");
const tc = by("snap2");
ok(tc && tc.transfers && tc.transfers.flags.length === 0, "transfer from an UNregistered wallet is not flagged");
const te = by("snap4");
ok(te && te.transfers && te.transfers.flags.length === 0, "transfer older than 1 day before the start is outside the review window");
const html = await (await fetch(BASE + "/admin?token=" + ADMIN)).text();
ok(html.includes("sent to") && html.includes("end snapshot") && html.includes("start snapshot"), "admin HTML shows snapshots and transfer flags");
ok(CALLS.filter(m => !["getTokenAccountsByOwner", "getMultipleAccounts", "getSignaturesForAddress", "getTransaction"].includes(m)).length === 0, "only read-only RPC methods used: " + [...new Set(CALLS)].join());
console.log("   rpc calls by method:", JSON.stringify(CALLS.reduce((o, m) => (o[m] = (o[m] || 0) + 1, o), {})));
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
