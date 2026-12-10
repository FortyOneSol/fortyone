// FortyOne live lobby client (multiplayer + server-run points). Self-contained; the lobby works exactly as
// before (solo) if this file fails, the server is unreachable, or the free daily budget is used up.
// Server URL: window.F41_MP_URL, or ?mp=<url> for testing, ?mp=off to force solo.
import * as T from "/lobby/vendor/three.module.min.js";
import { GLTFLoader } from "/lobby/vendor/GLTFLoader.js";
import { MeshoptDecoder } from "/lobby/vendor/meshopt_decoder.module.js";

const QS = new URLSearchParams(location.search);
const SERVER = (QS.get("mp") || window.F41_MP_URL || "https://fortyone-lobby.fortyone.workers.dev").replace(/\/$/, "");
const FORCE_SOLO = QS.get("mp") === "off";
const IDK = "f41mp.id", SEND_MS = 250, PING_MS = 45000, IDLE_MS = 290000, HIDDEN_MS = 60000;
const TINT = { none: null, purple: "#7a2cff", pink: "#ff3ea5", lime: "#b6ff00" };
const $ = id => document.getElementById(id);

const mp = window.__mp = { on: false, n: 0, bal: null, state: "idle", others: null, wallet: null, call, sync, track, walletConnect, chatOpen: false, muted: new Set() };

// anonymous visitor counting: a random id in localStorage, one ping per event per day. no names, no personal data.
function track(e) {
  try {
    const day = new Date().toISOString().slice(0, 10), bit = { load: 1, world: 2, wallet: 4 }[e];
    let vid = localStorage.getItem("f41v.id");
    if (!/^[a-z0-9]{16,32}$/.test(vid || "")) { const b = new Uint8Array(20); crypto.getRandomValues(b); vid = [...b].map(x => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join(""); localStorage.setItem("f41v.id", vid); }
    const d = JSON.parse(localStorage.getItem("f41v.d") || "{}"); if (d.day !== day) { d.day = day; d.f = 0; }
    if (d.f & bit) return; d.f |= bit; localStorage.setItem("f41v.d", JSON.stringify(d));
    fetch(SERVER + "/v", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ vid, e }), keepalive: true }).catch(() => {});
  } catch {}
}
track("load");
let ws = null, q = 0, waits = new Map(), tries = 0, retryT = 0, lastAct = performance.now(), hiddenAt = 0, last = null, prof = "";

function badge(txt, cls) {
  let b = $("mpBadge");
  if (!b) {
    const st = document.createElement("style");
    st.textContent = "#mpBadge{position:fixed;top:64px;left:12px;z-index:30;font:600 12px/1 'Space Mono',monospace;padding:6px 10px;border-radius:999px;background:rgba(20,8,31,.78);color:#fff7e6;border:1px solid #f6d36b;pointer-events:none;letter-spacing:.02em}#mpBadge.solo{border-color:#8a7a99;color:#cbbfd8}#mpBadge i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#38e07b;margin-right:6px;vertical-align:1px}#mpBadge.solo i{background:#8a7a99}";
    document.head.appendChild(st); b = document.createElement("div"); b.id = "mpBadge"; document.body.appendChild(b);
  }
  b.className = cls || ""; b.innerHTML = "<i></i>" + txt;
}
const toast = t => window.__L && window.__L.Ae && window.__L.Ae(t);
const onlineCount = () => 1 + (mp.others ? mp.others.size : 0);
const showOnline = () => badge("lobby " + mp.n + " · " + onlineCount() + " online");

function setLb(lb) { window.__lb = lb; dispatchEvent(new Event("f41lb")); }
function solo(why) {
  const was = mp.on; mp.on = false; window.__lb = null; dispatchEvent(new Event("f41lb")); mp.state = "solo"; mp.n = 0;
  try { ws && ws.close(); } catch {} ws = null;
  for (const [, w] of waits) w.rej(new Error("offline")); waits.clear();
  clearOthers(); clearInterval(ctT); const ce = $("mpContest"); ce && ce.remove(); chatLog = []; paintChat();
  badge(why === "idle" ? "solo · move to rejoin the live lobby" : why === "full" ? "solo · live lobbies are full" : why === "daily-limit" ? "solo · live lobby resting till tomorrow" : "solo mode", "solo");
  if (was) toast(why === "idle" ? "you went idle, playing solo. move to rejoin." : "live lobby unavailable. playing solo, points stay on this device.");
  if (why === "idle" || why === "hidden" || why === "off") return;
  clearTimeout(retryT); if (tries < 5) retryT = setTimeout(connect, why === "daily-limit" ? 3600000 : 60000 * Math.min(3, tries + 1));
}

