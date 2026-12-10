// FortyOne in-world Jupiter helpers (Plugin spot swap + Offerbook link-out).
// Plugin is Ultra spot swap only — not perps. Wallet connect/signing stays inside Jupiter's widget.
export const JUP_PLUGIN_SCRIPT = "https://plugin.jup.ag/plugin-v1.js";
export const MINT_SOL = "So11111111111111111111111111111111111111112";
export const MINT_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const MINT_41 = "ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump";
// Same referral as the main site swap box (index.html).
export const JUP_REFERRAL_ACCOUNT = "HMW1cyqVdoKnuCjgud3TKPavBfHiT7x2fp1eMuKDV51C";
export const JUP_REFERRAL_FEE_BPS = 50; // 0.5%
export const OFFERBOOK_REF = "38f2a051-111b-4b8e-8e5a-7cdb6c9e7cfe";
export const OFFERBOOK_URL = "https://offerbook.jup.ag/?ref=" + OFFERBOOK_REF;
// offerbook.jup.ag has real /lend and /borrow routes (200; unknown paths 404; "/" 307s to /borrow keeping ?ref).
export const OFFERBOOK_LEND_URL = "https://offerbook.jup.ag/lend?ref=" + OFFERBOOK_REF;
export const OFFERBOOK_BORROW_URL = "https://offerbook.jup.ag/borrow?ref=" + OFFERBOOK_REF;
export const JUP_REF = ""; // perps has no affiliate — keep empty

export const JUP_MARKETS = {
  BTC: "/perps/long/BTC-BTC",
  SOL: "/perps/long/SOL-SOL",
  ETH: "/perps/long/ETH-ETH",
  GOLD: "/perps",
};

export function jupUrl(path) {
  const base = "https://jup.ag" + path;
  const code = (JUP_REF || "").trim();
  if (!code) return base;
  try {
    const u = new URL(code.startsWith("http") ? code : "https://jup.ag/?ref=" + code);
    const ref = u.searchParams.get("ref") || code.replace(/^\?ref=/i, "");
    return base + (base.includes("?") ? "&" : "?") + "ref=" + encodeURIComponent(ref);
  } catch {
    return base;
  }
}

let pluginReady = null;

