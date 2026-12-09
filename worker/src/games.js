// FortyOne lobby: server-authoritative game logic. Pure functions over a small
// per-player state object (gs) that lives in the WebSocket attachment.
// Every outcome is decided here with crypto RNG. The client only renders.

export function rint(n) { // unbiased random int in [0, n)
  const a = new Uint32Array(1), lim = Math.floor(0x100000000 / n) * n;
  let x; do { crypto.getRandomValues(a); x = a[0]; } while (x >= lim);
  return x % n;
}
const SUITS = "\u2660\u2665\u2666\u2663", RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
export const cardStr = i => RANKS[i % 13] + SUITS[Math.floor(i / 13)];
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = rint(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
const newDeck = () => String.fromCharCode(...shuffle([...Array(52).keys()]).map(x => x + 48));
export const bjVal = h => { let t = 0, n = 0; for (const i of h) { const r = i % 13; t += r === 0 ? (n++, 11) : r >= 9 ? 10 : r + 1; } for (; t > 21 && n;) t -= 10, n--; return t; };

// Minimum time between rounds (ms). Matches client animation lengths, stops script-farming.
export const MIN_GAP = { bj: 1800, slot: 2000, minute: 300, flip: 1000, spot: 800, memory: 800 };
// Minimum human times (ms, measured on the server). Faster = zero points + a flag in the play log.
export const HUMAN = { spot: 400, minute: 300, memory: 4500, memFlipGap: 120, memFastFlips: 4, minuteExactOf10: 6 };
const SPOT_DEC = ["14","47","11","44","71","40","42","74","17","4l","1"];

// returns { r: payload for client, win: points earned, done: 1 if a round finished } or { err }
export function play(gs, g, a, m, now) {
  switch (g) {
    case "bj": return bj(gs, a, now);
    case "slot": return slot(gs, a, now);
    case "minute": return minute(gs, a, now);
    case "flip": return flip(gs, a, m, now);
    case "spot": return spot(gs, a, m, now);
    case "memory": return memory(gs, a, m, now);
  }
  return { err: "game" };
}

function bj(gs, a, now) {
  const s = gs.bj || (gs.bj = { d: "", p: [], h: [], live: 0, t: 0 });
  const draw = () => { if (s.d.length < 12) s.d = newDeck(); const c = s.d.charCodeAt(s.d.length - 1) - 48; s.d = s.d.slice(0, -1); return c; };
  const pub = () => ({ p: s.p.map(cardStr), pv: bjVal(s.p) });
  const fin = (code, win) => { s.live = 0; return { r: { ...pub(), d: s.h.map(cardStr), dv: bjVal(s.h), code, win, done: 1 }, win, done: 1 }; };
  const stand = () => { while (bjVal(s.h) < 17) s.h.push(draw()); const p = bjVal(s.p), d = bjVal(s.h);
    return fin(d > 21 ? "dbust" : p > d ? "win" : p === d ? "push" : "lose", d > 21 || p > d ? 41 : 0); };
  if (a === "deal") {
    if (s.live) return { err: "live" };
    if (now - s.t < MIN_GAP.bj) return { err: "slow" };
    s.t = now; s.p = [draw()]; s.h = [draw()]; s.p.push(draw()); s.h.push(draw());
    const pb = bjVal(s.p) === 21, db = bjVal(s.h) === 21;
    if (pb || db) return fin(pb && db ? "pushbj" : pb ? "pbj" : "dbj", pb && !db ? 62 : 0);
    s.live = 1; return { r: { ...pub(), d: [cardStr(s.h[0])] }, win: 0 };   // hole card stays secret
  }
  if (!s.live) return { err: "nohand" };
  if (a === "hit") { s.p.push(draw()); if (bjVal(s.p) > 21) return fin("bust", 0); return { r: pub(), win: 0 }; }
  if (a === "stand") return stand();
  return { err: "action" };
}

function slot(gs, a, now) {
  if (a !== "spin") return { err: "action" };
  if (now - (gs.slt || 0) < MIN_GAP.slot) return { err: "slow" };
  gs.slt = now;
  const pick = () => rint(100) < 22 ? 0 : 1 + rint(5);
  const out = [pick(), pick(), pick()], c = out.filter(x => x === 0).length;
  const win = c === 3 ? 410 : out[0] === out[1] && out[1] === out[2] ? 41 : c === 2 ? 10 : c === 1 ? 1 : 0;
  return { r: { out, win }, win, done: 1 };
}

// Clock ticks every 55 ms. Elapsed time is measured on the SERVER between receiving
// "start" and "stop", so network latency cancels out and the client can't lie about it.
function minute(gs, a, now) {
  if (a === "start") {
    const o = gs.mi; if (o && now - o.t0 < MIN_GAP.minute) return { err: "slow" };
    gs.mi = { s0: rint(60), t0: now, live: 1 }; return { r: { s0: gs.mi.s0 }, win: 0 };
  }
  if (a === "stop") {
    const o = gs.mi; if (!o || !o.live) return { err: "noround" };
    o.live = 0; const el = now - o.t0;
    if (el > 120000) return { r: { s: -1, d: 99, win: 0, expired: 1 }, win: 0, done: 1 };
    const s = (o.s0 + Math.floor(el / 55)) % 60, d = Math.min(Math.abs(s - 41), 60 - Math.abs(s - 41));
    let win = d === 0 ? 41 : d === 1 ? 10 : d === 2 ? 4 : 0, flag = 0;
    const h = (gs.mh || "").slice(-9) + (d === 0 ? "1" : "0"); gs.mh = h;                 // last 10 rounds, 1 = exact :41
    if (el < HUMAN.minute) flag = "fast";
    else if (d === 0 && h.length >= 10 && [...h].filter(c => c === "1").length >= HUMAN.minuteExactOf10) flag = "too-accurate";
    if (flag) win = 0;
    return { r: { s, d, win, flag }, win, done: 1, flag, el };
  }
  return { err: "action" };
}

function flip(gs, a, m, now) {
  if (a !== "call" || (m.c !== "4" && m.c !== "1")) return { err: "action" };
  if (now - (gs.flt || 0) < MIN_GAP.flip) return { err: "slow" };
  gs.flt = now; const res = rint(2) ? "4" : "1", win = res === m.c ? 41 : 0;
  return { r: { res, win }, win, done: 1 };
}

function spot(gs, a, m, now) {
  if (a === "start") {
    const o = gs.sp; if (o && now - o.t0 < MIN_GAP.spot) return { err: "slow" };
    const w = rint(36), cells = [];
    for (let i = 0; i < 36; i++) cells.push(i === w ? "41" : SPOT_DEC[rint(SPOT_DEC.length)]);
    gs.sp = { w, t0: now, live: 1, x: 0 }; return { r: { cells }, win: 0 };
  }
  if (a === "pick") {
    const o = gs.sp, i = m.i; if (!o || !o.live) return { err: "noround" };
    if (!Number.isInteger(i) || i < 0 || i > 35) return { err: "bad" };
    const el = now - o.t0;
    if (el > 8500) { o.live = 0; return { r: { timeout: 1, w: o.w, win: 0 }, win: 0, done: 1 }; }
    if (i !== o.w) { if (++o.x >= 35) o.live = 0; return { r: { ok: 0 }, win: 0 }; }
    o.live = 0; const f = Math.max(0, 1 - Math.max(0, el - 150) / 8000); let win = Math.max(4, Math.round(41 * f)), flag = 0;
    if (el < HUMAN.spot) { flag = "fast"; win = 0; }
    return { r: { ok: 1, win, flag }, win, done: 1, flag, el };
  }
  return { err: "action" };
}

// Cards stay hidden on the server; each flip reveals one symbol (index into the client's symbol list).
function memory(gs, a, m, now) {
  if (a === "start") {
    const o = gs.me; if (o && now - o.t < MIN_GAP.memory) return { err: "slow" };
    gs.me = { a: shuffle([0,1,2,3,4,5,0,1,2,3,4,5]).join(""), ok: 0, f: -1, mv: 0, dn: 0, live: 1, t: now };
    return { r: { n: 12 }, win: 0 };
  }
  if (a === "flip") {
    const o = gs.me, i = m.i; if (!o || !o.live) return { err: "noround" };
    if (!Number.isInteger(i) || i < 0 || i > 11 || (o.ok >> i) & 1 || i === o.f) return { err: "bad" };
    const s = +o.a[i];
    if (o.lt && now - o.lt < HUMAN.memFlipGap) o.ff = (o.ff || 0) + 1; o.lt = now;     // count inhumanly quick flips
    if (o.f < 0) { o.f = i; return { r: { s }, win: 0 }; }
    o.mv++; const a0 = o.f; o.f = -1;
    if (+o.a[a0] !== s) return { r: { s, m: 0, o: a0, mv: o.mv }, win: 0 };
    o.ok |= (1 << i) | (1 << a0); o.dn++;
    if (o.dn < 6) return { r: { s, m: 1, o: a0, mv: o.mv }, win: 0 };
    o.live = 0; let win = Math.max(4, 41 - (o.mv - 6) * 6), flag = 0; const el = now - o.t;
    if (el < HUMAN.memory || (o.ff || 0) >= HUMAN.memFastFlips) { flag = "fast"; win = 0; }
    return { r: { s, m: 1, o: a0, mv: o.mv, done: 1, win, flag }, win, done: 1, flag, el };
  }
  return { err: "action" };
}
