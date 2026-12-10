// Wallet connect (read-only signMessage + mocked Helius balance), names, multi-device restore, 5-wallet contest start, anti-bot + admin view.
// Run against: wrangler dev --port 8789 --var DEV_MODE:1 --var RPC_URL:http://127.0.0.1:8899 --var RECHECK_MS:1500 --var FLUSH_MS:1000 --var CONTEST_MS:600000 --var CAPS:'{"flip":41,"spot":1200}' --persist-to /tmp/f41-wt
import WebSocket from "ws"; import fs from "fs"; import http from "http"; import crypto from "crypto";
const BASE = process.argv[2] || "http://127.0.0.1:8789", ORIGIN = "http://localhost:8851";
const ADMIN = fs.readFileSync(new URL("../../secrets/admin-token.txt", import.meta.url), "utf8").trim();
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + m); };
const post = async (p, b) => (await fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json", Origin: ORIGIN }, body: JSON.stringify(b) })).json();
const MINT = "ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump";
// ---- mock Helius RPC
const BAL = {}, BROKEN = new Set(), OWNER_OF_ATA = {}; let rpcCalls = [];
// ATA derivation (node side)
const B58A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const decA = s => { let n = 0n; for (const c of s) n = n * 58n + BigInt(B58A.indexOf(c)); let h = n.toString(16); if (h.length % 2) h = "0" + h; const b = Buffer.from(h, "hex"); let z = 0; for (const c of s) { if (c === "1") z++; else break; } return Buffer.concat([Buffer.alloc(z), b]); };
const PP = 2n ** 255n - 19n, modA = a => (a % PP + PP) % PP, pwA = (a, e) => { a = modA(a); let r = 1n; while (e) { if (e & 1n) r = r * a % PP; a = a * a % PP; e >>= 1n; } return r; };
const DA = modA(-121665n * pwA(121666n, PP - 2n));
const onCurveA = b => { let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? b[i] & 127 : b[i]); if (y >= PP) return false; const y2 = y * y % PP, x2 = modA(y2 - 1n) * pwA(modA(DA * y2 + 1n), PP - 2n) % PP; return x2 === 0n || pwA(x2, (PP - 1n) / 2n) === 1n; };
const ataOfA = owner => { for (let bump = 255; bump >= 0; bump--) { const h = crypto.createHash("sha256").update(Buffer.concat([decA(owner), decA("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"), decA(MINT), Buffer.from([bump]), decA("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"), Buffer.from("ProgramDerivedAddress")])).digest(); if (!onCurveA(h)) return b58(h); } };
const tokenAcct = (owner, raw) => { const b = Buffer.alloc(170); decA(MINT).copy(b, 0); decA(owner).copy(b, 32); b.writeBigUInt64LE(BigInt(raw), 64); return b.toString("base64"); };
http.createServer((req, res) => { let s = ""; req.on("data", d => s += d); req.on("end", () => {
  const j = JSON.parse(s); rpcCalls.push(j.method);
  if (j.method === "getMultipleAccounts") {   // snapshot: balances keyed by the wallet's $41 token account (ATA)
    const v = j.params[0].map(x => { const o = OWNER_OF_ATA[x]; const amt = o ? BAL[o] || 0 : 0; return amt ? { owner: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb", data: [tokenAcct(o, amt), "base64"] } : null; });
    res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ jsonrpc: "2.0", id: j.id, result: { context: { slot: 1 }, value: v } })); }
  const [owner, f] = j.params;
  if (BROKEN.has(owner)) { res.writeHead(500); return res.end("{}"); }
  const amt = BAL[owner] || 0, value = amt ? [{ pubkey: "acct", account: { data: { parsed: { info: { mint: f.mint, owner, tokenAmount: { amount: String(amt), decimals: 6 } } } } } }] : [];
  res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ jsonrpc: "2.0", id: j.id, result: { value } })); }); }).listen(8899);
// ---- wallets
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58 = buf => { let n = BigInt("0x" + Buffer.from(buf).toString("hex")), s = ""; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const b of buf) { if (b) break; s = "1" + s; } return s; };
const wallet = () => { const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519"); const raw = Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url");
  const w = { addr: b58(raw), sign: msg => crypto.sign(null, Buffer.from(msg), privateKey).toString("base64") }; OWNER_OF_ATA[ataOfA(w.addr)] = w.addr; return w; };
const connect = async (acct, w, local) => { const n = await post("/wallet/nonce", { pid: acct.pid, key: acct.key, wallet: w.addr }); if (!n.msg) return n;
  return post("/wallet/verify", { pid: acct.pid, key: acct.key, wallet: w.addr, sig: w.sign(n.msg), local }); };