function ensureCss() {
  if (document.getElementById("jupWorldCss")) return;
  const st = document.createElement("style");
  st.id = "jupWorldCss";
  st.textContent = [
    "#jupSwapShell{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(10,4,16,.8);padding:12px}",
    "#jupSwapShell .card{width:min(400px,100%);max-height:min(94dvh,740px);display:flex;flex-direction:column;background:#14081f;border:1px solid rgba(182,255,0,.35);border-radius:16px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.6)}",
    "#jupSwapShell .hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid rgba(182,255,0,.2);color:#fff7e6}",
    "#jupSwapShell .hd .l{display:flex;align-items:center;gap:8px;font:700 14px/1 'Space Grotesk',sans-serif}",
    "#jupSwapShell .dot{width:9px;height:9px;border-radius:50%;background:#b6ff00;box-shadow:0 0 10px #b6ff00}",
    "#jupSwapShell .tag{font:600 10px/1 'Space Mono',monospace;color:#b6ff00;border:1px solid rgba(182,255,0,.35);border-radius:999px;padding:3px 7px}",
    "#jupSwapShell .x{background:transparent;border:0;color:#fff7e6;font-size:22px;cursor:pointer;line-height:1}",
    "#jupSwapShell .chips{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;border-bottom:1px solid rgba(182,255,0,.15)}",
    "#jupSwapShell .chips button{font:700 11px/1 'Space Mono',monospace;padding:7px 10px;border-radius:999px;border:1px solid rgba(182,255,0,.3);background:#241236;color:#fff7e6;cursor:pointer}",
    "#jupSwapShell .chips button.on{background:linear-gradient(180deg,#d4ff4d,#b6ff00);color:#14081f;border-color:#14081f}",
    "#jupPluginHost{flex:1;min-height:520px;height:min(560px,68dvh);overflow:auto;background:#14081f;",
    "--jupiter-plugin-primary:182,255,0;--jupiter-plugin-background:20,8,31;--jupiter-plugin-primaryText:255,247,230;--jupiter-plugin-warning:255,229,59;--jupiter-plugin-interactive:48,26,70;--jupiter-plugin-module:36,18,54}",
    "#jupSwapShell .ft{font:400 10.5px/1.4 'Space Mono',monospace;color:#cbbfd8;padding:8px 12px 12px}",
    "#jupSwapShell .fee{color:#b6ff00}",
    "#jupObShell{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(4,8,7,.78);padding:16px}",
    "#jupObShell .card{width:min(440px,100%);background:linear-gradient(180deg,#0d1512,#070b0a);border:1px solid #1f3d32;border-radius:18px;padding:18px;color:#e8fff4;box-shadow:0 20px 60px rgba(0,0,0,.55)}",
    "#jupObShell .brand{display:flex;align-items:center;gap:10px;margin-bottom:10px}",
    "#jupObShell .dot{width:10px;height:10px;border-radius:50%;background:#c7f284;box-shadow:0 0 10px #c7f284}",
    "#jupObShell h3{margin:0;font:700 18px/1.2 'Space Grotesk',sans-serif}",
    "#jupObShell p{margin:8px 0 0;font:400 13.5px/1.45 'Space Grotesk',sans-serif;color:#b7cfc4}",
    "#jupObShell .hint{margin-top:10px;font:400 11.5px/1.4 'Space Mono',monospace;color:#7f958b}",
    "#jupObShell .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}",
    "#jupObShell a.prim,#jupObShell button.ghost{font:700 13px/1 'Space Mono',monospace;padding:10px 14px;border-radius:999px;cursor:pointer;text-decoration:none}",
    "#jupObShell a.prim{background:linear-gradient(180deg,#d6ff8a,#c7f284);color:#0a120e;border:0}",
    "#jupObShell button.ghost{background:transparent;color:#c7f284;border:1px solid #2a4a3d}",
    ".juprow{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px;align-items:center}",
    ".juprow .jl{font:600 11px/1.2 'Space Mono',monospace;color:#cbbfd8;margin-right:4px;width:100%}",
    ".juprow a,.juprow button.swap{font:700 12px/1 'Space Mono',monospace;padding:7px 10px;border-radius:999px;cursor:pointer;text-decoration:none}",
    ".juprow a{border:1px solid #b6ff00;background:#1a0f2e;color:#b6ff00}",
    ".juprow button.swap{border:0;background:linear-gradient(180deg,#d4ff4d,#b6ff00);color:#14081f}",
    ".juprow .note{font:400 10.5px/1.35 'Space Mono',monospace;color:#cbbfd8;width:100%;margin-top:2px}",
    "@media (max-width:640px){#jupSwapShell{padding:0;align-items:stretch}#jupSwapShell .card{width:100%;height:100dvh;max-height:none;border-radius:0}#jupPluginHost{min-height:0;flex:1;height:auto}}",
  ].join("");
  document.head.appendChild(st);
}

function loadPlugin() {
  if (window.Jupiter && window.Jupiter.init) return Promise.resolve();
  if (pluginReady) return pluginReady;
  pluginReady = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = JUP_PLUGIN_SCRIPT;
    s.async = true;
    s.onload = () => res();
    s.onerror = () => { pluginReady = null; rej(new Error("plugin load failed")); };
    document.head.appendChild(s);
  });
  return pluginReady;
}

export function closeJupSwap() {
  try { window.Jupiter && window.Jupiter.close && window.Jupiter.close(); } catch (e) {}
  const el = document.getElementById("jupSwapShell");
  el && el.remove();
}

export function closeOfferbook() {
  const el = document.getElementById("jupObShell");
  el && el.remove();
}

