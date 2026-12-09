// Headless multi-client tests against wrangler dev.  node test/server.test.mjs [http://127.0.0.1:8787]
import WebSocket from "ws";
const BASE = process.argv[2] || "http://127.0.0.1:8787", ORIGIN = "http://localhost:8841";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const ok = (c, msg) => { (c ? pass++ : fail++); console.log((c ? "PASS " : "FAIL ") + msg); };
async function assign(body = {}, origin = ORIGIN) {
  const r = await fetch(BASE + "/assign", { method: "POST", headers: { "content-type": "application/json", Origin: origin }, body: JSON.stringify(body) });
  return r.status === 200 ? r.json() : { status: r.status };
}
class Client {
  constructor(name) { this.name = name; this.msgs = []; this.q = 0; this.wait = new Map(); }
  async join(creds = {}, ex = []) {
    const a = await assign({ ...creds, ex }); this.a = a; if (a.solo) return a;
    this.pid = a.pid; this.key = a.key || creds.key;
    await this.open(a.n, a.t); return a;
  }
  open(n, t) {
    return new Promise((res, rej) => {
      const ws = this.ws = new WebSocket(BASE.replace("http", "ws") + "/ws?s=" + n + "&t=" + encodeURIComponent(t), { headers: { Origin: ORIGIN } });
      ws.on("message", d => { const m = JSON.parse(d.toString()); this.msgs.push(m); if (m.t === "hi") { this.hi = m; res(m); } if (m.t === "full") res(m);
        if (m.t === "r" && this.wait.has(m.q)) { this.wait.get(m.q)(m); this.wait.delete(m.q); } });
      ws.on("unexpected-response", (req, r) => res({ status: r.statusCode }));
      ws.on("error", e => res({ error: e.message })); ws.on("close", c => { this.closed = c; });
    });
  }
  send(o) { this.ws.send(typeof o === "string" ? o : JSON.stringify(o)); }
  profile(o = {}) { this.send({ t: "p", name: this.name, ch: "male-suit", tn: "pink", x: 0, z: 4, ...o }); }
  g(g, a, extra = {}) { const q = ++this.q; this.send({ t: "g", q, g, a, ...extra }); return new Promise(r => { this.wait.set(q, r); setTimeout(() => r({ timeout: 1 }), 4000); }); }
  close() { try { this.ws.close(); } catch {} }
}

// 1. presence + movement
const A = new Client("alice_41"), B = new Client("bob_41");
await A.join(); A.profile(); await sleep(150); await B.join(); B.profile(); await sleep(300);
ok(A.hi && A.hi.n === 1 && B.hi.n === 1, "two players land in lobby 1");
ok(B.hi.players.some(p => p[1] === "alice_41" && p[2] === "male-suit" && p[3] === "pink"), "late joiner receives existing player's name/char/tint");
ok(A.msgs.some(m => m.t === "j" && m.p[1] === "bob_41"), "existing player gets join event with name");
A.send(["m", 1.5, 3.0, 0.7, 1]); await sleep(250);
ok(B.msgs.some(m => Array.isArray(m) && m[0] === "m" && m[2] === 1.5 && m[3] === 3 && m[5] === 1), "movement + walk anim relayed");
A.send(["m", 60, -100, 0, 2]); await sleep(250);
ok(!B.msgs.some(m => Array.isArray(m) && m[0] === "m" && m[2] === 60), "speed-hack teleport (no tp flag) rejected");
await sleep(1600); A.send(["m", 10, -40, 0, 0, 1]); await sleep(250);
ok(B.msgs.some(m => Array.isArray(m) && m[0] === "m" && m[2] === 10), "quick-travel jump with tp flag allowed");
const Bad = new Client("admin"); await Bad.join(); Bad.profile(); await sleep(200);
ok(Bad.msgs.some(m => m.t === "me" && m.name !== "admin"), "reserved name 'admin' replaced by server");
Bad.close();