async function connect(ex = []) {
  if (FORCE_SOLO) return solo("off");
  if (mp.on || mp.state === "connecting") return;
  mp.state = "connecting"; tries++; badge("joining live lobby…", "solo");
  let a; const ids = (() => { try { return JSON.parse(localStorage.getItem(IDK)) || {}; } catch { return {}; } })();
  try {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 5000);
    const r = await fetch(SERVER + "/assign", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pid: ids.pid, key: ids.key, ex }), signal: ac.signal });
    clearTimeout(to); if (!r.ok) throw new Error("http " + r.status); a = await r.json();
  } catch (e) { mp.state = "idle"; return solo("down"); }
  if (a.solo) { mp.state = "idle"; return solo(a.why); }
  if (a.key) try { localStorage.setItem(IDK, JSON.stringify({ pid: a.pid, key: a.key })); } catch {}
  mp.ids = { pid: a.pid, key: a.key || ids.key };
  if (a.wallet) { mp.wallet = a.wallet; a.prof && applyProf(a.prof); hudWallet(); }   // wallet account: profile lives on the server
  let opened = false;
  const s = ws = new WebSocket(SERVER.replace(/^http/, "ws") + "/ws?s=" + a.n + "&t=" + encodeURIComponent(a.t));
  const fail = setTimeout(() => { if (!opened) { try { s.close(); } catch {} } }, 6000);
  s.onmessage = ev => { if (ev.data === "pong") return; let m; try { m = JSON.parse(ev.data); } catch { return; } onMsg(m, a, ex); if (m.t === "hi") { opened = true; clearTimeout(fail); } };
  s.onclose = () => { clearTimeout(fail); if (ws !== s) return; ws = null; mp.state = "idle"; if (mp.on || !opened) solo(document.hidden ? "hidden" : "down"); };
}

function onMsg(m, a, ex) {
  if (Array.isArray(m)) {
    if (m[0] === "m") { const o = mp.others.get(m[1]); if (o) { o.tx = m[2]; o.tz = m[3]; o.tyaw = m[4]; o.an = m[5]; } }
    else if (m[0] === "l") { removeOther(m[1]); showOnline(); }
    return;
  }
  switch (m.t) {
    case "hi":
      mp.on = true; mp.state = "online"; mp.n = m.n; mp.bal = m.bal; tries = 0; mp.others = new Map();
      window.__L && window.__L.setPts(m.bal);
      for (const p of m.players) addOther(p);
      last = null; prof = ""; sendProfile(true); showOnline();
      toast("live lobby " + m.n + ". points are saved on the server now. 😎"); m.contest && renderContest(m.contest); m.lb && setLb(m.lb); if (Array.isArray(m.chat)) { chatLog = []; for (const c of m.chat) pushChat(c, true); paintChat(); } ensureChat(); break;
    case "contest": renderContest(m.c); break;
    case "lb": setLb(m.lb); break;
    case "full": ws = null; mp.state = "idle"; if (ex.length < 3) connect([...ex, a.n]); else solo("full"); break;
    case "j": addOther(m.p); showOnline(); break;
    case "u": { const o = mp.others.get(m.p[0]); if (o && (o.ch !== m.p[2] || o.tn !== m.p[3] || o.name !== m.p[1])) { removeOther(m.p[0]); addOther(m.p); } break; }
    case "me": if (mp.wallet && window.__g41 && m.name && m.name !== window.__g41.st.name) applyProf({ name: m.name }); break;
    case "nameerr": toast(m.err === "name taken" ? "that name belongs to another wallet. keeping " + m.name + "." : "name not allowed. keeping " + m.name + "."); m.name && applyProf({ name: m.name }); break;
    case "r": { if (typeof m.bal === "number") mp.bal = m.bal; const w = waits.get(m.q); if (w) { waits.delete(m.q); clearTimeout(w.t); m.err ? w.rej(new Error(m.err)) : w.res(m); } break; }
    case "solo": solo(m.why); break;
    case "bye": solo(m.why === "idle" ? "idle" : m.why === "replaced" ? "off" : "down"); break;
    case "c": pushChat(m.m); break;
    case "cerr": toast(m.err === "slow" ? "slow down a sec" : m.err === "links" ? "no links in chat" : m.err === "wallet" ? "no wallet addresses in chat" : m.err === "words" ? "keep it clean" : m.err === "long" ? "message too long" : "couldn't send"); break;
    case "reported": toast("reported. thanks."); break;
  }
}