export async function openJupSwap(opts = {}) {
  const outputMint = opts.outputMint || MINT_41;
  const inputMint = opts.inputMint || MINT_SOL;
  const toast = opts.toast || (() => {});
  ensureCss();
  try { await loadPlugin(); } catch (e) { toast("couldn't load jupiter swap. try again."); return; }
  closeJupSwap();
  window.__gameOn = true;
  const shell = document.createElement("div");
  shell.id = "jupSwapShell";
  shell.setAttribute("role", "dialog");
  shell.setAttribute("aria-modal", "true");
  const chip = (mint, label) =>
    '<button type="button" data-out="' + mint + '" class="' + (outputMint === mint ? "on" : "") + '">' + label + "</button>";
  shell.innerHTML =
    '<div class="card">' +
      '<div class="hd"><div class="l"><span class="dot"></span><b>swap on jupiter</b><span class="tag">ultra · spot</span></div>' +
        '<button type="button" class="x" id="jupSwapX" aria-label="close">×</button></div>' +
      '<div class="chips">' + chip(MINT_41, "$41") + chip(MINT_SOL, "SOL") + chip(MINT_USDC, "USDC") + "</div>" +
      '<div id="jupPluginHost"></div>' +
      '<div class="ft"><span class="fee">a 0.5% site fee helps fund 41 buybacks.</span><br>' +
        "wallet connect &amp; signing stay inside jupiter's widget. 41 never holds your funds. spot only — perps open on jup.ag.</div>" +
    "</div>";
  document.body.appendChild(shell);
  const stop = (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); closeJupSwap(); if (opts.onClose) opts.onClose(); } };
  shell.addEventListener("keydown", stop, true);
  shell.addEventListener("keyup", (e) => e.stopPropagation(), true);
  shell.addEventListener("keypress", (e) => e.stopPropagation(), true);
  const finish = () => { closeJupSwap(); if (opts.onClose) opts.onClose(); };
  shell.querySelector("#jupSwapX").onclick = finish;
  shell.onclick = (e) => { if (e.target === shell) finish(); };
  shell.querySelectorAll(".chips button").forEach((b) => {
    b.onclick = () => openJupSwap({ ...opts, outputMint: b.dataset.out, inputMint: b.dataset.out === MINT_SOL ? MINT_USDC : MINT_SOL });
  });
  window.Jupiter.init({
    displayMode: "integrated",
    integratedTargetId: "jupPluginHost",
    containerStyles: { width: "100%", height: "100%", overflow: "hidden" },
    formProps: {
      initialInputMint: inputMint,
      initialOutputMint: outputMint,
      swapMode: "ExactInOrOut",
      referralAccount: JUP_REFERRAL_ACCOUNT,
      referralFee: JUP_REFERRAL_FEE_BPS,
    },
  });
}