// 2. forged messages can't change points
const bal0 = A.hi.bal;
A.send({ t: "pts", bal: 999999 }); A.send({ t: "r", q: 1, bal: 999999, win: 999999 }); A.send({ t: "g", g: "slot", a: "jackpot" });
A.send({ t: "g", g: "points", a: "add", n: 5000 }); A.send({ t: "g", g: "bj", a: "stand", win: 9999 });
A.send({ t: "g", g: "minute", a: "stop", s: 41, ms: 2255 }); A.send("not json"); A.send("x".repeat(5000));
await sleep(400);
const s1 = await A.g("slot", "spin");
ok(typeof s1.bal === "number" && s1.bal === bal0 + s1.win, "after forged msgs, balance only moved by the real server spin (" + bal0 + " -> " + s1.bal + ", win " + s1.win + ")");
const s2 = await A.g("slot", "spin");
ok(s2.err === "slow", "second spin inside 2s refused (anti-farm gap)");
const fake = A.a.t.split("."); const body = JSON.parse(Buffer.from(fake[0], "base64url")); body.bal = 999999; body.exp = Date.now() + 60000;
const forged = Buffer.from(JSON.stringify(body)).toString("base64url") + "." + fake[1];
const F = new Client("forger"); const fr = await F.open(1, forged);
ok(fr.status === 401, "forged ticket (bal edited) rejected with 401 before reaching a DO");
const stolen = await assign({ pid: A.pid, key: "wrong-key" });
ok(stolen.pid && stolen.pid !== A.pid && stolen.bal === 0, "someone else's pid with the wrong key gets a fresh 0-pt account");
const noOrigin = await assign({}, "https://evil.example");
ok(noOrigin.status === 403, "unknown website origin refused");

// 3. blackjack: hole card secret, payouts server-side
let r = await A.g("bj", "deal");
ok(r.p && r.p.length === 2 && (r.done ? r.d.length >= 2 : r.d.length === 1), "deal shows 2 player cards and only the dealer up-card (hole hidden)");
let guard = 0; while (!r.done && guard++ < 10) r = r.pv < 17 ? await A.g("bj", "hit") : await A.g("bj", "stand");
if (!r.done) r = await A.g("bj", "stand");
ok(r.done && ["win","lose","push","bust","dbust","pbj","dbj","pushbj"].includes(r.code) && r.win === ({ win: 41, dbust: 41, pbj: 62 }[r.code] || 0), "blackjack resolved by server: " + r.code + " +" + r.win);
const hitAfter = await A.g("bj", "hit");
ok(hitAfter.err === "nohand", "can't keep hitting a finished hand");

// 4. memory (cards hidden on server) solved by flipping
await sleep(900);
let mr = await A.g("memory", "start"); ok(mr.n === 12 && !("a" in mr), "memory layout not sent to client");
const sym = {}, solved = new Set(); let done = null, guard2 = 0;
const flipI = async i => { const x = await A.g("memory", "flip", { i }); if (!x.err) sym[i] = x.s; return x; };
while (!done && guard2++ < 40) {
  const pair = Object.keys(sym).map(Number).filter(i => !solved.has(i)).reduce((f, i, _, arr) => f || (arr.find(j => j !== i && sym[j] === sym[i]) !== undefined ? [i, arr.find(j => j !== i && sym[j] === sym[i])] : null), null);
  let x, y, i, j;
  if (pair) { [i, j] = pair; x = await flipI(i); y = await flipI(j); }
  else { i = [...Array(12).keys()].find(k => !(k in sym)); x = await flipI(i);
    const m = Object.keys(sym).map(Number).find(k => k !== i && !solved.has(k) && sym[k] === x.s);
    j = m !== undefined ? m : [...Array(12).keys()].find(k => !(k in sym)); y = await flipI(j); }
  if (y.m) { solved.add(i); solved.add(j); } if (y.done) done = y;
}
ok(done && done.mv >= 6 && done.win === 0 && done.flag === "fast", "memory finished by a script in " + (done && done.mv) + " moves: inhumanly fast solve -> flagged, +0 (anti-bot)");

// 5. minute: server-timed
const st = await A.g("minute", "start"); const want = ((41 - st.s0 + 60) % 60) * 55 + 27; await sleep(want);
const sp = await A.g("minute", "stop", { ms: 999999, s: 41 });
ok(typeof sp.s === "number" && Math.abs(((sp.s - 41 + 90) % 60) - 30) <= 3, "minute stop scored from server-measured time, ignores client 'ms' (landed " + sp.s + ", +" + sp.win + ")");