// ---------------------------------------------------------------- holders contest card + rules
let ct = null, ctOff = 0, ctT = 0;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function renderContest(c) {
  ct = c; ctOff = c.now - Date.now(); let el = $("mpContest");
  if (!el) {
    const st = document.createElement("style");
    st.textContent = "#mpContest{position:fixed;top:96px;left:12px;z-index:30;max-width:250px;font:600 12px/1.35 'Space Mono',monospace;padding:8px 11px;border-radius:12px;background:rgba(20,8,31,.82);color:#fff7e6;border:1px solid #ff3ea5;cursor:pointer;text-align:left}#mpContest b{color:#f6d36b}#mpContest .s{color:#cbbfd8;font-weight:400}" +
      "@media (max-width:640px),(orientation:landscape) and (max-height:500px){#mpContest{max-width:calc(100vw - 172px);font-size:11px}}" +
      "#mpRules{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(10,4,16,.72)}#mpRules .c{max-width:440px;margin:16px;background:#14081f;color:#fff7e6;border:1px solid #f6d36b;border-radius:16px;padding:18px 20px;font:14px/1.45 'Space Grotesk',sans-serif;max-height:86vh;overflow:auto}#mpRules h3{font-family:'Bowlby One',sans-serif;font-weight:400;margin:0 0 8px}#mpRules li{margin:4px 0}#mpRules .ro{font:12px/1.4 'Space Mono',monospace;color:#cbbfd8;margin-top:6px}#mpRules button{font:700 13px 'Space Mono',monospace;padding:8px 12px;border-radius:999px;border:1px solid #f6d36b;background:#2a1640;color:#fff7e6;margin-top:10px;cursor:pointer}#mpRules button[disabled]{opacity:.55;cursor:not-allowed}";
    document.head.appendChild(st); el = document.createElement("button"); el.id = "mpContest"; el.onclick = rules; document.body.appendChild(el);
  }
  clearInterval(ctT); paint(); if (c.state === "running") ctT = setInterval(paint, 1000);
}
function paint() {
  const c = ct, el = $("mpContest"); if (!c || !el) return;
  let line;
  if (c.state === "waiting") line = "waiting for " + c.need + " eligible players (" + Math.min(c.joined | 0, c.need) + "/" + c.need + " joined)";
  else if (c.state === "running") { let ms = Math.max(0, c.end - (Date.now() + ctOff)); const d = Math.floor(ms / 86400000); ms %= 86400000;
    const h = Math.floor(ms / 3600000), mi = Math.floor(ms / 60000) % 60, se = Math.floor(ms / 1000) % 60, p = n => String(n).padStart(2, "0");
    line = "ends in " + d + "d " + p(h) + ":" + p(mi) + ":" + p(se); }
  else line = "contest ended. winners being checked.";
  const top = (c.top || []).map((t, i) => ["🥇","🥈","🥉"][i] + " " + esc(t.name) + " " + t.pts).join(" · ");
  el.innerHTML = "🏆 <b>holders contest</b> · $20 in sol<br><span class=s>🥇$10 🥈$6 🥉$4 · " + line + "</span>" + (top ? "<br><span class=s>" + top + "</span>" : "") + "<br><span class=s><u>rules</u></span>";
  hudWallet();
}
function rules() {
  if ($("mpRules")) return; const w = document.createElement("div"); w.id = "mpRules"; window.__gameOn = true;
  w.innerHTML = '<div class="c" role="dialog" aria-modal="true"><h3>$41 holders contest</h3>' +
    '<p><b>prizes:</b> top 3 split $20 in SOL. 🥇 $10 · 🥈 $6 · 🥉 $4. sent by the team to the winning wallets after checks.</p><ul>' +
    '<li>$41 holders only. one wallet per player.</li>' +
    '<li>any game counts: blackjack, slots and the arcade cabinets. only points earned while the clock runs count.</li>' +
    '<li>the 5-day clock starts by itself once 5 eligible players (verified holder wallets) have joined. they don\'t need to be online at the same time.</li>' +
    '<li>scores are kept on the server. top score wins. ties go to whoever got there first.</li>' +
    '<li>no bots, scripts or multiple accounts/wallets. cheating = disqualified.</li>' +
    '<li>points only. no real-money gambling here. not financial advice.</li></ul>' +
    '<div id="mpWal"></div>' +
    '<div class="ro">read only. we only check that you hold 41. no transactions, no spending, nothing leaves your wallet.</div>' +
    '<button id="mpRulesX">close</button></div>';
  document.body.appendChild(w);
  const close = () => { w.remove(); window.__gameOn = false; };
  $("mpRulesX").onclick = close; w.onclick = e => { if (e.target === w) close(); };
  walletUI();
}

