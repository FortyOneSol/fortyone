// FortyOne lobby: mobile HUD declutter + mobile toast position + desktop start-card fit. Layout only.
// On phones (<=640px wide, or short landscape) the secondary controls (back link, plaza/arcade/vip, 3rd person,
// change character, reset, music, sound) move into one menu button + bottom sheet. The same DOM nodes are moved,
// so their existing click handlers keep working. Desktop is unchanged apart from the start-card fit.
(() => {
  const MQ = "(max-width: 640px), (orientation: landscape) and (max-height: 500px)";
  const mq = matchMedia(MQ);
  const css = `
/* ---------- desktop 1280x800: keep the whole start card (walk in + fine print) inside the card ---------- */
@media (min-width: 901px) and (max-height: 860px) {
  .start.overlay { padding-top: 8px; padding-bottom: 8px; }
  .start-card { max-height: calc(100dvh - 16px); padding-top: 8px; padding-bottom: 14px; }
  .start-card img[alt=""] { width: 64px; height: 64px; }
  .start-card h1 { margin-top: 2px; margin-bottom: 2px; }
  .start-card .sub { margin-top: 2px; margin-bottom: 2px; }
  .start-card .chars { margin-top: 6px; margin-bottom: 6px; }
  .start-card .cgrid button img { height: 56px; }
  .start-card .unrow { margin-top: 8px; }
}

/* ---------- menu button + panel (all sizes) ---------- */
#mMenuBtn { display: flex; align-items: center; justify-content: center; gap: 6px; position: fixed; right: 12px; top: calc(10px + env(safe-area-inset-top)); height: 46px; min-width: 46px; padding: 0 14px; z-index: 32;
  font: 700 13px/1 'Space Mono', monospace; color: #14081f; background: #fff7e6; border: 2px solid #14081f; border-radius: 14px; box-shadow: 3px 3px 0 #ff3ea5; cursor: pointer; }
#mMenuBtn .ic { font: 20px/1 'Space Grotesk', sans-serif; }
#mMenuBtn[aria-expanded="true"] { background: #b6ff00; }
body:has(#start:not([hidden])) #mMenuBtn, body.ingame #mMenuBtn { display: none; }
#mSheetBg { display: none; position: fixed; inset: 0; z-index: 44; background: transparent; }
#mSheetBg.on { display: block; }
#mSheet { display: none; position: fixed; z-index: 45; flex-direction: column; gap: 12px; background: #14081f; color: #fff7e6; border: 2px solid #b6ff00; box-shadow: 0 10px 28px rgba(0,0,0,.55); overflow: auto; }
#mSheet.on { display: flex; }
body:has(#start:not([hidden])) #mSheet, body:has(#start:not([hidden])) #mSheetBg, body.ingame #mSheet, body.ingame #mSheetBg { display: none; }
#mSheet .mHead { display: none; justify-content: flex-end; }
#mSheet .mClose { font: 700 20px/1 'Space Mono', monospace; width: 40px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,247,230,.35); background: #2a1640; color: #fff7e6; cursor: pointer; }
#mSheet .back { position: static; margin: 0; align-self: stretch; text-align: center; font-size: 13px; }
#mSheet .back:after { content: none; }
#mSheet .tp { position: static; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
#mSheet .tp button { font-size: 13px; padding: 11px 8px; min-height: 44px; }
#mSheet .hudbtns { position: static; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: stretch; }
#mSheet .hudbtns button { font-size: 13px; padding: 11px 8px; min-height: 44px; text-align: center; }
#mSheet .hudbtns #resetBtn { grid-column: 1 / -1; }
#mSheet .hudbtns .snd { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
#mSheet .hudbtns .snd button { height: 44px; }
/* desktop / tablet: dropdown panel under the button; the back link stays in the top bar */
html:not(.mm-mob) .hud-top { padding-right: 124px; }
html:not(.mm-mob) #mSheet { top: calc(64px + env(safe-area-inset-top)); right: 12px; width: 272px; padding: 12px; border-radius: 16px; max-height: calc(100dvh - 90px - env(safe-area-inset-top)); }
/* footer / hint never collide with the chat button */
@media (min-width: 641px) { .hint { max-width: calc(100vw - 390px); } }
body.touch .disclaimer { left: 50%; right: auto; transform: translate(-50%); bottom: calc(8px + env(safe-area-inset-bottom)); white-space: nowrap; }
@media ${MQ} {
  #mMenuBtn .lb { display: none; }
  #mMenuBtn { padding: 0; width: 46px; }
  /* bottom sheet on phones */
  #mSheetBg { background: rgba(10,4,16,.55); }
  #mSheet { left: 0; right: 0; bottom: 0; padding: 10px 16px calc(18px + env(safe-area-inset-bottom)); border: 0; border-top: 3px solid #b6ff00; border-radius: 22px 22px 0 0; box-shadow: 0 -6px 24px rgba(0,0,0,.5); max-height: 80dvh; }
  #mSheet .mHead { display: flex; }

  /* holders contest card -> small pill; tap expands it in place */
  #mpContest { top: calc(186px + env(safe-area-inset-top)) !important; }
  #mpContest:not(.mOpen) { border-radius: 999px; padding: 5px 11px; white-space: nowrap; max-width: calc(100vw - 24px); line-height: 1.2; }
  #mpContest:not(.mOpen) br, #mpContest:not(.mOpen) .s { display: none; }
  #mpContest:not(.mOpen)::after { content: " ▾"; color: #cbbfd8; }
  #mpContest.mOpen::after { content: " ▴"; color: #cbbfd8; }

  /* a panel/modal is open (trading floor, cabinets, games, contest rules): hide the lobby/online + contest pills so they never cover it */
  body.ingame #mpBadge, body.ingame #mpContest,
  body:has(#ghud:not([hidden])) #mpBadge, body:has(#ghud:not([hidden])) #mpContest,
  body:has(#panelWrap:not([hidden])) #mpBadge, body:has(#panelWrap:not([hidden])) #mpContest,
  body:has(#mpRules) #mpBadge, body:has(#mpRules) #mpContest { display: none !important; }

  /* top-left stack: $41 lobby badge, then lobby/online pill, then holders contest pill (left-aligned, small gaps) */
  #mpBadge { top: calc(74px + env(safe-area-inset-top)) !important; left: 12px; }
  #mpContest { top: calc(106px + env(safe-area-inset-top)) !important; left: 12px; }
  /* v36: connect wallet -> compact pill, top-right, right-aligned directly under the points card + menu row */
  #mpWalletHud { top: calc(63px + env(safe-area-inset-top)) !important; left: auto !important; right: 12px !important; transform: none !important; align-items: flex-end !important; gap: 2px !important; }
  #mpWalletHud button { font-size: 11px !important; padding: 6px 11px 7px !important; border-width: 2px !important; border-radius: 999px !important;
    box-shadow: 0 2px 0 #4f7a00, 0 3px 0 #14081f, 0 5px 10px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.5) !important; }
  #mpWalletHud button.ok { box-shadow: 0 2px 0 #9a7a00, 0 3px 0 #14081f, 0 5px 10px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.6) !important; }
  /* caption: one tiny right-aligned line (text shortened on phones by the script below; full text stays on desktop) */
  #mpWalletHud .ro { font-size: 8px !important; line-height: 1.1 !important; padding: 1px 5px !important; max-width: none !important; white-space: nowrap !important; text-align: right !important; border-radius: 6px !important; }
  /* hide with the left pills while any panel is open */
  body:has(#panelWrap:not([hidden])) #mpWalletHud { display: none !important; }

  /* v39: the stick is easier to grab (invisible 26px halo) and long-press / callout never fights the controls */
  .joy::after { content: ""; position: absolute; inset: -26px; border-radius: 50%; }
  .touch #scene, .touch .joy, .touch .knob, .touch .act { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  .touch .knob { will-change: transform; pointer-events: none; }

  /* toasts: lower middle of the 3D view, clear of the top controls and of the joystick / play buttons */
  .toast { top: auto; bottom: calc(236px + env(safe-area-inset-bottom)); max-width: 80vw; }
}
`;
  const st = document.createElement("style"); st.id = "mMenuCss"; st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement("button");
  btn.id = "mMenuBtn"; btn.type = "button"; btn.innerHTML = '<span class="ic">☰</span><span class="lb">menu</span>';
  btn.setAttribute("aria-label", "menu"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "mSheet");
  const bg = document.createElement("div"); bg.id = "mSheetBg";
  const sheet = document.createElement("div"); sheet.id = "mSheet";
  sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "menu");
  const head = document.createElement("div"); head.className = "mHead";
  const close = document.createElement("button"); close.type = "button"; close.className = "mClose"; close.textContent = "×"; close.setAttribute("aria-label", "close menu");
  head.appendChild(close); sheet.appendChild(head);
  document.body.append(btn, bg, sheet);

  // remember where each moved element lives on desktop
  const moved = [".back", ".tp", ".hudbtns"].map(sel => {
    const el = document.querySelector(sel); if (!el) return null;
    const mark = document.createComment("mmenu:" + sel); el.parentNode.insertBefore(mark, el);
    return { el, mark };
  }).filter(Boolean);

  let open = false;
  function setOpen(v) {
    open = !!v;
    sheet.classList.toggle("on", open); bg.classList.toggle("on", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.querySelector(".ic").textContent = open ? "×" : "☰";
  }
  btn.onclick = () => setOpen(!open);
  close.onclick = () => setOpen(false);
  bg.onclick = () => setOpen(false);
  addEventListener("keydown", e => { if (e.key === "Escape" && open) setOpen(false); });
  // picking a destination or an action closes the sheet (listeners on the buttons themselves still run)
  sheet.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button, a");
    if (b && b !== close && !b.closest(".snd")) setTimeout(() => setOpen(false), 0);
  });

  function layout() {
    document.documentElement.classList.toggle("mm-mob", mq.matches);
    setOpen(false);
    for (const m of moved) {
      const inSheet = m.el.matches(".back") ? mq.matches : true;
      if (inSheet) { if (m.el.parentNode !== sheet) sheet.appendChild(m.el); }
      else if (m.el.parentNode !== m.mark.parentNode || m.el.previousSibling !== m.mark) m.mark.parentNode.insertBefore(m.el, m.mark.nextSibling);
    }
  }
  new MutationObserver(() => { if (document.body.classList.contains("ingame") && open) setOpen(false); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  mq.addEventListener ? mq.addEventListener("change", layout) : mq.addListener(layout);
  layout();

  // v36: phones show a one-line read-only caption under the top-right wallet pill; desktop keeps the full caption
  const RO_SHORT = "read only · no transactions";
  let roFull = null;
  function roCaption() {
    const ro = document.querySelector("#mpWalletHud .ro"); if (!ro) return;
    if (roFull === null && ro.textContent !== RO_SHORT) roFull = ro.textContent;
    const want = mq.matches ? RO_SHORT : (roFull ?? ro.textContent);
    if (ro.textContent !== want) ro.textContent = want;
  }
  mq.addEventListener ? mq.addEventListener("change", roCaption) : mq.addListener(roCaption);
  new MutationObserver(roCaption).observe(document.body, { childList: true });
  roCaption();

  // v39: iOS ignores user-scalable=no, so stop pinch / gesture zoom from fighting the stick and the look-drag
  ["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  document.addEventListener("dblclick", e => { if (e.target && e.target.id === "scene") e.preventDefault(); }, { passive: false });

  // contest pill: first tap on mobile expands the card, the next tap opens the rules (existing handler)
  function hookContest(c) {
    if (c.__mPill) return; c.__mPill = true;
    const orig = c.onclick;
    c.onclick = function (e) {
      if (mq.matches && !c.classList.contains("mOpen")) { c.classList.add("mOpen"); return; }
      return orig ? orig.call(this, e) : undefined;
    };
  }
  const scan = () => { const c = document.getElementById("mpContest"); if (c) hookContest(c); };
  new MutationObserver(scan).observe(document.body, { childList: true });
  scan();
  document.addEventListener("pointerdown", e => {
    const c = document.getElementById("mpContest");
    if (c && c.classList.contains("mOpen") && !c.contains(e.target)) c.classList.remove("mOpen");
  }, true);
})();