const assign = b => post("/assign", b || {});
class C { constructor() { this.m = []; this.q = 0; this.w = new Map(); }
  async join(a) { this.a = a; await new Promise(res => { const ws = this.ws = new WebSocket(BASE.replace("http", "ws") + "/ws?s=" + a.n + "&t=" + encodeURIComponent(a.t), { headers: { Origin: ORIGIN } });
    ws.on("message", d => { const m = JSON.parse(d); this.m.push(m); if (m.t === "hi") res(); if (m.t === "r" && this.w.has(m.q)) { this.w.get(m.q)(m); this.w.delete(m.q); } }); ws.on("error", res); }); }
  send(o) { this.ws.send(JSON.stringify(o)); }
  g(g, a, x = {}) { const q = ++this.q; this.send({ t: "g", q, g, a, ...x }); return new Promise(r => { this.w.set(q, r); setTimeout(() => r({ timeout: 1 }), 4000); }); } }

// 1. sign-in message + signature checks
const A = await assign(); const WA = wallet(); BAL[WA.addr] = 41e6;
const n1 = await post("/wallet/nonce", { pid: A.pid, key: A.key, wallet: WA.addr });
ok(n1.msg && n1.msg.includes(WA.addr) && /read only/.test(n1.msg) && /not a transaction/.test(n1.msg), "server issues a one-time sign-in message (read only, not a transaction)");
ok((await post("/wallet/nonce", { pid: A.pid, key: "wrongkey", wallet: WA.addr })).err === "account", "nonce needs the player's own account key");
ok((await post("/wallet/nonce", { pid: A.pid, key: A.key, wallet: "not-a-wallet" })).err === "wallet", "invalid wallet address rejected");
const forged = await post("/wallet/verify", { pid: A.pid, key: A.key, wallet: WA.addr, sig: wallet().sign(n1.msg) });
ok(forged.err === "bad signature", "signature from a different key is rejected (ed25519 verified on the server)");
const n2 = await post("/wallet/nonce", { pid: A.pid, key: A.key, wallet: WA.addr }); const sig2 = WA.sign(n2.msg);
const v1 = await post("/wallet/verify", { pid: A.pid, key: A.key, wallet: WA.addr, sig: sig2, local: { name: "luckyace41", ch: "female-suit", tn: "pink" } });
ok(v1.eligible === true && v1.amount === "41" && v1.pid === A.pid, "holder verified: balance read from (mock) Helius = " + v1.amount + " $41 -> eligible");
ok(v1.prof && v1.prof.name === "luckyace41" && v1.prof.ch === "female-suit" && v1.prof.tn === "pink", "first connect migrates the local save (f41lobby.v1 name/character/tint)");
ok(rpcCalls.every(m => m === "getTokenAccountsByOwner"), "only read-only RPC calls are made: " + [...new Set(rpcCalls)].join());
ok(/expired/.test((await post("/wallet/verify", { pid: A.pid, key: A.key, wallet: WA.addr, sig: sig2 })).err || ""), "a used sign-in message can't be replayed");
const WB = wallet(); BAL[WB.addr] = 5e6;
ok(/one wallet per player/.test((await connect(A, WB)).err || ""), "one wallet per player: a second wallet is refused");

// 2. another device restores the same account + profile
const D2 = await assign(); const v2 = await connect(D2, WA, { name: "otherdevice", ch: "male-punk", tn: "none" });
ok(v2.restored && v2.pid === A.pid && v2.key && v2.prof.name === "luckyace41" && v2.prof.ch === "female-suit", "same wallet on another device -> restores account, name and character");
const A2 = await assign({ pid: A.pid, key: v2.key }), A1 = await assign({ pid: A.pid, key: A.key });
ok(A2.pid === A.pid && A2.prof.name === "luckyace41" && A2.wallet.addr === WA.addr && A1.pid === A.pid, "both devices' keys now open the wallet account");