// ---------------------------------------------------------------- always-on-screen raised 3D connect-wallet button (top center, under the top bar)
let hudCssDone = false;
let hudConnDone = false, hudConnFresh = false, hudConnT = 0;
function hudWallet() {
  let box = $("mpWalletHud");
  if (!hudCssDone) { hudCssDone = true; const st = document.createElement("style"); st.textContent = "@media (max-width:640px),(orientation:landscape) and (max-height:500px){#mpContest{max-width:calc(100vw - 172px);font-size:11px}}#mpWalletHud{transition:opacity .8s ease;position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:31;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}#mpWalletHud button{pointer-events:auto;font:400 17px/1 'Bowlby One',sans-serif;letter-spacing:.02em;color:#14081f;background:linear-gradient(#d4ff4d,#b6ff00 55%,#9be000);border:3px solid #14081f;border-radius:16px;padding:11px 22px 12px;cursor:pointer;box-shadow:0 6px 0 #4f7a00,0 8px 0 #14081f,0 12px 18px rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.55);transition:transform .06s,box-shadow .06s;text-shadow:0 1px 0 rgba(255,255,255,.35);white-space:nowrap}#mpWalletHud button:hover{filter:brightness(1.04)}#mpWalletHud button:active,#mpWalletHud button.down{transform:translateY(6px);box-shadow:0 1px 0 #4f7a00,0 2px 0 #14081f,0 3px 6px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.4)}#mpWalletHud button.ok{background:linear-gradient(#ffe97a,#ffd93b 55%,#f2c400);box-shadow:0 6px 0 #9a7a00,0 8px 0 #14081f,0 12px 18px rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.6)}#mpWalletHud .ro{pointer-events:none;font:700 10.5px/1.25 'Space Mono',monospace;color:#fff7e6;background:rgba(20,8,31,.78);border:1px solid rgba(255,247,230,.3);border-radius:8px;padding:3px 7px;max-width:250px;text-align:center}@media (max-width:640px){#mpWalletHud{top:66px}#mpWalletHud button{font-size:14px;padding:9px 14px 10px;border-radius:13px}#mpWalletHud .ro{font-size:9.5px;max-width:190px}}@media (max-width:400px){#mpWalletHud button{font-size:13px;padding:8px 11px 9px}}@media (max-width:640px){#mpWalletHud{top:96px}#mpBadge{top:64px}#mpContest{top:186px!important}}body.ingame #mpWalletHud,body:has(#mpRules) #mpWalletHud{display:none!important}body:has(#start:not([hidden])) #mpWalletHud{display:none!important}@media (orientation:landscape) and (max-height:500px){#mpWalletHud{top:62px}#mpWalletHud button{font-size:13px;padding:7px 12px 8px}#mpWalletHud .ro{display:none}}"; document.head.appendChild(st); }
  if (!box) {
    box = document.createElement("div"); box.id = "mpWalletHud";
    box.innerHTML = '<button type="button" id="mpWalletBtn"></button><div class="ro">read only · we only check that you hold 41 · no transactions</div>';
    document.body.appendChild(box);
    const btn = $("mpWalletBtn");
    btn.onclick = () => { if (mp.wallet) return rules(); const ws_ = wallets(); if (ws_.length === 1) walletConnect(ws_[0]); else rules(); };
  }
  const btn = $("mpWalletBtn"), w = mp.wallet;
  // v31: after a fresh successful connect that passed holder verification, show "connected · read only", then fade out and hide after 15s.
  // restored sessions (reload) that are verified: stay hidden. not connected / not verified: normal button.
  const verified = !!(w && w.eligible);
  if (hudConnDone && !verified) { hudConnDone = false; clearTimeout(hudConnT); box.classList.remove("fade"); box.style.opacity = ""; box.style.display = ""; }
  if (verified && !hudConnDone) {
    hudConnDone = true;
    if (hudConnFresh) { hudConnFresh = false; btn.className = "ok"; btn.textContent = "connected · read only"; btn.setAttribute("aria-label", "connected · read only");
      hudConnT = setTimeout(() => { box.classList.add("fade"); box.style.opacity = "0"; hudConnT = setTimeout(() => { box.style.display = "none"; }, 850); }, 15000);
      return; }
    box.style.display = "none"; return;
  }
  if (hudConnDone) return;
  btn.className = w && w.eligible ? "ok" : "";
  btn.textContent = !w ? "connect wallet" : short(w.addr) + (w.eligible ? " · holder ✅" : " · no 41");
  btn.setAttribute("aria-label", !w ? "connect wallet (read only)" : "wallet " + short(w.addr));
}
hudWallet();