export function openOfferbookModal(opts = {}) {
  // Teller flow. offerbook.jup.ag sends XFO: DENY / frame-ancestors 'none', so we never iframe or imitate it:
  // our teller explains the choice, then "continue on jupiter" opens their real site in a new tab (ref kept).
  ensureCss();
  if (!document.getElementById("jupTellerCss")) { const st = document.createElement("style"); st.id = "jupTellerCss"; st.textContent = "#jupObShell{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;justify-content:center;background:linear-gradient(180deg,rgba(4,8,7,.15),rgba(4,8,7,.82));padding:16px 16px calc(24px + env(safe-area-inset-bottom))}#jupObShell [hidden]{display:none!important}#jupObShell .tw{width:min(460px,100%);display:flex;flex-direction:column;gap:10px}#jupObShell .who{display:flex;align-items:center;gap:8px;font:700 12px/1 'Space Mono',monospace;color:#c7f284;letter-spacing:.06em}#jupObShell .av{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 50% 38%,#e8c4a8 0 38%,#1a2430 39%);border:2px solid #c7f284;box-shadow:0 0 12px rgba(199,242,132,.5)}#jupObShell .bub{position:relative;background:linear-gradient(180deg,#0f1a15,#080d0b);border:1px solid #2a4a3d;border-radius:18px 18px 18px 6px;padding:16px 16px 14px;color:#e8fff4;box-shadow:0 18px 50px rgba(0,0,0,.55),0 0 0 1px rgba(199,242,132,.06)}#jupObShell .bub:before{content:'';position:absolute;left:14px;top:-9px;width:16px;height:16px;background:#0f1a15;border-left:1px solid #2a4a3d;border-top:1px solid #2a4a3d;transform:rotate(45deg)}#jupObShell .say{font:600 16px/1.4 'Space Grotesk',sans-serif;margin:0}#jupObShell .say b{color:#c7f284}#jupObShell .ch{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}#jupObShell .ch button{font:700 20px/1 'Bowlby One','Space Grotesk',sans-serif;letter-spacing:.04em;padding:18px 10px 16px;border-radius:14px;cursor:pointer;border:2px solid #c7f284;background:#0b1210;color:#c7f284;transition:transform .06s,background .15s}#jupObShell .ch button small{display:block;margin-top:6px;font:400 11px/1.3 'Space Mono',monospace;color:#9ae6d0;letter-spacing:0}#jupObShell .ch button:hover{background:#13211a}#jupObShell .ch button:active{transform:translateY(2px)}#jupObShell .ch button.sel{background:linear-gradient(180deg,#d6ff8a,#c7f284);color:#0a120e}#jupObShell .ch button.sel small{color:#20402a}#jupObShell .step{margin-top:12px;font:400 13.5px/1.45 'Space Grotesk',sans-serif;color:#b7cfc4}#jupObShell .risk{margin-top:8px;font:400 11.5px/1.4 'Space Mono',monospace;color:#ffd27a}#jupObShell .hint{margin-top:6px;font:400 11px/1.4 'Space Mono',monospace;color:#7f958b}#jupObShell .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#jupObShell a.prim,#jupObShell button.ghost{font:700 13px/1 'Space Mono',monospace;padding:12px 16px;border-radius:999px;cursor:pointer;text-decoration:none}#jupObShell a.prim{background:linear-gradient(180deg,#d6ff8a,#c7f284);color:#0a120e;border:0;flex:1;text-align:center}#jupObShell button.ghost{background:transparent;color:#c7f284;border:1px solid #2a4a3d}@media (max-width:640px){#jupObShell{padding:12px 10px calc(14px + env(safe-area-inset-bottom))}#jupObShell .say{font-size:15px}#jupObShell .ch button{font-size:18px;padding:16px 8px 14px}}"; document.head.appendChild(st); }
  closeOfferbook();
  window.__gameOn = true;
  const w = document.createElement("div");
  w.id = "jupObShell"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "41 bank teller");
  const STEP = {
    lend: { t: "earn yield by lending your tokens.", u: OFFERBOOK_LEND_URL },
    borrow: { t: "borrow against your collateral.", u: OFFERBOOK_BORROW_URL },
  };
  w.innerHTML =
    '<div class="tw"><div class="who"><span class="av" aria-hidden="true"></span>41 BANK · TELLER</div>' +
    '<div class="bub"><p class="say" id="tSay">welcome to the <b>41 bank</b>. what would you like to do?</p>' +
    '<div class="ch"><button type="button" data-k="lend">LEND<small>earn yield</small></button><button type="button" data-k="borrow">BORROW<small>use collateral</small></button></div>' +
    '<div id="tStep" hidden><div class="step" id="tStepTx"></div>' +
    '<div class="risk">lending and borrowing carry risk. you can lose funds. not financial advice.</div>' +
    '<div class="hint">opens jupiter offerbook (jup.ag) in a new tab. 41 never holds your funds and never sees your wallet.</div>' +
    '<div class="acts"><a class="prim" id="tGo" href="' + OFFERBOOK_URL + '" target="_blank" rel="noopener noreferrer">continue on jupiter →</a>' +
    '<button type="button" class="ghost" id="jupObX">close</button></div></div>' +
    '<div class="acts" id="tClose0"><button type="button" class="ghost" id="jupObX0">not now</button></div>' +
    '</div></div>';
  document.body.appendChild(w);
  const finish = () => { closeOfferbook(); window.__gameOn = false; if (opts.onClose) opts.onClose(); };
  const pick = k => {
    w.querySelectorAll(".ch button").forEach(b => b.classList.toggle("sel", b.dataset.k === k));
    w.querySelector("#tSay").innerHTML = k === "lend" ? "<b>lend</b> it is." : "<b>borrow</b> it is.";
    w.querySelector("#tStepTx").textContent = STEP[k].t;
    w.querySelector("#tGo").href = STEP[k].u;
    w.querySelector("#tStep").hidden = false;
    w.querySelector("#tClose0").hidden = true;
  };
  w.querySelectorAll(".ch button").forEach(b => b.onclick = () => pick(b.dataset.k));
  w.querySelector("#jupObX").onclick = finish;
  w.querySelector("#jupObX0").onclick = finish;
  w.onclick = e => { if (e.target === w) finish(); };
  const stop = e => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); finish(); } };
  w.addEventListener("keydown", stop, true); w.addEventListener("keyup", e => e.stopPropagation(), true);
  setTimeout(() => { const b = w.querySelector(".ch button"); b && b.focus(); }, 30);
}