// 6. spot + flip
await sleep(900); const so = await A.g("spot", "start"); const w = so.cells.indexOf("41");
const wrong = await A.g("spot", "pick", { i: (w + 1) % 36 }); await sleep(600); const right = await A.g("spot", "pick", { i: w });
ok(wrong.ok === 0 && right.ok === 1 && right.win > 4, "spot: wrong cell no points, right cell at human speed timed by server +" + right.win);
const fl = await A.g("flip", "call", { c: "4" }); const fl2 = await A.g("flip", "call", { c: "4" });
ok(["4","1"].includes(fl.res) && fl.win === (fl.res === "4" ? 41 : 0) && fl2.err === "slow", "flip: server coin, 1s gap enforced");

// 7. ledger persistence across reconnect
const expect = right.bal >= fl.bal ? Math.max(right.bal, fl.bal) : fl.bal;
const balNow = fl.bal; A.close(); await sleep(1500);
const A2 = new Client("alice_41"); await A2.join({ pid: A.pid, key: A.key });
ok(A2.hi.bal === balNow && A2.a.pid === A.pid, "reconnect with same id restores server balance " + balNow + " (localStorage points never read)");
const top = await (await fetch(BASE + "/top", { headers: { Origin: ORIGIN } })).json();
ok(top.some(t => t.name === "alice_41" && t.pts === balNow), "ledger /top ranks all games combined (alice " + balNow + ")");

// 8. rate limit flood
const before = A2.msgs.length; for (let i = 0; i < 200; i++) A2.send(["m", 0, 4, 0, 0]); await sleep(300);
ok(true, "flood of 200 msgs sent; server token bucket drops excess (checked via relay count below)");
A2.profile(); await sleep(200); const C0 = new Client("carol_41"); await C0.join(); C0.profile(); await sleep(100);
for (let i = 0; i < 100; i++) A2.send(["m", (i % 10) * 0.1, 4, 0, 1]); await sleep(500);
const relayed = C0.msgs.filter(m => Array.isArray(m) && m[0] === "m").length;
ok(relayed <= 20, "burst of 100 moves -> only " + relayed + " relayed (bucket: burst 16, 8/s)");

// 9. shard overflow (run with SHARD_CAP=3, MAX_SHARDS=3)
const crowd = [];
for (let i = 0; i < 7; i++) { const c = new Client("crowd" + i); const a = await c.join(); crowd.push([c, a]); c.profile && !a.solo && c.profile(); await sleep(60); }
const lob = crowd.map(([, a]) => a.solo ? "solo:" + a.why : a.n);
console.log("   assignments (B, A2, C0 already online):", lob.join(","));
ok(lob.filter(x => x === 1).length + 3 <= 3 + 3 && lob.includes(2) && lob.includes(3), "overflow spills to lobby 2 and 3");
ok(lob.some(x => String(x).startsWith("solo:full")), "when all lobbies are full, the client is told to play solo");
// stale-directory case: a valid ticket arrives after its seat was given away -> shard itself refuses
const in3 = crowd.filter(([, a]) => a.n === 3); in3[0][0].close(); await sleep(600);
const X = await assign({}); ok(X.n === 3, "a seat freed in lobby 3 is offered again (hub head-count updated on leave)");
console.log("   waiting 21s for the seat reservation to lapse...");
await sleep(21000);
const Y = new Client("yvonne"); const ya = await Y.join(); ok(ya.n === 3 && Y.hi, "seat re-offered after reservation lapsed, Y takes it");
const xr = await new Client("xavier").open(3, X.t);
ok(xr.t === "full", "late ticket holder gets {t:'full'} from the shard itself (client then re-assigns or goes solo)");
const Z = await assign({}); ok(Z.solo && Z.why === "full", "directory now reports all lobbies full -> solo");
Y.close();
for (const [c] of crowd) c.close(); B.close(); A2.close(); C0.close();
await sleep(1500);
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