// ---------------------------------------------------------------- wallet connect: READ ONLY
// Only signMessage (a free sign-in text proving you own the wallet) + a server-side $41 balance check.
// This file never calls signTransaction / signAndSendTransaction / sendTransaction, and never asks for any approval to spend.
const short = a => a ? a.slice(0, 4) + "…" + a.slice(-4) : "";
const stdWallets = [];
try {   // Wallet Standard discovery (Phantom, Solflare, Backpack and others register here)
  const reg = w => { if (w && w.features && w.features["solana:signMessage"] && w.features["standard:connect"] && !stdWallets.some(x => x.name === w.name)) stdWallets.push(w); };
  const api = { register: (...ws) => { ws.forEach(reg); return () => {}; } };
  window.addEventListener("wallet-standard:register-wallet", e => { try { e.detail(api); } catch {} });
  window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: api }));
} catch {}
function wallets() {   // standard wallets first, then classic injected providers as a fallback
  const out = stdWallets.map(w => ({ name: w.name, icon: w.icon, std: w }));
  const inj = [["Phantom", window.phantom && window.phantom.solana], ["Solflare", window.solflare], ["Backpack", (window.backpack && window.backpack.solana) || window.backpack]];
  for (const [name, pv] of inj) if (pv && typeof pv.signMessage === "function" && !out.some(o => o.name.toLowerCase().startsWith(name.toLowerCase()))) out.push({ name, inj: pv });
  return out;
}
const toB64 = u => { let s = ""; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
async function signWith(wl, msg) {
  const bytes = new TextEncoder().encode(msg);
  if (wl.std) {
    const r = await wl.std.features["standard:connect"].connect(); const acct = (r && r.accounts && r.accounts[0]) || wl.std.accounts[0];
    if (!acct) throw new Error("no account");
    if (msg === null) return { addr: acct.address };
    const [o] = await wl.std.features["solana:signMessage"].signMessage({ account: acct, message: bytes });
    return { addr: acct.address, sig: new Uint8Array(o.signature) };
  }
  const pv = wl.inj; const c = await pv.connect(); const pk = (c && c.publicKey) || pv.publicKey;
  const addr = pk && (pk.toBase58 ? pk.toBase58() : String(pk)); if (!addr) throw new Error("no account");
  if (msg === null) return { addr };
  const r = await pv.signMessage(bytes, "utf8"); const sig = r instanceof Uint8Array ? r : new Uint8Array((r && r.signature) || r);
  return { addr, sig };
}
const post = (path, body) => fetch(SERVER + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(r => r.json());
function applyProf(pr) {   // server profile -> the lobby's own state + local save (f41lobby.v1)
  const g = window.__g41; if (!g || !pr) return; const st = g.st;
  if (pr.name) { st.name = pr.name; const hn = $("hudName"); if (hn) { hn.textContent = pr.name; hn.hidden = false; } const u = $("unIn"); if (u) u.value = pr.name; }
  const chg = (pr.ch && pr.ch !== st.char) || (pr.tn && pr.tn !== st.tint);
  if (pr.ch) st.char = pr.ch; if (pr.tn) st.tint = pr.tn; if (chg && g.setChar) g.setChar();
  try { const k = "f41lobby.v1", o = JSON.parse(localStorage.getItem(k)) || {}; Object.assign(o, { name: st.name, char: st.char, tint: st.tint }); localStorage.setItem(k, JSON.stringify(o)); } catch {}
  prof = st.name + "|" + st.char + "|" + st.tint;
}
let walBusy = false;
async function walletConnect(wl) {
  if (walBusy) return; walBusy = true; const say = t => { const e = $("mpWalMsg"); if (e) e.textContent = t; };
  try {
    if (!mp.ids || !mp.ids.pid) throw new Error("join the live lobby first");
    say("connecting " + wl.name + "…");
    const { addr } = await signWith(wl, null);
    const n = await post("/wallet/nonce", { ...mp.ids, wallet: addr }); if (!n.msg) throw new Error(n.err || "try again");
    say("sign the free sign-in message in " + wl.name + " (it is not a transaction)…");
    const { sig } = await signWith(wl, n.msg);
    const st = window.__g41 && window.__g41.st, local = st ? { name: st.name, ch: st.char, tn: st.tint } : undefined;
    const r = await post("/wallet/verify", { ...mp.ids, wallet: addr, sig: toB64(sig), local });
    if (r.err) throw new Error(r.err);
    mp.ids = { pid: r.pid, key: r.key || mp.ids.key }; try { localStorage.setItem(IDK, JSON.stringify(mp.ids)); } catch {}
    mp.wallet = { addr, eligible: r.eligible, amount: r.amount }; applyProf(r.prof); track("wallet"); hudConnFresh = true; hudWallet();
    toast(r.eligible ? "wallet verified: you hold " + r.amount + " 41. you're in the contest 🏆" : r.balanceErr ? "couldn't check your balance right now. try again soon." : "connected, but no 41 found in this wallet.");
    if (r.restored) toast("welcome back " + r.prof.name + ". your profile and points followed your wallet.");
    if (r.renamed) toast("that name was taken by another wallet, you're " + r.renamed + " now.");
    r.contest && renderContest(r.contest);
    // reconnect so the lobby session runs on the wallet account
    if (ws) { const s = ws; ws = null; mp.on = false; mp.state = "idle"; try { s.close(); } catch {} clearOthers(); }
    connect();
  } catch (e) { say(/reject|denied|cancel/i.test(String(e && e.message)) ? "cancelled. nothing was signed." : "couldn't connect: " + ((e && e.message) || e)); }
  finally { walBusy = false; walletUI(); }
}
function walletUI() {
  const box = $("mpWal"); if (!box) return; const w = mp.wallet;
  if (w) { box.innerHTML = '<p><b>' + (w.eligible ? "✅ connected · holder" : "⚠️ connected · no 41 found") + '</b><br><span class="ro">' + esc(w.addr) + (w.amount ? " · holds " + esc(w.amount) + " $41" : "") + '</span></p><div id="mpWalMsg" class="ro"></div>'; return; }
  const ws_ = wallets();
  box.innerHTML = (ws_.length ? ws_.map((x, i) => '<button data-w="' + i + '">' + (x.icon ? '<img src="' + esc(x.icon) + '" width=16 height=16 alt="" style="vertical-align:-3px;margin-right:6px">' : "") + "connect " + esc(x.name) + "</button> ").join("")
    : '<p class="ro">no solana wallet found. open this page in the phantom, solflare or backpack app browser, or install the extension.</p>') + '<div id="mpWalMsg" class="ro"></div>';
  box.querySelectorAll("button[data-w]").forEach(b => b.onclick = () => walletConnect(ws_[+b.dataset.w]));
}

// game calls: the server decides the outcome; the HUD only updates when the animation reaches ke() -> sync()
function call(g, a, d = {}) {
  return new Promise((res, rej) => {
    if (!mp.on || !ws || ws.readyState !== 1) return rej(new Error("offline"));
    lastAct = performance.now(); const id = ++q;
    const t = setTimeout(() => { waits.delete(id); rej(new Error("timeout")); }, 6000);
    waits.set(id, { res, rej, t }); ws.send(JSON.stringify({ t: "g", q: id, g, a, ...d }));
  });
}
function sync() { if (mp.on && typeof mp.bal === "number" && window.__L) window.__L.setPts(mp.bal); }

function sendProfile(force) {
  const st = window.__g41 && window.__g41.st; if (!st || !ws || ws.readyState !== 1) return;
  const k = st.name + "|" + st.char + "|" + st.tint; if (!force && k === prof) return; prof = k;
  const pl = window.__lobby.player; ws.send(JSON.stringify({ t: "p", name: st.name, ch: st.char, tn: st.tint, x: pl.x, z: pl.z }));
}

// ---------------------------------------------------------------- remote avatars
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), bufs = {};
const getBuf = ch => bufs[ch] || (bufs[ch] = fetch("/lobby/models/char-" + ch + ".glb").then(r => r.arrayBuffer()));
function tag(name) {
  // smaller, lighter name tag: high-res canvas, medium weight, subtle pill (fades out with distance in compound.js)
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const x = c.getContext("2d");
  x.font='500 72px "Space Grotesk","Helvetica Neue",Arial,sans-serif';x.textAlign="center";x.textBaseline="middle";const w=Math.min(980,x.measureText(name).width+76);x.fillStyle="rgba(14,8,22,.52)";x.beginPath();x.roundRect(512-w/2,58,w,140,70);x.fill();x.lineWidth=3;x.strokeStyle="rgba(39,225,255,.55)";x.stroke();x.fillStyle="rgba(255,247,230,.96)";x.fillText(name,512,130,w-56);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: .88 })); s.scale.set(.7, .175, 1); s.renderOrder = 30; return s;
}
function addOther(p) {
  const [id, name, ch, tn, x, z, yaw, an] = p, scene = window.__L.v;
  removeOther(id);
  const o = { id, name, ch, tn, x, z, yaw, tx: x, tz: z, tyaw: yaw, an, g: new T.Group(), model: null, mix: null, acts: {}, cur: null };
  o.tagS = tag(name); o.tagS.position.y = 2.08; o.g.add(o.tagS); o.g.position.set(x, 0, z); scene.add(o.g); mp.others.set(id, o);
  getBuf(ch).then(buf => new Promise((res, rej) => loader.parse(buf.slice(0), "/lobby/models/", res, rej))).then(gl => {
    if (mp.others.get(id) !== o) return;
    const m = gl.scene; let big = null, bc = 0;
    m.traverse(n => { if (/pistol|gun|sword/i.test(n.name)) n.visible = false; if (n.isMesh) { n.frustumCulled = false; const c = n.geometry.attributes.position.count;
      if (!/skin|hair|eye|brow|moustache|beard/i.test(n.material.name) && /body/i.test(n.name + " " + (n.parent && n.parent.name)) && c > bc && n.visible) { bc = c; big = n.material; } } });
    if (big && TINT[tn]) big.color.set(TINT[tn]);
    m.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(m); m.scale.setScalar(1.95 / ((bb.max.y - bb.min.y) || 1.8)); m.rotation.y = Math.PI;
    o.g.add(m); o.model = m; o.mix = new T.AnimationMixer(m);
    for (const nm of ["Idle", "Walk", "Run"]) { const c = gl.animations.find(a => a.name === nm); c && (o.acts[nm] = o.mix.clipAction(c)); }
    play(o, "Idle");
  }).catch(() => {});
}
function play(o, n) { const a = o.acts[n]; if (!a || o.cur === a) return; a.reset().fadeIn(.2).play(); o.cur && o.cur.fadeOut(.2); o.cur = a; }
function removeOther(id) { const o = mp.others && mp.others.get(id); if (!o) return; window.__L.v.remove(o.g); o.mix && o.mix.stopAllAction(); mp.others.delete(id); }
function clearOthers() { if (!mp.others) return; for (const id of [...mp.others.keys()]) removeOther(id); }