// 3. names unique per wallet, non-holders, RPC failure
const H = await assign(); const v3 = await connect(H, WB, { name: "luckyace41", ch: "male-suit", tn: "none" });
ok(v3.eligible && v3.prof.name !== "luckyace41" && v3.renamed, "names are unique per wallet: duplicate became " + v3.prof.name);
const N = await assign(); const WN = wallet(); const v4 = await connect(N, WN, { name: "nobag" });
ok(v4.eligible === false && v4.amount === "0", "wallet without $41 links but is NOT eligible");
const X = await assign(); const WX = wallet(); BROKEN.add(WX.addr); const v5 = await connect(X, WX, { name: "rpcdown" });
ok(v5.eligible === false && v5.balanceErr, "RPC failure fails closed (not eligible, error shown): " + v5.balanceErr);
let c = await (await fetch(BASE + "/contest")).json();
ok(c.state === "waiting" && c.need === 5 && c.joined === 2, "contest waiting for 5 eligible players (" + c.joined + "/5 joined)");

// 4. periodic balance recheck
BAL[WB.addr] = 0; await sleep(1700); const H2 = await assign({ pid: H.pid, key: H.key });
ok(H2.wallet && H2.wallet.eligible === false, "balance re-checked periodically: sold all $41 -> no longer eligible");
BAL[WB.addr] = 5e6; await sleep(1700); const H3 = await assign({ pid: H.pid, key: H.key });
ok(H3.wallet.eligible === true, "bought back -> eligible again on the next recheck");

// 5. three more holders -> 5 distinct wallets joined (cumulative) -> clock starts
for (let i = 0; i < 3; i++) { const p = await assign(), w = wallet(); BAL[w.addr] = 1; await connect(p, w, { name: "holder" + i });
  c = await (await fetch(BASE + "/contest")).json(); if (i < 2) ok(c.state === "waiting", "still waiting (" + c.joined + "/5 joined)"); }
ok(c.state === "running" && c.joined === 5 && c.end - c.start === 600000, "5th distinct holder wallet joined -> contest clock starts (nobody had to be online)");

// 6. anti-bot + daily caps + play log + admin view (A plays over the socket)
const P = new C(); await P.join(await assign({ pid: A.pid, key: A.key }));
P.send({ t: "p", name: "ignored", ch: "female-suit", tn: "pink" }); await sleep(300);
ok(P.m.find(m => m.t === "me")?.name === "luckyace41", "wallet player's name comes from the server, not the client");
P.send({ t: "p", name: v3.prof.name, ch: "female-suit", tn: "pink" }); await sleep(500);
ok(P.m.some(m => m.t === "nameerr" && m.err === "name taken"), "can't rename to another wallet's name");
const s1 = await P.g("spot", "start"); const f1 = await P.g("spot", "pick", { i: s1.cells.indexOf("41") });
ok(f1.ok === 1 && f1.win === 0 && f1.flag === "fast", "inhumanly fast spot click (<400ms server time) scores 0 and is flagged");
await sleep(900); const s2 = await P.g("spot", "start"); await sleep(650); const f2 = await P.g("spot", "pick", { i: s2.cells.indexOf("41") });
ok(f2.win > 0 && !f2.flag, "human-speed click scores +" + f2.win);
let wins = 0, capped = null;
for (let i = 0; i < 24 && !capped; i++) { await sleep(1050); const r = await P.g("flip", "call", { c: "4" }); if (r.res === "4") { if (wins) capped = r; wins++; } }
ok(capped && capped.win === 0 && capped.capped, "per-game daily cap (test cap: flip 41/day): next win paid 0, capped");
P.send(["m", 0.1, 4, 0, 0]); await sleep(1200); P.send(["m", 0.2, 4, 0, 0]); await sleep(800);
ok((await fetch(BASE + "/admin.json")).status === 404 && (await fetch(BASE + "/admin.json?token=nope")).status === 404, "admin view hidden without the token");
const ad = await (await fetch(BASE + "/admin.json?token=" + ADMIN)).json(); const me = ad.top.find(t => t.name === "luckyace41");
ok(me && me.wallet === WA.addr && me.log.some(l => l[3] === "fast") && me.log.some(l => l[3] === "cap") && me.flags >= 2, "admin top-3 view shows wallet, balance and append-only play log with flags (" + (me && me.log.length) + " rounds, " + (me && me.flags) + " flagged)");
ok((await fetch(BASE + "/admin?token=" + ADMIN)).headers.get("content-type").includes("text/html"), "admin HTML review page works with the token");
const nb = new C(); await nb.join(await assign({ pid: N.pid, key: N.key })); await sleep(300); await nb.g("flip", "call", { c: "4" }); nb.send(["m", 0, 4, 0, 0]); await sleep(1200); nb.send(["m", 0.1, 4, 0, 0]); await sleep(600);
const board = await (await fetch(BASE + "/contest")).json();
ok(!board.top.some(t => t.name === "nobag"), "non-holder never shows on the contest board");
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
