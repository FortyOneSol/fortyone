// Contest clock, holders-only scoring, visitor stats, and daily free-budget fail-closed.
// Run against: wrangler dev --port 8788 --var DEV_MODE:1 --var CONTEST_MS:12000 --var DAILY_MSGS:300 --var FLUSH_MS:1000 --persist-to /tmp/f41-ct
import WebSocket from "ws"; import fs from "fs";
const BASE = process.argv[2] || "http://127.0.0.1:8788", ORIGIN = "http://localhost:8851";
const TOKEN = fs.readFileSync(new URL("../../secrets/stats-token.txt", import.meta.url), "utf8").trim();
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + m); };
const post = (p, b) => fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json", Origin: ORIGIN }, body: JSON.stringify(b) });
class C { constructor(n) { this.n = n; this.m = []; this.q = 0; this.w = new Map(); }
  async join() { this.a = await (await post("/assign", {})).json(); if (this.a.solo) return this.a;
    await new Promise(res => { const ws = this.ws = new WebSocket(BASE.replace("http", "ws") + "/ws?s=" + this.a.n + "&t=" + encodeURIComponent(this.a.t), { headers: { Origin: ORIGIN } });
      ws.on("message", d => { const m = JSON.parse(d); this.m.push(m); if (m.t === "hi") res(); if (m.t === "r" && this.w.has(m.q)) { this.w.get(m.q)(m); this.w.delete(m.q); } }); ws.on("error", res); });
    this.ws.send(JSON.stringify({ t: "p", name: this.n, ch: "male-suit", tn: "none" })); return this.a; }
  g(g, a, x = {}) { const q = ++this.q; this.ws.send(JSON.stringify({ t: "g", q, g, a, ...x })); return new Promise(r => { this.w.set(q, r); setTimeout(() => r({ timeout: 1 }), 4000); }); }
  contest() { return [...this.m].reverse().find(m => m.t === "contest")?.c || this.m.find(m => m.t === "hi")?.contest; } }

const P = [new C("holder_a"), new C("holder_b"), new C("holder_c"), new C("not_holder")];
for (const p of P) { await p.join(); await sleep(150); }
let c0 = await (await fetch(BASE + "/contest")).json();
ok(c0.state === "waiting" && c0.need === 5 && c0.joined === 0 && c0.prizes.map(p => p.usd).join() === "10,6,4", "contest waits for 5 eligible players (0/5 joined); prizes $10/$6/$4 in " + c0.currency);
// two early holders join, get verified, then LEAVE: they still count (cumulative, not online-at-once)
const E = [new C("early_1"), new C("early_2")];
for (const [i, e] of E.entries()) { await e.join(); await post("/dev/eligible", { pid: e.a.pid, wallet: "WalletE" + i }); e.ws.close(); await sleep(300); }
await post("/dev/eligible", { pid: P[0].a.pid, wallet: "WalletA" });
const dup = await (await post("/dev/eligible", { pid: P[2].a.pid, wallet: "WalletA" })).json();
ok(dup.err && /already linked/.test(dup.err), "one wallet can't be linked to two players");
await post("/dev/eligible", { pid: P[0].a.pid, wallet: "WalletA" });   // same wallet again: still counted once
c0 = await (await fetch(BASE + "/contest")).json();
ok(c0.state === "waiting" && c0.joined === 3, "early holders went offline but still count; re-verifying a wallet doesn't double count (" + c0.joined + "/5 joined)");
await post("/dev/eligible", { pid: P[1].a.pid, wallet: "WalletB" });
c0 = await (await fetch(BASE + "/contest")).json();
ok(c0.state === "waiting" && c0.joined === 4, "4/5 joined -> still waiting");
// non-holder plays BEFORE start: must never count
await P[3].g("slot", "spin");
await post("/dev/eligible", { pid: P[2].a.pid, wallet: "WalletC" });
c0 = await (await fetch(BASE + "/contest")).json();
ok(c0.state === "running" && c0.joined === 5 && c0.end - c0.start === 12000, "5th distinct eligible wallet joined -> clock starts automatically (5 days in prod, 12s in this test)");
// everyone plays
for (const p of P) { await p.g("slot", "spin"); await sleep(50); }
await sleep(2100); for (const p of P) { await p.g("flip", "call", { c: "4" }); }
await sleep(1200);
for (const p of P) { p.ws.send(JSON.stringify(["m", 0, 4, 0, 0])); } // nudge housekeeping
await sleep(16000); for (const p of P) { p.ws.send(JSON.stringify(["m", 0.2, 4, 0, 0])); } await sleep(800);
const c1 = await (await fetch(BASE + "/contest")).json();
const names = c1.top.map(t => t.name);
ok(!names.includes("not_holder"), "non-holder's points never enter the contest board: " + JSON.stringify(c1.top));
ok(c1.state === "ended", "after the contest window the board freezes (state=" + c1.state + ")");
const pushed = P[0].contest();
ok(pushed && pushed.state, "contest state is pushed to players over the socket (last: " + (pushed && pushed.state) + ")");
// visitor stats
const vid = "testvisitor" + Math.random().toString(36).slice(2, 10);
for (const e of ["load", "load", "world", "world", "wallet"]) await post("/v", { vid, e });
await post("/v", { vid: "BAD ID!", e: "load" });
const st = await (await fetch(BASE + "/stats.json?token=" + TOKEN)).json();
const today = st.days[0];
ok(st.total >= 1 && today.uniq >= 1 && today.world >= 1 && today.wallet >= 1, "stats: uniques/new/world/wallet counted (today " + JSON.stringify(today) + ")");
const vid2 = "second" + Math.random().toString(36).slice(2, 14); await post("/v", { vid: vid2, e: "load" }); await post("/v", { vid: vid2, e: "load" });
const st2 = await (await fetch(BASE + "/stats.json?token=" + TOKEN)).json();
ok(st2.days[0].uniq === today.uniq + 1 && st2.days[0].world === today.world, "repeat pings same day are deduped (uniq +1 only)");
ok((await fetch(BASE + "/stats.json?token=wrong")).status === 404 && (await fetch(BASE + "/stats")).status === 404, "stats page hidden without the secret token");
ok((await fetch(BASE + "/stats?token=" + TOKEN)).headers.get("content-type").includes("text/html"), "private stats HTML page works with the token");
// daily budget -> fail closed
for (let i = 0; i < 450; i++) P[0].ws.send(JSON.stringify(["m", 0, 4, 0, 0]));
await sleep(16000); P[1].ws.send(JSON.stringify(["m", 0, 4.1, 0, 0])); await sleep(1500);
ok(P[1].m.some(m => m.t === "solo" && m.why === "daily-limit"), "daily message budget used up -> server tells clients to go solo");
console.log("   P0 tail:", JSON.stringify(P[0].m.slice(-3)).slice(0,300), "closed:", P[0].ws.readyState, " P1 tail:", JSON.stringify(P[1].m.slice(-3)).slice(0,300));
const late = await (await post("/assign", {})).json();
ok(late.solo && late.why === "daily-limit", "new joins get solo until the next UTC day (no request can bill: free plan)");
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