// ---------------------------------------------------------------- loop: interpolate others, send own movement
let clock = new T.Clock(), sendAcc = 0, pingAcc = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, clock.getDelta());
  if (mp.others) for (const o of mp.others.values()) {
    const d = Math.hypot(o.tx - o.x, o.tz - o.z), k = d > 8 ? 1 : Math.min(1, dt * 10);
    o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
    let dy = o.tyaw - o.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.yaw += dy * Math.min(1, dt * 10);
    const gy = window.__gy ? window.__gy(o.x, o.z) : 0;
    o.g.position.set(o.x, gy, o.z); o.g.rotation.y = o.yaw; o.mix && o.mix.update(dt);
    play(o, o.an === 2 ? "Run" : o.an === 1 ? "Walk" : "Idle");
  }
  if (!mp.on || !ws || ws.readyState !== 1) return;
  sendAcc += dt * 1000; pingAcc += dt * 1000;
  if (pingAcc > PING_MS) { pingAcc = 0; ws.send("ping"); }
  if (sendAcc < SEND_MS) return;
  const pl = window.__lobby.player, now = performance.now();
  if (last) {
    const dist = Math.hypot(pl.x - last.x, pl.z - last.z), sp = dist / (sendAcc / 1000);
    const an = window.__gameOn ? 0 : sp > 7.5 ? 2 : sp > .6 ? 1 : 0;
    if (dist > .05 || Math.abs(pl.yaw - last.yaw) > .08 || an !== last.an) {
      ws.send(JSON.stringify(["m", +pl.x.toFixed(2), +pl.z.toFixed(2), +pl.yaw.toFixed(2), an, dist > 4 ? 1 : 0]));
      last = { x: pl.x, z: pl.z, yaw: pl.yaw, an }; lastAct = now;
    }
  } else last = { x: pl.x, z: pl.z, yaw: pl.yaw, an: 0 };
  sendAcc = 0;
  sendProfile(false);
  if (now - lastAct > IDLE_MS) { try { ws.close(); } catch {} solo("idle"); }
}

// rejoin when the player moves again / comes back to the tab; leave when the tab is hidden for a minute
addEventListener("keydown", () => { lastAct = performance.now(); if (mp.state === "solo" && /idle|move/.test(($("mpBadge") || {}).textContent || "")) { tries = 0; connect(); } });
addEventListener("pointerdown", () => { lastAct = performance.now(); if (mp.state === "solo" && /idle|move/.test(($("mpBadge") || {}).textContent || "")) { tries = 0; connect(); } });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = performance.now(); setTimeout(() => { if (document.hidden && performance.now() - hiddenAt >= HIDDEN_MS - 50 && mp.on) solo("hidden"); }, HIDDEN_MS); }
  else if (!mp.on && mp.state !== "connecting" && $("start") && $("start").hidden) { tries = 0; connect(); }
});

// ---------------------------------------------------------------- text chat (over the multiplayer websocket)
let chatLog = [];
const chatEsc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function ensureChat() {
  if ($("mpChat")) return;
  const st = document.createElement("style");
  st.id = "mpChatCss";
  st.textContent = "#mpChatBtn{position:fixed;right:12px;bottom:calc(48px + env(safe-area-inset-bottom));z-index:33;font:700 13px/1 'Space Mono',monospace;padding:10px 14px;border-radius:999px;border:2px solid #14081f;background:linear-gradient(#ffe97a,#ffd93b);color:#14081f;cursor:pointer;box-shadow:3px 3px 0 #ff3ea5}"
    + "#mpChat{position:fixed;right:12px;bottom:calc(94px + env(safe-area-inset-bottom));z-index:34;width:min(340px,calc(100vw - 24px));height:min(360px,46vh);display:none;flex-direction:column;background:rgba(20,8,31,.94);color:#fff7e6;border:1px solid #f6d36b;border-radius:14px;overflow:hidden;box-shadow:0 10px 28px rgba(0,0,0,.5)}"
    + "#mpChat.on{display:flex}"
    + "#mpChat .hd{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-bottom:1px solid rgba(246,211,107,.35);font:700 12px/1 'Space Mono',monospace}"
    + "#mpChat .hd button{background:transparent;border:0;color:#fff7e6;font-size:18px;cursor:pointer;line-height:1}"
    + "#mpChat .log{flex:1;overflow:auto;padding:8px 10px;font:400 12.5px/1.4 'Space Grotesk',sans-serif}"
    + "#mpChat .row{margin:0 0 7px}"
    + "#mpChat .nm{color:#b6ff00;font-weight:700;margin-right:6px;cursor:pointer}"
    + "#mpChat .tx{color:#fff7e6;word-break:break-word}"
    + "#mpChat .sys{color:#cbbfd8;font-style:italic}"
    + "#mpChat .bar{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(246,211,107,.25)}"
    + "#mpChat .bar input{flex:1;min-width:0;font:400 13px 'Space Mono',monospace;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,247,230,.3);background:#2a1640;color:#fff7e6}"
    + "#mpChat .bar button{font:700 12px 'Space Mono',monospace;padding:8px 10px;border-radius:10px;border:1px solid #b6ff00;background:#1a0f2e;color:#b6ff00;cursor:pointer}"
    + "#mpChat .menu{position:absolute;z-index:2;background:#2a1640;border:1px solid #f6d36b;border-radius:10px;padding:4px;font:600 12px 'Space Mono',monospace}"
    + "#mpChat .menu button{display:block;width:100%;text-align:left;background:transparent;border:0;color:#fff7e6;padding:6px 10px;cursor:pointer;border-radius:6px}"
    + "#mpChat .menu button:hover{background:rgba(182,255,0,.15)}"
    + "body.ingame #mpChatBtn,body.ingame #mpChat,body:has(#start:not([hidden])) #mpChatBtn,body:has(#start:not([hidden])) #mpChat{display:none!important}"
    + "@media (min-width:641px) and (min-height:501px){body.touch #mpChatBtn{bottom:calc(18px + env(safe-area-inset-bottom))}body.touch #mpChat{bottom:calc(64px + env(safe-area-inset-bottom))}}"
    + "@media (max-width:640px),(orientation:landscape) and (max-height:500px){"
    + "#mpChatBtn{right:12px;bottom:calc(210px + env(safe-area-inset-bottom))}"
    + "#mpChat{right:12px;left:12px;width:auto;bottom:calc(256px + env(safe-area-inset-bottom));height:min(42vh,320px)}}";
  document.head.appendChild(st);
  const btn = document.createElement("button"); btn.id = "mpChatBtn"; btn.type = "button"; btn.textContent = "chat"; btn.setAttribute("aria-label", "open chat");
  const box = document.createElement("div"); box.id = "mpChat"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "lobby chat");
  box.innerHTML = '<div class="hd"><span>lobby chat</span><button type="button" id="mpChatX" aria-label="close">×</button></div><div class="log" id="mpChatLog"></div><div class="bar"><input id="mpChatIn" maxlength="200" autocomplete="off" spellcheck="true" placeholder="say something… (no links)"><button type="button" id="mpChatSend">send</button></div>';
  document.body.append(btn, box);
  const setOpen = v => { mp.chatOpen = !!v; box.classList.toggle("on", mp.chatOpen); btn.setAttribute("aria-expanded", String(mp.chatOpen)); if (mp.chatOpen) { paintChat(); setTimeout(() => $("mpChatIn").focus(), 30); } };
  btn.onclick = () => setOpen(!mp.chatOpen);
  $("mpChatX").onclick = () => setOpen(false);
  const send = () => {
    const inp = $("mpChatIn"); if (!inp || !mp.on || !ws || ws.readyState !== 1) return;
    const txt = inp.value; inp.value = "";
    ws.send(JSON.stringify({ t: "c", txt })); lastAct = performance.now();
  };
  $("mpChatSend").onclick = send;
  $("mpChatIn").addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); send(); }
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  });
  ["keyup","keypress"].forEach(ev => $("mpChatIn").addEventListener(ev, e => e.stopPropagation()));
  $("mpChatLog").addEventListener("click", e => {
    const nm = e.target.closest && e.target.closest(".nm"); if (!nm) return;
    const id = +nm.dataset.id, name = nm.dataset.name || "";
    const old = $("mpChatMenu"); old && old.remove();
    const mnu = document.createElement("div"); mnu.id = "mpChatMenu"; mnu.className = "menu";
    mnu.style.left = Math.min(e.offsetX, 200) + "px"; mnu.style.top = (nm.offsetTop + 18) + "px";
    const muted = mp.muted.has(id);
    mnu.innerHTML = '<button type="button" data-a="mute">' + (muted ? "unmute " : "mute ") + chatEsc(name) + '</button><button type="button" data-a="report">report ' + chatEsc(name) + '</button>';
    $("mpChatLog").appendChild(mnu);
    mnu.onclick = ev => {
      const a = ev.target.dataset.a; if (!a) return;
      if (a === "mute") { if (muted) mp.muted.delete(id); else mp.muted.add(id); paintChat(); toast(muted ? "unmuted " + name : "muted " + name); }
      if (a === "report" && ws && ws.readyState === 1) ws.send(JSON.stringify({ t: "report", id, why: "chat" }));
      mnu.remove();
    };
    setTimeout(() => addEventListener("pointerdown", function h(ev) { if (!mnu.contains(ev.target)) { mnu.remove(); removeEventListener("pointerdown", h, true); } }, true), 0);
  });
}
function pushChat(m, quiet) {
  if (!m || typeof m.txt !== "string") return;
  chatLog.push(m); if (chatLog.length > 80) chatLog = chatLog.slice(-80);
  if (!quiet) { ensureChat(); paintChat(); }
}
function paintChat() {
  const log = $("mpChatLog"); if (!log) return;
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.innerHTML = chatLog.filter(m => !mp.muted.has(m.id)).map(m =>
    '<div class="row"><span class="nm" data-id="' + (m.id|0) + '" data-name="' + chatEsc(m.name || "") + '">' + chatEsc(m.name || "?") + '</span><span class="tx">' + chatEsc(m.txt) + '</span></div>'
  ).join("") || '<div class="sys">no messages yet. say gm.</div>';
  if (atBottom) log.scrollTop = log.scrollHeight;
}
ensureChat();

// start once the lobby is ready and the player has walked in
(function wait() {
  if (!(window.__L && window.__g41 && window.__lobby && $("start"))) return setTimeout(wait, 300);
  requestAnimationFrame(loop);
  const go = () => { if ($("start").hidden) { track("world"); if (!mp.on && mp.state !== "connecting" && mp.state !== "solo") connect(); } else setTimeout(go, 500); };
  go();
})();
