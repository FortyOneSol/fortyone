// the 41 compound: white-house style fortress exterior, office/warehouse entrance lobby (spawn) with portals to the arcade and the trading room,
// marble trading floor, navy/brass trading walls with screen wall + led ticker + world clocks, and a railed-off 41 bank section.
// procedural geometry + canvas textures only. merged meshes keep the draw-call count low on phones.
import { mergeGeometries } from "/lobby/vendor/BufferGeometryUtils.js";
export async function init(L) {
  const T = L.a, scene = L.v, pl = L.b, X = L.X, P = L.P, R = L.R, be = L.be, g = L.g;
  const PI = Math.PI, H = 0.6;
  // wait for room.js + arcade.js to finish (they patch the same scene)
  await new Promise((r) => { const t0 = performance.now(); const f = () => (window.__arcX && window.__gy && scene.getObjectByName("desk:top")) || performance.now() - t0 > 30000 ? r() : setTimeout(f, 80); f(); });
  try { await Promise.all([document.fonts.load('100px "Bowlby One"'), document.fonts.load('700 40px "Space Mono"'), document.fonts.load('700 40px "Space Grotesk"')]); } catch (e) {}
  const logo = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "/lobby/logo-256.webp"; });
  const ANI = Math.min(8, g.capabilities.getMaxAnisotropy ? g.capabilities.getMaxAnisotropy() : 4);
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const ctex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANI; t.generateMipmaps = !0; t.minFilter = T.LinearMipmapLinearFilter; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; };
  const rnd = ((s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(41041);
  const BOWL = '"Bowlby One", Impact, sans-serif', MONO = '"Space Mono", monospace', GROT = '"Space Grotesk", system-ui, sans-serif';
  const LIME = "#b6ff00", PINK = "#ff3ea5", GOLD = "#f6d36b", INK = "#14081f";
  // ---------------- remove the old facade + plaza props (exterior side of z=0) ----------------
  const others = new Set(); try { const mo = window.__mp && window.__mp.others; mo && mo.forEach((o) => o && o.g && others.add(o.g)); } catch (e) {}
  const hasSkin = (o) => { if (others.has(o)) return !0; let s = !1; o.traverse((c) => { if (c.isSkinnedMesh || c.renderOrder >= 30 || (o.isGroup && c.isSprite)) s = !0; }); return s; };
  const bb = new T.Box3(), kill = [];
  scene.updateMatrixWorld(!0);
  for (const o of scene.children) {
    if (o.isPoints || o.isLight || o.isCamera || hasSkin(o)) continue;
    const gp = o.geometry && o.geometry.parameters;
    if (o.isInstancedMesh) { if (o.geometry.type === "SphereGeometry" && gp && Math.abs(gp.radius - 0.14) < 0.01) kill.push(o); continue; }
    if (o.isMesh && o.geometry.type === "PlaneGeometry" && gp && gp.width === 120 && gp.height === 80) continue; // ground
    bb.setFromObject(o);
    if (bb.isEmpty()) continue;
    if (bb.max.z > -0.05 && bb.min.x > -33.5 && bb.max.x < 33.5) kill.push(o);
  }
  kill.forEach((o) => scene.remove(o));
  for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; if (r.z0 > -0.06 && r.x0 > -29.6 && r.x1 < 29.6) R.splice(i, 1); }
  // ---------------- env map for metal + marble sheen (one small pmrem, no realtime reflections) ----------------
  const eq = cv(512, 256), ex = eq.getContext("2d");
  { const gr = ex.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#fff6e6"); gr.addColorStop(0.45, "#c9b9d8"); gr.addColorStop(0.55, "#4a3a5a"); gr.addColorStop(1, "#1a1222"); ex.fillStyle = gr; ex.fillRect(0, 0, 512, 256);
    ex.fillStyle = "rgba(255,255,255,.95)"; for (let i = 0; i < 8; i++) ex.fillRect(i * 64 + 20, 30, 26, 46); ex.fillStyle = "rgba(255,230,180,.6)"; ex.fillRect(0, 100, 512, 8); }
  const eqT = new T.CanvasTexture(eq); eqT.mapping = T.EquirectangularReflectionMapping; eqT.colorSpace = T.SRGBColorSpace;
  let ENV = null; try { const pm = new T.PMREMGenerator(g); ENV = pm.fromEquirectangular(eqT).texture; pm.dispose(); } catch (e) {}
  // ---------------- merged-geometry helpers ----------------
  const _c = new T.Color();
  const lists = {};
  const L_ = (k) => lists[k] || (lists[k] = []);
  const part = (k, geo, col, m) => { geo.applyMatrix4(m); const n = geo.attributes.position.count, a = new Float32Array(n * 3); _c.set(col); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } geo.setAttribute("color", new T.BufferAttribute(a, 3)); if (!geo.index) return; L_(k).push(geo); };
  const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), new T.Vector3(sx, sy, sz));
  const bx = (k, w, h, d, col, x, y, z, ry = 0) => part(k, new T.BoxGeometry(w, h, d), col, M4(x, y, z, 0, ry));
  const cyl = (k, rt, rb, h, seg, col, x, y, z, rx = 0, ry = 0, rz = 0) => part(k, new T.CylinderGeometry(rt, rb, h, seg), col, M4(x, y, z, rx, ry, rz));
  // uv-rect plane: atlas region (px) on a canvas of size S
  const aplane = (k, w, h, A, r, m, segs) => { const geo = new T.PlaneGeometry(w, h, segs ? segs[0] : 1, segs ? segs[1] : 1); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / A.w, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / A.h); } if (segs && segs.wave) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + w / 2; p.setZ(i, Math.sin(x * 2.2) * 0.12 * (x / w)); } geo.computeVertexNormals(); } part(k, geo, 0xffffff, m); };
  const acircle = (k, rad, A, r, m) => { const geo = new T.CircleGeometry(rad, 72); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / A.w, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / A.h); part(k, geo, 0xffffff, m); };
  const uvplane = (k, w, h, ru, rv, col, m) => { const geo = new T.PlaneGeometry(w, h); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); part(k, geo, col, m); };
  // triangular prism (pediment), indexed, flat normals
  const prism = (w, h, d) => { const hw = w / 2, hd = d / 2, pos = [], nor = [], uvs = [], idx = []; const face = (vs, n) => { const b = pos.length / 3; vs.forEach((v) => { pos.push(...v); nor.push(...n); uvs.push(0, 0); }); if (vs.length === 3) idx.push(b, b + 1, b + 2); else idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    face([[-hw, 0, hd], [hw, 0, hd], [0, h, hd]], [0, 0, 1]); face([[hw, 0, -hd], [-hw, 0, -hd], [0, h, -hd]], [0, 0, -1]);
    const sl = Math.hypot(hw, h), nl = [-h / sl, hw / sl, 0], nr = [h / sl, hw / sl, 0];
    face([[-hw, 0, -hd], [-hw, 0, hd], [0, h, hd], [0, h, -hd]], nl); face([[hw, 0, hd], [hw, 0, -hd], [0, h, -hd], [0, h, hd]], nr); face([[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]], [0, -1, 0]);
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); return geo; };
  const mats = {
    stone: new T.MeshStandardMaterial({ vertexColors: !0, roughness: 0.78, metalness: 0, emissive: 0x1c1c1c }),
    metal: new T.MeshStandardMaterial({ vertexColors: !0, roughness: 0.3, metalness: 0.85, envMap: ENV, envMapIntensity: 1.1 }),
    glow: new T.MeshBasicMaterial({ vertexColors: !0, toneMapped: !1 }),
  };
  const flush = (k, mat, name) => { const l = lists[k]; if (!l || !l.length) return null; const geo = mergeGeometries(l, !1); l.forEach((x) => x.dispose()); lists[k] = []; const m = new T.Mesh(geo, mat); m.name = name || k; m.matrixAutoUpdate = !1; m.updateMatrix(); scene.add(m); return m; };
  // ---------------- sign atlas (lobby + exterior) ----------------
  const A = { w: 2048, h: 2048, c: cv(2048, 2048) }; const ax = A.c.getContext("2d");
  const fit = (x, s, px, py, maxW, size, font, fill, opt = {}) => { let sz = size; x.font = (opt.w || "") + " " + sz + "px " + font; while (x.measureText(s).width > maxW && sz > 8) { sz -= 2; x.font = (opt.w || "") + " " + sz + "px " + font; } x.textAlign = opt.align || "center"; x.textBaseline = "middle"; if (opt.stroke) { x.lineJoin = "round"; x.lineWidth = opt.sw || sz * 0.16; x.strokeStyle = opt.stroke; x.strokeText(s, px, py); } if (opt.glow) { x.shadowColor = opt.glow; x.shadowBlur = sz * 0.25; } x.fillStyle = fill; x.fillText(s, px, py); x.shadowBlur = 0; return sz; };
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const doorSign = (r, l1, l2, ac) => { const [X0, Y0, W, Hh] = r; ax.fillStyle = "#0d0a14"; ax.fillRect(X0, Y0, W, Hh); ax.strokeStyle = ac; ax.lineWidth = 18; ax.strokeRect(X0 + 22, Y0 + 22, W - 44, Hh - 44); ax.strokeStyle = "rgba(246,211,107,.85)"; ax.lineWidth = 4; ax.strokeRect(X0 + 44, Y0 + 44, W - 88, Hh - 88);
    fit(ax, l1, X0 + W / 2, Y0 + Hh * 0.36, W - 140, 150, BOWL, "#fff7e6", { glow: ac }); fit(ax, l2, X0 + W / 2, Y0 + Hh * 0.72, W - 160, 96, BOWL, ac, { glow: ac }); };
  const RG = { arcade: [0, 0, 1024, 448], trade: [1024, 0, 1024, 448], banner: [0, 448, 2048, 512], logoWall: [0, 960, 1024, 576], rightWall: [1024, 960, 1024, 576], frieze: [0, 1536, 2048, 160], medal: [0, 1696, 352, 352], flag: [352, 1696, 512, 320], exit: [864, 1696, 1024, 352], coin: [1888, 1696, 160, 160], gate: [1888, 1856, 160, 160] };
  doorSign(RG.arcade, "THE", "ARCADE", PINK);
  doorSign(RG.trade, "TRADING", "ROOM", LIME);
  { const [X0, Y0, W, Hh] = RG.banner; const gr = ax.createLinearGradient(X0, 0, X0 + W, 0); gr.addColorStop(0, "#171124"); gr.addColorStop(0.5, "#21183a"); gr.addColorStop(1, "#171124"); ax.fillStyle = gr; ax.fillRect(X0, Y0, W, Hh); ax.fillStyle = GOLD; ax.fillRect(X0, Y0 + 20, W, 8); ax.fillRect(X0, Y0 + Hh - 28, W, 8);
    if (logo) ax.drawImage(logo, X0 + 70, Y0 + 76, 360, 360); fit(ax, "THE 41 COMPOUND", X0 + 1250, Y0 + 220, 1500, 190, BOWL, "#fff7e6", { glow: "rgba(182,255,0,.5)" }); fit(ax, "lobby · reception · arcade · trading room", X0 + 1250, Y0 + 380, 1400, 64, MONO, LIME, { w: 700 }); }
  { const [X0, Y0, W, Hh] = RG.logoWall; ax.fillStyle = "#0f0b18"; ax.fillRect(X0, Y0, W, Hh); ax.strokeStyle = GOLD; ax.lineWidth = 10; ax.strokeRect(X0 + 16, Y0 + 16, W - 32, Hh - 32); if (logo) ax.drawImage(logo, X0 + W / 2 - 170, Y0 + 50, 340, 340); fit(ax, "RECEPTION", X0 + W / 2, Y0 + 440, W - 120, 84, BOWL, "#fff7e6"); fit(ax, "check in · pick a door · have fun", X0 + W / 2, Y0 + 512, W - 120, 38, MONO, LIME, { w: 700 }); }
  { const [X0, Y0, W, Hh] = RG.rightWall; ax.fillStyle = "#fff7e6"; ax.fillRect(X0, Y0, W, Hh); ax.fillStyle = PINK; ax.fillRect(X0, Y0, 34, Hh); ax.fillStyle = LIME; ax.fillRect(X0 + 34, Y0, 18, Hh); fit(ax, "WHY 41?", X0 + 560, Y0 + 170, 860, 150, BOWL, INK); fit(ax, "NOBODY KNOWS.", X0 + 560, Y0 + 320, 860, 104, BOWL, "#7a2cff"); fit(ax, "that's the point. points only, no real-money games.", X0 + 560, Y0 + 450, 860, 34, MONO, INK, { w: 700 }); }
  { const [X0, Y0, W, Hh] = RG.frieze; ax.fillStyle = "#1b1530"; ax.fillRect(X0, Y0, W, Hh); ax.fillStyle = GOLD; ax.fillRect(X0, Y0 + 8, W, 6); ax.fillRect(X0, Y0 + Hh - 14, W, 6); fit(ax, "THE  41  COMPOUND", X0 + W / 2, Y0 + Hh / 2 + 4, W - 200, 110, BOWL, GOLD); }
  { const [X0, Y0, W] = RG.medal; ax.fillStyle = "#f2efe6"; ax.fillRect(X0, Y0, W, W); ax.save(); ax.beginPath(); ax.arc(X0 + W / 2, Y0 + W / 2, W / 2 - 14, 0, 7); ax.fillStyle = "#1b1530"; ax.fill(); ax.lineWidth = 12; ax.strokeStyle = "#d9b24a"; ax.stroke(); ax.clip(); if (logo) ax.drawImage(logo, X0 + 30, Y0 + 30, W - 60, W - 60); ax.restore(); }
  { const [X0, Y0, W, Hh] = RG.flag; const s = Hh / 3; ax.fillStyle = LIME; ax.fillRect(X0, Y0, W, s); ax.fillStyle = "#fff7e6"; ax.fillRect(X0, Y0 + s, W, s); ax.fillStyle = PINK; ax.fillRect(X0, Y0 + 2 * s, W, s); ax.fillStyle = "#1b1530"; ax.fillRect(X0, Y0, W * 0.42, Hh); fit(ax, "41", X0 + W * 0.21, Y0 + Hh / 2 + 6, W * 0.36, 150, BOWL, GOLD); }
  { const [X0, Y0, W, Hh] = RG.exit; ax.fillStyle = "#0d0a14"; ax.fillRect(X0, Y0, W, Hh); ax.strokeStyle = "#27e1ff"; ax.lineWidth = 16; ax.strokeRect(X0 + 20, Y0 + 20, W - 40, Hh - 40); fit(ax, "BACK TO", X0 + W / 2, Y0 + Hh * 0.34, W - 140, 104, BOWL, "#fff7e6"); fit(ax, "THE LOBBY", X0 + W / 2, Y0 + Hh * 0.7, W - 140, 104, BOWL, "#27e1ff", { glow: "#27e1ff" }); }
  { const [X0, Y0, W] = RG.coin; ax.fillStyle = "#d9b24a"; ax.fillRect(X0, Y0, W, W); if (logo) { ax.save(); ax.beginPath(); ax.arc(X0 + W / 2, Y0 + W / 2, W / 2 - 4, 0, 7); ax.clip(); ax.drawImage(logo, X0, Y0, W, W); ax.restore(); } }
  { const [X0, Y0, W] = RG.gate; ax.fillStyle = "#1b1530"; ax.fillRect(X0, Y0, W, W); fit(ax, "41", X0 + W / 2, Y0 + W / 2 + 4, W - 20, 120, BOWL, GOLD); }
  const atlasT = ctex(A.c); const signM = new T.MeshBasicMaterial({ map: atlasT, toneMapped: !1, side: T.DoubleSide });
  // ================= EXTERIOR =================
  const WHITE = 0xf3f0e8, WHITE2 = 0xe6e1d6, STONEB = 0xcfc3aa, GOLDC = 0xd9b24a, STEEL = 0x8a9099, GLASS = 0xffd9a0, GREEN = 0x2f5a2a;
  // main block (lobby shell) x -14.5..14.5, z 0..16.5, height 13
  bx("ext", 0.5, 13.6, 16.5, WHITE, -14.25, 6.2, 8.25); bx("ext", 0.5, 13.6, 16.5, WHITE, 14.25, 6.2, 8.25);
  bx("ext", 12, 13.6, 0.5, WHITE, -8.5, 6.2, 16.25); bx("ext", 12, 13.6, 0.5, WHITE, 8.5, 6.2, 16.25); bx("ext", 5, 8.6, 0.5, WHITE, 0, 8.7, 16.25);
  bx("ext", 29.6, 0.6, 17.2, WHITE2, 0, 13.3, 8.2); // roof slab
  for (const s of [-1, 1]) bx("ext", 3.6, 1.0, 0.7, STONEB, s * 12.9, -0.1, 16.6); bx("ext", 0.7, 1.0, 16.6, STONEB, -14.6, -0.1, 8.3); bx("ext", 0.7, 1.0, 16.6, STONEB, 14.6, -0.1, 8.3);
  bx("metal", 29.8, 0.16, 0.08, GOLDC, 0, 12.85, 16.55); bx("metal", 0.08, 0.16, 16.6, GOLDC, -14.55, 12.85, 8.25); bx("metal", 0.08, 0.16, 16.6, GOLDC, 14.55, 12.85, 8.25);
  // back wall between lobby and arcade (+ refill of the old facade thickness so the arcade side stays solid)
  bx("ext", 28, 13, 0.3, WHITE2, 0, 6.5, 0.15);
  bx("ext", 11.9, 8, 0.95, 0x3a2f4a, -9.05, 4, -0.475); bx("ext", 11.9, 8, 0.95, 0x3a2f4a, 9.05, 4, -0.475); bx("ext", 6.2, 1.9, 0.95, 0x3a2f4a, 0, 7.05, -0.475);
  P(-14, 14, -0.2, 0.3); P(-14.5, -14, 0, 16.5); P(14, 14.5, 0, 16.5); P(-14.5, -2.5, 16, 16.5); P(2.5, 14.5, 16, 16.5);
  // windows (warm lit glass, stone frames, gold sills)
  const win = (x, y, z, w, h, face) => { const dz = face === "z" ? 1 : 0; if (face === "z") { bx("ext", w + 0.36, h + 0.36, 0.1, 0xd8d2c4, x, y, z); part("glow", new T.PlaneGeometry(w, h), GLASS, M4(x, y, z + 0.056)); bx("ext", 0.08, h, 0.06, 0xd8d2c4, x, y, z + 0.08); bx("ext", w, 0.08, 0.06, 0xd8d2c4, x, y + h * 0.15, z + 0.08); bx("metal", w + 0.5, 0.1, 0.22, GOLDC, x, y - h / 2 - 0.2, z + 0.08); }
    else { const s = face; bx("ext", 0.1, h + 0.36, w + 0.36, 0xd8d2c4, x, y, z); part("glow", new T.PlaneGeometry(w, h), GLASS, M4(x + s * 0.056, y, z, 0, s * PI / 2)); bx("ext", 0.06, h, 0.08, 0xd8d2c4, x + s * 0.08, y, z); bx("metal", 0.22, 0.1, w + 0.5, GOLDC, x + s * 0.08, y - h / 2 - 0.2, z); } };
  for (const x of [-11.9, -8.2, -4.9, 4.9, 8.2, 11.9]) { win(x, 2.6, 16.5, 1.4, 2.5, "z"); win(x, 7.6, 16.5, 1.4, 2.5, "z"); }
  for (const s of [-1, 1]) for (const z of [12.2, 14.6]) { win(s * 14.5, 2.6, z, 1.3, 2.4, s); win(s * 14.5, 7.6, z, 1.3, 2.4, s); }
  // portico: platform + steps, 6 columns, entablature, frieze, pediment
  bx("ext", 22.2, 0.6, 1.9, 0xf7f5ef, 0, -0.3, 17.45); bx("ext", 22.2, 0.4, 0.7, 0xeeebe3, 0, -0.4, 18.75); bx("ext", 22.2, 0.2, 0.7, 0xe6e2d8, 0, -0.5, 19.45);
  for (const [z, y] of [[18.4, 0], [19.1, -0.2], [19.8, -0.4]]) bx("metal", 22.2, 0.025, 0.06, GOLDC, 0, y + 0.012, z - 0.03);
  for (const x of [-9.6, -6.4, -3.2, 3.2, 6.4, 9.6]) { const z = 17.7; bx("ext", 1.25, 0.32, 1.25, WHITE2, x, 0.16, z); cyl("ext", 0.6, 0.62, 0.18, 48, WHITE, x, 0.41, z); cyl("ext", 0.42, 0.5, 9.4, 48, WHITE, x, 5.2, z); cyl("ext", 0.62, 0.45, 0.3, 48, WHITE, x, 10.05, z); bx("ext", 1.3, 0.22, 1.3, WHITE2, x, 10.31, z); cyl("metal", 0.47, 0.47, 0.06, 48, GOLDC, x, 9.9, z); P(x - 0.55, x + 0.55, z - 0.55, z + 0.55); }
  bx("ext", 22.6, 1.1, 2.3, WHITE, 0, 10.97, 17.45); bx("metal", 22.7, 0.12, 0.06, GOLDC, 0, 10.42, 18.63); bx("metal", 22.7, 0.12, 0.06, GOLDC, 0, 11.52, 18.63);
  aplane("sign", 13.6, 1.06, A, RG.frieze, M4(0, 10.97, 18.615));
  part("ext", prism(23.2, 3.3, 2.4), WHITE, M4(0, 11.58, 17.45)); bx("ext", 23.4, 0.16, 2.5, WHITE2, 0, 11.6, 17.45);
  { const sl = Math.atan2(3.3, 11.6), len = Math.hypot(11.6, 3.3); for (const s of [-1, 1]) part("metal", new T.BoxGeometry(len, 0.14, 0.08), GOLDC, M4(s * 5.8, 11.58 + 1.65, 18.67, 0, 0, -s * sl)); }
  acircle("sign", 0.98, A, RG.medal, M4(0, 12.85, 18.66)); part("metal", new T.TorusGeometry(1.0, 0.07, 12, 64), GOLDC, M4(0, 12.85, 18.68));
  // dome on a drum, gold ring, lantern + flag
  cyl("ext", 4.3, 4.3, 0.5, 72, WHITE2, 0, 13.85, 7.8); cyl("ext", 4.0, 4.0, 2.2, 72, WHITE, 0, 15.2, 7.8);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; bx("ext", 0.32, 2.2, 0.22, WHITE2, Math.sin(a) * 4.05, 15.2, 7.8 + Math.cos(a) * 4.05, a); }
  part("metal", new T.TorusGeometry(4.08, 0.1, 12, 96), GOLDC, M4(0, 16.33, 7.8, PI / 2));
  part("ext", new T.SphereGeometry(3.95, 72, 24, 0, PI * 2, 0, PI / 2), WHITE, M4(0, 16.3, 7.8));
  cyl("ext", 0.75, 0.75, 1.2, 48, WHITE, 0, 20.75, 7.8); part("ext", new T.SphereGeometry(0.8, 48, 16, 0, PI * 2, 0, PI / 2), WHITE, M4(0, 21.35, 7.8)); part("metal", new T.SphereGeometry(0.22, 24, 16), GOLDC, M4(0, 22.25, 7.8));
  const flag = (x, y, z, ry, sc = 1) => { cyl("metal", 0.05, 0.06, 4.2 * sc, 16, 0xe8e8ea, x, y + 2.1 * sc, z); part("metal", new T.SphereGeometry(0.1, 16, 12), GOLDC, M4(x, y + 4.25 * sc, z)); const segs = [12, 4]; segs.wave = 1; aplane("sign", 2.4 * sc, 1.5 * sc, A, RG.flag, M4(x, y + 4.2 * sc - 0.75 * sc, z, 0, ry).multiply(M4(1.2 * sc + 0.05, 0, 0)), segs); };
  flag(0, 22.3, 7.8, 0, 1);
  // crenellations on the roof edges + wings
  const merl = (x0, x1, z0, z1, y, sz = 0.7, gap = 1.3, col = WHITE2) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / gap)); for (let i = 0; i <= n; i++) { const t = i / n; bx("ext", sz, 0.9, sz, col, x0 + (x1 - x0) * t, y + 0.45, z0 + (z1 - z0) * t); } };
  merl(-14.4, -14.4, 0.2, 16.4, 13.6); merl(14.4, 14.4, 0.2, 16.4, 13.6); merl(-14.4, -11.9, 16.4, 16.4, 13.6); merl(11.9, 14.4, 16.4, 16.4, 13.6); merl(-14.4, 14.4, 0.2, 0.2, 13.6);
  // wings
  for (const s of [-1, 1]) { const cx = s * 21.5; bx("ext", 14, 9.6, 13.5, WHITE, cx, 4.2, 3.25); bx("ext", 14.4, 0.5, 13.9, WHITE2, cx, 9.25, 3.25); bx("ext", 14.2, 1.0, 0.7, STONEB, cx, -0.1, 10.05); bx("metal", 14.4, 0.14, 0.06, GOLDC, cx, 9.0, 10.22);
    for (const x of [16.6, 19.9, 23.2, 26.5]) { win(s * x, 2.5, 10.0, 1.3, 2.3, "z"); win(s * x, 6.6, 10.0, 1.3, 2.3, "z"); }
    merl(s * 14.8, s * 28.3, 9.9, 9.9, 9.5); merl(s * 28.3, s * 28.3, -3.3, 9.9, 9.5); P(Math.min(s * 14.5, s * 28.5), Math.max(s * 14.5, s * 28.5), -3.5, 10.0);
    flag(s * 27.6, 9.5, 9.6, s < 0 ? 0 : PI, 0.8); }
  // perimeter fortress walls, gate, towers
  const SW = 0xd9ccb2;
  for (const s of [-1, 1]) { bx("ext", 1, 3.2, 34.5, SW, s * 30.5, 1.0, 27.25); merl(s * 30.5, s * 30.5, 10.2, 44.3, 2.6, 0.8, 1.6, 0xcbbd9f); bx("ext", 26, 3.2, 1, SW, s * 17.5, 1.0, 45); merl(s * 4.9, s * 30.0, 45, 45, 2.6, 0.8, 1.6, 0xcbbd9f);
    bx("ext", 1.7, 5.4, 1.7, 0xcbbd9f, s * 4.4, 2.1, 45); bx("metal", 1.8, 0.12, 1.8, GOLDC, s * 4.4, 4.86, 45);
    for (const [tz, r, h] of [[45, 2.3, 7.2], [10.4, 1.8, 6.0]]) { cyl("ext", r, r + 0.15, h, 48, SW, s * 30.5, -0.6 + h / 2, tz); cyl("ext", r + 0.3, r + 0.3, 0.45, 48, 0xcbbd9f, s * 30.5, h - 0.4, tz); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; bx("ext", 0.7, 0.9, 0.5, 0xcbbd9f, s * 30.5 + Math.sin(a) * (r + 0.05), h + 0.25, tz + Math.cos(a) * (r + 0.05), a); } part("glow", new T.TorusGeometry(r + 0.32, 0.05, 6, 64), s < 0 ? 0xb6ff00 : 0xff3ea5, M4(s * 30.5, h - 0.62, tz, PI / 2)); flag(s * 30.5, h - 0.2, tz, s < 0 ? 0 : PI, 0.9); P(s * 30.5 - r, s * 30.5 + r, tz - r, tz + r); } }
  bx("ext", 10.5, 1.1, 1.8, 0xcbbd9f, 0, 5.25, 45); bx("metal", 10.6, 0.1, 1.9, GOLDC, 0, 4.72, 45);
  for (let i = 0; i <= 20; i++) { const x = -3.5 + i * 0.35; cyl("metal", 0.035, 0.035, 4.0, 8, 0x26232c, x, 1.4, 45); part("metal", new T.ConeGeometry(0.07, 0.2, 8), GOLDC, M4(x, 3.5, 45)); }
  bx("metal", 7.2, 0.1, 0.1, 0x26232c, 0, 0.3, 45); bx("metal", 7.2, 0.1, 0.1, 0x26232c, 0, 2.6, 45);
  aplane("sign", 1.0, 1.0, A, RG.gate, M4(0, 5.25, 44.09, 0, PI));
  // grounds: lawn texture, path, round plaza with a gold 41 coin fountain, hedges, trees, lamps
  { const c = cv(512, 512), x = c.getContext("2d"); x.fillStyle = "#3d7a34"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#47883c"; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(20,60,15,.22)" : "rgba(140,200,90,.16)"; x.fillRect(rnd() * 512, rnd() * 512, 1.5, 3); }
    const gt = ctex(c, 1); const ground = scene.children.find((o) => o.isMesh && o.geometry.type === "PlaneGeometry" && o.geometry.parameters.width === 120 && o.geometry.parameters.height === 80);
    if (ground) { gt.repeat.set(20, 13.3); ground.material = new T.MeshStandardMaterial({ map: gt, roughness: 0.95 }); } }
  { const c = cv(512, 512), x = c.getContext("2d"); x.fillStyle = "#e4dccb"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "rgba(120,105,80,.45)"; x.lineWidth = 3; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { x.strokeRect(k * 128 + (r % 2) * 64, r * 128, 128, 128); } for (let i = 0; i < 6000; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.08)"; x.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
    const pt = ctex(c, 1); const pm = new T.MeshStandardMaterial({ map: pt, roughness: 0.85 });
    const pg = []; const pp = (w, d, x, z) => { const q = new T.PlaneGeometry(w, d); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * d / 3); q.applyMatrix4(M4(x, -0.588, z, -PI / 2)); pg.push(q); };
    pp(5, 24.6, 0, 32.1); pp(23, 1.6, 0, 20.6); { const q = new T.CircleGeometry(6, 64); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4); q.applyMatrix4(M4(0, -0.586, 31, -PI / 2)); pg.push(q); }
    const pmsh = new T.Mesh(mergeGeometries(pg, !1), pm); scene.add(pmsh); }
  part("glow", new T.RingGeometry(5.85, 6.05, 96), 0xb6ff00, M4(0, -0.58, 31, -PI / 2));
  cyl("ext", 2.6, 2.75, 0.6, 64, 0xf2efe6, 0, -0.3, 31); cyl("metal", 2.62, 2.62, 0.06, 64, GOLDC, 0, 0.02, 31); part("glow", new T.CircleGeometry(2.4, 64), 0x3fb6d8, M4(0, -0.05, 31, -PI / 2));
  cyl("ext", 0.35, 0.45, 1.2, 32, 0xf2efe6, 0, 0.4, 31); P(-2.7, 2.7, 28.3, 33.7);

  // ---------------- fountain coin: polished 24k gold, embossed "41" (real extruded geometry), beveled border ring, reeded edge ----------------
  let COIN = null;
  {
    const parts = [];
    const addG = (geo, m) => { if (m) geo.applyMatrix4(m); if (!geo.index) geo = geo.toNonIndexed(); else geo = geo.toNonIndexed(); for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k); parts.push(geo); };
    // lathe profile (radius, axial) : field -> groove -> raised beveled border ring -> rounded lip -> edge
    const prof = [[0, 0.066], [0.9, 0.066], [0.925, 0.058], [0.945, 0.058], [0.965, 0.086], [1.07, 0.09], [1.115, 0.08], [1.14, 0.056], [1.15, 0.036]];
    const full = prof.concat(prof.slice(0, -1).reverse().map(([r, a]) => [r, -a]), [[0, -0.066]]);
    addG(new T.LatheGeometry(full.reverse().map(([r, a]) => new T.Vector2(r, a)), 128).rotateX(PI / 2)); // reversed profile: outward normals
    // reeded / milled edge: 120 fine ridges around the rim
    const NR = 120; for (let i = 0; i < NR; i++) { const a = (i / NR) * PI * 2; const b = new T.BoxGeometry(0.022, 0.03, 0.066); b.translate(0, 1.152, 0); b.rotateZ(a); parts.push(b.toNonIndexed()); }
    // embossed "41" on both faces (Bowlby One outlines, extruded with a bevel)
    const G41 = [{"hole":false,"pts":[[0.0462,-0.0495],[0.057,-0.0492],[0.0622,-0.0503],[0.0653,-0.0529],[0.0671,-0.058],[0.0676,-0.0631],[0.066,-0.0647],[0.0684,-0.1628],[0.0677,-0.1858],[0.066,-0.1995],[0.0629,-0.2041],[-0.0018,-0.2045],[-0.0008,-0.2902],[-0.0025,-0.2976],[-0.0041,-0.3],[-0.0084,-0.3023],[-0.1252,-0.3016],[-0.2152,-0.3039],[-0.2246,-0.291],[-0.2238,-0.2076],[-0.2246,-0.2025],[-0.227,-0.1983],[-0.2368,-0.1928],[-0.253,-0.1909],[-0.2726,-0.1922],[-0.2923,-0.1963],[-0.3122,-0.203],[-0.4704,-0.2057],[-0.4893,-0.203],[-0.4938,-0.201],[-0.5,-0.1952],[-0.4977,-0.0545],[-0.4903,-0.0366],[-0.4668,0.0141],[-0.4309,0.0776],[-0.292,0.2953],[-0.2877,0.2975],[-0.2747,0.2991],[-0.1181,0.3032],[-0.0084,0.3035],[-0.0018,0.3011],[-0.0045,0.0573],[-0.0042,-0.0227],[-0.002,-0.0323],[0.0016,-0.0398],[0.0065,-0.0452],[0.013,-0.0484],[0.0208,-0.0495]]},{"hole":true,"pts":[[-0.1958,-0.0132],[-0.1946,0.039],[-0.1953,0.079],[-0.1976,0.1119],[-0.2013,0.1376],[-0.2065,0.1562],[-0.2132,0.1675],[-0.2215,0.1718],[-0.2293,0.1664],[-0.2347,0.1605],[-0.3489,-0.0432],[-0.3438,-0.0538],[-0.3438,-0.0639],[-0.3352,-0.0725],[-0.2137,-0.0705],[-0.2044,-0.0649],[-0.1982,-0.0579],[-0.1964,-0.0538],[-0.1954,-0.0495]]},{"hole":false,"pts":[[0.4953,0.2591],[0.495,0.038],[0.5,-0.2945],[0.4901,-0.2995],[0.4624,-0.3032],[0.34,-0.3034],[0.2752,-0.3023],[0.2668,-0.2874],[0.2651,-0.268],[0.2698,0.0915],[0.2275,0.0652],[0.2067,0.0541],[0.1654,0.0359],[0.1451,0.0288],[0.1436,0.0294],[0.142,0.0323],[0.1416,0.0912],[0.1432,0.1942],[0.1653,0.2056],[0.19,0.2161],[0.257,0.2517],[0.2795,0.2659],[0.2977,0.2793],[0.3116,0.2919],[0.3212,0.3039],[0.4412,0.3015],[0.4942,0.3031]]}];
    const mk41 = (back) => { const outer = [], holes = []; for (const c of G41) { const sh = new T.Shape(c.pts.map(([x, y]) => new T.Vector2(x, y))); (c.hole ? holes : outer).push(sh); }
      outer[0].holes.push(...holes); const geo = new T.ExtrudeGeometry(outer, { depth: 0.034, bevelEnabled: !0, bevelThickness: 0.014, bevelSize: 0.008, bevelSegments: 3, curveSegments: 1 });
      geo.scale(1.26, 1.26, 1); if (back) { geo.rotateY(PI); geo.translate(0, 0, -0.066); } else geo.translate(0, 0, 0.066); return geo; };
    addG(mk41(!1)); addG(mk41(!0));
    const geo = mergeGeometries(parts, !1);
    // warm studio environment for the gold (small pmrem, coin only)
    const ce = cv(512, 256), cx = ce.getContext("2d");
    { const gr = cx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.32, "#fff1d2"); gr.addColorStop(0.5, "#d9a24a"); gr.addColorStop(0.62, "#6b4412"); gr.addColorStop(1, "#241403"); cx.fillStyle = gr; cx.fillRect(0, 0, 512, 256);
      cx.fillStyle = "#ffffff"; cx.fillRect(40, 18, 70, 90); cx.fillRect(300, 10, 44, 110); cx.fillStyle = "rgba(255,236,190,.85)"; cx.fillRect(170, 40, 22, 70);
      cx.fillStyle = "rgba(20,10,0,.55)"; cx.fillRect(220, 120, 60, 60); cx.fillRect(420, 110, 50, 70); }
    const ceT = new T.CanvasTexture(ce); ceT.mapping = T.EquirectangularReflectionMapping; ceT.colorSpace = T.SRGBColorSpace;
    let CENV = ENV; try { const pm = new T.PMREMGenerator(g); CENV = pm.fromEquirectangular(ceT).texture; pm.dispose(); } catch (e) {}
    const coinMat = new T.MeshPhysicalMaterial({ color: 0xf5bd3a, metalness: 1, roughness: 0.17, envMap: CENV, envMapIntensity: 1.35, clearcoat: 0.35, clearcoatRoughness: 0.08 });
    COIN = new T.Mesh(geo, coinMat); COIN.name = "compound:goldcoin"; COIN.position.set(0, 2.15, 31); scene.add(COIN);
    // subtle sparkle: two small additive glints that twinkle near the rim
    const sc = cv(64, 64), sx = sc.getContext("2d"); sx.translate(32, 32); const sg = sx.createRadialGradient(0, 0, 0, 0, 0, 30); sg.addColorStop(0, "rgba(255,255,240,1)"); sg.addColorStop(0.25, "rgba(255,236,170,.7)"); sg.addColorStop(1, "rgba(255,220,120,0)"); sx.fillStyle = sg; sx.fillRect(-32, -32, 64, 64);
    sx.fillStyle = "rgba(255,255,255,.95)"; sx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 3 : 28; sx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } sx.fill();
    const sT = new T.CanvasTexture(sc); sT.colorSpace = T.SRGBColorSpace;
    COIN.userData.sp = [[-0.98, 0.62, 0.2, 0], [0.9, -0.55, 0.2, 2.1], [0.35, 1.02, 0.18, 4.2]].map(([x, y, z, ph]) => { const m = new T.SpriteMaterial({ map: sT, blending: T.AdditiveBlending, transparent: !0, depthWrite: !1, opacity: 0 }); const sp = new T.Sprite(m); sp.position.set(x, y, z); sp.scale.setScalar(0.34); sp.userData.ph = ph; COIN.add(sp); return sp; });
  }

  for (const s of [-1, 1]) { for (const [z0, z1] of [[21.6, 25.6], [36.4, 44.0]]) { bx("ext", 0.8, 0.95, z1 - z0, GREEN, s * 3.3, -0.12, (z0 + z1) / 2); P(s * 3.3 - 0.4, s * 3.3 + 0.4, z0, z1); }
    for (const z of [23.5, 40]) { cyl("metal", 0.06, 0.08, 3.4, 16, 0x26232c, s * 4.1, 1.1, z); part("glow", new T.SphereGeometry(0.26, 24, 16), 0xfff1c9, M4(s * 4.1, 2.95, z)); }
    for (const [x, z] of [[12, 25], [21, 26], [13, 39], [22, 38], [26, 31]]) { cyl("ext", 0.18, 0.24, 1.8, 12, 0x5a3b26, s * x, 0.3, z); part("ext", new T.SphereGeometry(1.6, 20, 14), 0x2c6b2c, M4(s * x, 2.6, z, 0, 0, 0, 1, 1.15, 1)); P(s * x - 0.4, s * x + 0.4, z - 0.4, z + 0.4); } }
  aplane("sign", 7.0, 1.0, A, [0, 1536, 2048, 160], M4(0, 6.0, 16.52));
  // ================= ENTRANCE LOBBY (interior, spawn) =================
  // polished concrete floor
  const conc = (() => { const c = cv(1024, 1024), x = c.getContext("2d"); x.fillStyle = "#9a9a9e"; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 260; i++) { const r = 30 + rnd() * 160, px = rnd() * 1024, py = rnd() * 1024, gr = x.createRadialGradient(px, py, 0, px, py, r); const d = rnd() < 0.5; gr.addColorStop(0, d ? "rgba(70,70,76,.10)" : "rgba(210,210,214,.10)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    for (let i = 0; i < 20000; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.07)"; x.fillRect(rnd() * 1024, rnd() * 1024, 1.5, 1.5); } x.fillStyle = "rgba(40,40,46,.55)"; x.fillRect(0, 0, 1024, 3); x.fillRect(0, 0, 3, 1024); x.fillRect(0, 511, 1024, 2); x.fillRect(511, 0, 2, 1024); return ctex(c, 1); })();
  { const q = new T.PlaneGeometry(28, 15.7); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 3.925); const fm = new T.MeshStandardMaterial({ map: conc, roughness: 0.28, metalness: 0, envMap: ENV, envMapIntensity: 0.55 }); const f = new T.Mesh(q, fm); f.rotation.x = -PI / 2; f.position.set(0, 0.014, 8.15); f.name = "compound:lobbyFloor"; scene.add(f); }
  // tilt-up concrete wall panels (inside faces)
  const panT = (() => { const c = cv(1024, 1024), x = c.getContext("2d"); x.fillStyle = "#b9b8b4"; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 160; i++) { const r = 40 + rnd() * 180, px = rnd() * 1024, py = rnd() * 1024, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, rnd() < 0.5 ? "rgba(90,90,90,.08)" : "rgba(240,240,236,.10)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    for (let i = 0; i < 14000; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.06)"; x.fillRect(rnd() * 1024, rnd() * 1024, 1.5, 1.5); } x.fillStyle = "rgba(60,60,64,.7)"; x.fillRect(0, 0, 6, 1024); x.fillRect(0, 0, 1024, 4); x.fillStyle = "rgba(70,70,74,.55)"; for (const px of [256, 768]) for (const py of [256, 768]) { x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); } return ctex(c, 1); })();
  { const pg = []; const wp = (w, h, m) => { const q = new T.PlaneGeometry(w, h); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * h / 4); q.applyMatrix4(m); pg.push(q); };
    wp(15.7, 13, M4(-13.98, 6.5, 8.15, 0, PI / 2)); wp(15.7, 13, M4(13.98, 6.5, 8.15, 0, -PI / 2)); wp(28, 13, M4(0, 6.5, 0.31)); wp(11.5, 13, M4(-8.25, 6.5, 15.98, 0, PI)); wp(11.5, 13, M4(8.25, 6.5, 15.98, 0, PI)); wp(5, 8, M4(0, 9, 15.98, 0, PI));
    const wm = new T.MeshStandardMaterial({ map: panT, roughness: 0.88 }); const wmsh = new T.Mesh(mergeGeometries(pg, !1), wm); wmsh.name = "compound:lobbyWalls"; scene.add(wmsh); }
  // ceiling + steel structure + light strips
  bx("lob", 28, 0.1, 15.8, 0x2a2a30, 0, 12.95, 8.15);
  for (const z of [1.4, 4.0, 6.6, 9.2, 11.8, 14.4]) { bx("metal", 27.9, 0.06, 0.34, STEEL, 0, 12.3, z); bx("metal", 27.9, 0.06, 0.34, STEEL, 0, 11.7, z); bx("metal", 27.9, 0.56, 0.05, STEEL, 0, 12.0, z); for (const s of [-1, 1]) { bx("metal", 0.36, 11.7, 0.05, STEEL, s * 13.76, 5.85, z); bx("metal", 0.05, 11.7, 0.36, STEEL, s * 13.76 + s * -0.16, 5.85, z); bx("metal", 0.05, 11.7, 0.36, STEEL, s * 13.76 + s * 0.16, 5.85, z); } }
  for (const x of [-9, 0, 9]) { bx("metal", 0.3, 0.4, 15.6, STEEL, x, 12.6, 8.15); }
  for (const z of [2.7, 5.3, 7.9, 10.5, 13.1]) { bx("glow", 22, 0.06, 0.22, 0xf4f7ff, 0, 11.0, z); for (const x of [-10, 10]) cyl("metal", 0.01, 0.01, 1.6, 4, 0x222226, x, 11.8, z); }
  bx("glow", 0.05, 0.08, 15.6, 0xb6ff00, -13.95, 4.9, 8.15); bx("glow", 0.05, 0.08, 15.6, 0xb6ff00, 13.95, 4.9, 8.15); bx("glow", 27.8, 0.08, 0.05, 0xff3ea5, 0, 7.0, 0.34);
  // doors (portals) with brass frames + big readable signs
  const DOORS = [{ x: -3.8, label: "enter the arcade", tp: "lobby", tint: 0xff3ea5, r: RG.arcade }, { x: 3.8, label: "enter the trading room", tp: "trading", tint: 0xb6ff00, r: RG.trade }];
  const portalT = (() => { const c = cv(256, 512), x = c.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#cfcfcf"); gr.addColorStop(1, "#ffffff"); x.fillStyle = gr; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 14; i++) { x.fillStyle = "rgba(255,255,255," + (0.15 + rnd() * 0.25) + ")"; x.fillRect(0, i * 37, 256, 10); } const ed = x.createLinearGradient(0, 0, 256, 0); ed.addColorStop(0, "rgba(20,8,31,0)"); ed.addColorStop(0.5, "rgba(20,8,31,.55)"); ed.addColorStop(1, "rgba(20,8,31,0)"); x.fillStyle = ed; x.fillRect(0, 0, 256, 512); return ctex(c, 1); })();
  const portalM = new T.MeshBasicMaterial({ map: portalT, vertexColors: !0, toneMapped: !1 });
  const pgs = [];
  const portalAt = (x, z, ry, tint) => { const q = new T.PlaneGeometry(2.8, 4.5); q.applyMatrix4(M4(x, 2.26, z, 0, ry)); const n = q.attributes.position.count, a = new Float32Array(n * 3); _c.set(tint); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } q.setAttribute("color", new T.BufferAttribute(a, 3)); pgs.push(q); };
  for (const d of DOORS) { const x = d.x; bx("metal", 0.26, 4.9, 0.4, GOLDC, x - 1.53, 2.45, 0.42); bx("metal", 0.26, 4.9, 0.4, GOLDC, x + 1.53, 2.45, 0.42); bx("metal", 3.32, 0.3, 0.4, GOLDC, x, 4.75, 0.42); bx("lob", 3.9, 0.04, 2.2, 0x2a2730, x, 0.02, 1.4); bx("glow", 3.0, 0.03, 0.08, d.tint, x, 0.045, 2.45);
    portalAt(x, 0.33, 0, d.tint); aplane("sign", 3.4, 1.49, A, d.r, M4(x, 6.05, 0.375)); bx("metal", 3.56, 1.65, 0.06, GOLDC, x, 6.05, 0.33); P(x - 1.7, x - 1.36, 0.3, 0.62); P(x + 1.36, x + 1.7, 0.3, 0.62);
    X.push({ x, z: 1.7, r: 1.5, label: d.label, action: () => go(d.tp) }); }
  aplane("sign", 10, 2.5, A, RG.banner, M4(0, 9.4, 0.37)); bx("metal", 10.2, 2.7, 0.05, GOLDC, 0, 9.4, 0.325);
  // arcade side: exit portal back to the lobby
  portalAt(0, -0.97, PI, 0x27e1ff); aplane("sign", 3.2, 1.1, A, RG.exit, M4(0, 5.35, -0.975, 0, PI)); X.push({ x: 0, z: -2.1, r: 1.6, label: "back to the lobby", action: () => go("front") });
  const portals = new T.Mesh(mergeGeometries(pgs, !1), portalM); portals.name = "compound:portals"; scene.add(portals);
  // reception desk + logo wall (left), "why 41" wall + benches (right), planters
  bx("lob", 1.3, 1.08, 4.8, 0xf4f2ee, -10.8, 0.54, 8); bx("lob", 1.6, 0.07, 5.1, 0x15131a, -10.85, 1.115, 8); bx("glow", 0.03, 0.08, 4.7, 0xb6ff00, -10.13, 0.92, 8); bx("metal", 0.03, 0.05, 4.7, GOLDC, -10.13, 0.2, 8); P(-11.6, -10.0, 5.5, 10.5);
  aplane("sign", 6.4, 3.6, A, RG.logoWall, M4(-13.5, 4.2, 8, 0, PI / 2)); bx("metal", 0.04, 3.8, 6.6, GOLDC, -13.53, 4.2, 8);
  aplane("sign", 6.4, 3.6, A, RG.rightWall, M4(13.5, 4.2, 8, 0, -PI / 2)); bx("metal", 0.04, 3.8, 6.6, GOLDC, 13.53, 4.2, 8);
  for (const z of [5.6, 10.4]) { bx("lob", 1.0, 0.45, 2.4, 0x2b2733, 11.9, 0.32, z); bx("metal", 0.9, 0.08, 2.3, GOLDC, 11.9, 0.58, z); P(11.4, 12.4, z - 1.2, z + 1.2); }
  for (const x of [-7.4, 7.4, -12.8, 12.8]) { const z = x * x > 100 ? 14.8 : 1.3; cyl("lob", 0.55, 0.45, 0.9, 32, 0xf2efe6, x, 0.45, z); part("lob", new T.SphereGeometry(0.75, 24, 16), 0x2f6b2c, M4(x, 1.45, z, 0, 0, 0, 1, 1.25, 1)); P(x - 0.55, x + 0.55, z - 0.55, z + 0.55); }
  // ================= TRADING ROOM: marble floor, navy/brass walls, screen wall, led ticker, clocks, 41 bank section =================
  const TX0 = 15, TX1 = 38, TZ0 = -32, TZ1 = -4, TH = 4.6;
  const marble = (base, vein, sz, n, seed) => { const c = cv(sz, sz), x = c.getContext("2d"); const r2 = ((s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(seed); x.fillStyle = base; x.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 90; i++) { const r = sz * (0.05 + r2() * 0.18), px = r2() * sz, py = r2() * sz, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, r2() < 0.5 ? "rgba(255,255,255,.10)" : "rgba(120,110,100,.06)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    for (let k = 0; k < n; k++) { let px = r2() * sz, py = r2() * sz; const ang = r2() * PI, w0 = 0.6 + r2() * 2.2; const pts = [[px, py]]; for (let s = 0; s < 40; s++) { px += Math.cos(ang + (r2() - 0.5) * 1.1) * sz / 70; py += Math.sin(ang + (r2() - 0.5) * 1.1) * sz / 70; pts.push([px, py]); } x.strokeStyle = vein; x.lineJoin = x.lineCap = "round"; for (const [a, lw] of [[0.05, 7], [0.08, 3], [0.12 + r2() * 0.12, 1]]) { x.globalAlpha = a; x.lineWidth = w0 * lw * sz / 1024; x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.stroke(); } }
    x.globalAlpha = 1; for (let i = 0; i < sz * 12; i++) { x.fillStyle = r2() < 0.5 ? "rgba(0,0,0,.035)" : "rgba(255,255,255,.05)"; x.fillRect(r2() * sz, r2() * sz, 1.5, 1.5); } return c; };
  const mc = marble("#efe9de", "#8e8a86", 2048, 70, 4141); { const x = mc.getContext("2d"); x.fillStyle = "rgba(150,140,128,.55)"; x.fillRect(0, 0, 2048, 3); x.fillRect(0, 0, 3, 2048); x.fillRect(0, 1023, 2048, 2); x.fillRect(1023, 0, 2, 2048); }
  const mT = ctex(mc, 1); mT.repeat.set((TX1 - TX0) / 4, (TZ1 - TZ0) / 4);
  const floorM = new T.MeshStandardMaterial({ map: mT, roughness: 0.16, metalness: 0, envMap: ENV, envMapIntensity: 0.7 });
  { const q = new T.PlaneGeometry(TX1 - TX0, TZ1 - TZ0); const f = new T.Mesh(q, floorM); f.rotation.x = -PI / 2; f.position.set((TX0 + TX1) / 2, 0.014, (TZ0 + TZ1) / 2); f.name = "compound:marble"; scene.add(f); }
  scene.children.forEach((o) => { const p = o.geometry && o.geometry.parameters; if (o.isMesh && p && !(o.name || "").startsWith("compound") && o.geometry.type === "PlaneGeometry" && Math.abs(p.width - 23) < 0.01 && Math.abs(p.height - 28) < 0.01 && o.position.y < 0.05) o.visible = !1; });
  const gT = ctex(marble("#15392b", "#cfe3d6", 1024, 46, 77), 1);
  const inlayM = new T.MeshStandardMaterial({ map: gT, roughness: 0.18, envMap: ENV, envMapIntensity: 0.8 });
  { const pg = []; const st = (w, d, x, z) => { const q = new T.PlaneGeometry(w, d); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * d / 2); q.applyMatrix4(M4(x, 0.018, z, -PI / 2)); pg.push(q); };
    st(TX1 - TX0 - 0.6, 0.45, (TX0 + TX1) / 2, TZ0 + 0.55); st(0.45, TZ1 - TZ0 - 1.0, TX1 - 0.55, (TZ0 + TZ1) / 2); st(0.45, TZ1 - TZ0 - 1.0, TX0 + 1.05, (TZ0 + TZ1) / 2); st(TX1 - TX0 - 0.6, 0.6, (TX0 + TX1) / 2, -8.25);
    const g2 = new T.Mesh(mergeGeometries(pg, !1), inlayM); g2.name = "compound:inlay"; scene.add(g2);
    const brassStrip = []; for (const z of [-8.58, -7.92]) { const q = new T.PlaneGeometry(TX1 - TX0 - 0.6, 0.05); q.applyMatrix4(M4((TX0 + TX1) / 2, 0.02, z, -PI / 2)); part("metal", q, GOLDC, new T.Matrix4()); } }
  // gold 41 inlay disc (center aisle)
  { const c = cv(1024, 1024), x = c.getContext("2d"); x.clearRect(0, 0, 1024, 1024); x.beginPath(); x.arc(512, 512, 500, 0, 7); x.fillStyle = "#15392b"; x.fill(); x.lineWidth = 34; x.strokeStyle = "#e3bd5a"; x.stroke(); x.beginPath(); x.arc(512, 512, 420, 0, 7); x.lineWidth = 8; x.stroke(); fit(x, "41", 512, 548, 640, 520, BOWL, "#e8c463", { stroke: "#7a5a17", sw: 16 });
    const t = ctex(c); const m = new T.MeshStandardMaterial({ map: t, transparent: !0, alphaTest: 0.5, roughness: 0.25, metalness: 0.55, envMap: ENV, envMapIntensity: 1 }); const qg = new T.PlaneGeometry(2.6, 2.6); const q = new T.Mesh(qg, m); q.rotation.x = -PI / 2; q.rotateOnWorldAxis(new T.Vector3(0, 1, 0), PI / 2); q.position.set(25.5, 0.02, -19.0); q.name = "compound:41inlay"; scene.add(q); }
  // navy + brass panelling on the trading walls (swap the wallpaper on the dress groups of this room)
  { const c = cv(1024, 1024), x = c.getContext("2d"); x.fillStyle = "#121a2e"; x.fillRect(0, 0, 1024, 1024); for (const px of [0, 512]) { const gr = x.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#1b2744"); gr.addColorStop(1, "#111a30"); x.fillStyle = gr; x.fillRect(px + 34, 34, 444, 956); x.strokeStyle = "#c9a24a"; x.lineWidth = 7; x.strokeRect(px + 50, 50, 412, 924); x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = 10; x.strokeRect(px + 34, 34, 444, 956); x.strokeStyle = "rgba(255,255,255,.06)"; x.lineWidth = 2; x.strokeRect(px + 62, 62, 388, 900); }
    for (let i = 0; i < 6000; i++) { x.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.03)"; x.fillRect(rnd() * 1024, rnd() * 1024, 1.5, 1.5); }
    const nt = ctex(c, 1); let n = 0;
    scene.children.forEach((o) => { if (!o.isGroup || o.position.x < 15.3 || o.position.x > 38.2 || o.position.z > -3.8 || o.position.z < -32.2) return; const p0 = o.children[0]; if (p0 && p0.isMesh && p0.material && p0.material.map && p0.geometry.type === "PlaneGeometry") { p0.material = new T.MeshLambertMaterial({ map: nt, emissive: 0x0a1020, emissiveMap: nt, emissiveIntensity: 0.6 }); n++; } });
    window.__compoundWalls = n; }
  // remove the old sconces / logo on the back (Z0) wall where the screen wall goes
  scene.children.slice().forEach((o) => { if (o.name && o.name.startsWith("compound")) return; if ((o.isGroup || o.isMesh || o.isSprite) && !o.isInstancedMesh && o.position.z > TZ0 - 0.01 && o.position.z < TZ0 + 0.6 && o.position.x > 16.2 && o.position.x < 36.8 && o.position.y > 1.3 && o.position.y < 4.0) scene.remove(o); });
  // screen wall: 2 x (2048x512) canvases, 8 chart screens each
  const SY = ["$41", "SOL", "BTC", "ETH", "JUP", "BONK", "GOLD", "WIF"];
  const series = {}; for (const s of SY) { let v = 100; series[s] = []; for (let i = 0; i < 46; i++) { const o = v; v *= 1 + (rnd() - 0.48) * 0.04; const hi = Math.max(o, v) * (1 + rnd() * 0.012), lo = Math.min(o, v) * (1 - rnd() * 0.012); series[s].push({ o, c: v, h: hi, l: lo }); } }
  const step = (s) => { const d = series[s], last = d[d.length - 1], o = last.c, v = o * (1 + (Math.random() - 0.48) * 0.035); d.push({ o, c: v, h: Math.max(o, v) * (1 + Math.random() * 0.01), l: Math.min(o, v) * (1 - Math.random() * 0.01) }); d.shift(); };
  const screens = [0, 1].map(() => { const c = cv(2048, 512); return { c, x: c.getContext("2d"), t: null }; });
  const drawScreen = (x, X0, Y0, W, Hh, s) => { x.fillStyle = "#070a10"; x.fillRect(X0, Y0, W, Hh); x.fillStyle = "#0d1422"; x.fillRect(X0 + 6, Y0 + 6, W - 12, 44); fit(x, s + " / 41", X0 + 18, Y0 + 28, 200, 26, MONO, LIME, { w: 700, align: "left" }); const d = series[s], l = d[d.length - 1].c, ch = (l / d[0].o - 1) * 100; fit(x, (ch >= 0 ? "▲ " : "▼ ") + Math.abs(ch).toFixed(2) + "%", X0 + W - 18, Y0 + 28, 200, 26, MONO, ch >= 0 ? "#2ee59d" : "#ff4d6d", { w: 700, align: "right" });
    const lo = Math.min(...d.map((k) => k.l)), hi = Math.max(...d.map((k) => k.h)), cy0 = Y0 + 62, ch2 = Hh - 80, sy = (v) => cy0 + ch2 - ((v - lo) / (hi - lo || 1)) * ch2, bw = (W - 30) / d.length;
    x.strokeStyle = "rgba(255,255,255,.07)"; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(X0 + 12, cy0 + (ch2 * i) / 4); x.lineTo(X0 + W - 12, cy0 + (ch2 * i) / 4); x.stroke(); }
    d.forEach((k, i) => { const up = k.c >= k.o, col = up ? "#2ee59d" : "#ff4d6d", cx = X0 + 15 + i * bw + bw / 2; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, sy(k.h)); x.lineTo(cx, sy(k.l)); x.stroke(); x.fillStyle = col; const y1 = sy(Math.max(k.o, k.c)), y2 = sy(Math.min(k.o, k.c)); x.fillRect(cx - bw * 0.32, y1, bw * 0.64, Math.max(2, y2 - y1)); });
    x.strokeStyle = "#1e2a40"; x.lineWidth = 6; x.strokeRect(X0 + 3, Y0 + 3, W - 6, Hh - 6); };
  const drawWall = (k) => { const S = screens[k]; for (let i = 0; i < 8; i++) drawScreen(S.x, (i % 4) * 512, Math.floor(i / 4) * 256, 512, 256, SY[(i + k * 3) % SY.length]); if (S.t) S.t.needsUpdate = !0; };
  screens.forEach((S, k) => { drawWall(k); S.t = ctex(S.c); });
  for (const [k, cx] of [[0, 21.4], [1, 31.6]]) { const m = new T.Mesh(new T.PlaneGeometry(9.6, 2.4), new T.MeshBasicMaterial({ map: screens[k].t, toneMapped: !1 })); m.position.set(cx, 2.65, TZ0 + 0.145); m.name = "compound:screens" + k; scene.add(m); bx("trd", 9.84, 2.64, 0.1, 0x0b0d12, cx, 2.65, TZ0 + 0.09); bx("metal", 9.98, 0.05, 0.12, GOLDC, cx, 3.99, TZ0 + 0.1); bx("metal", 9.98, 0.05, 0.12, GOLDC, cx, 1.31, TZ0 + 0.1); bx("trd", 0.06, 2.4, 0.04, 0x050608, cx, 2.65, TZ0 + 0.15); bx("trd", 9.6, 0.04, 0.04, 0x050608, cx, 2.65, TZ0 + 0.15); for (const qx of [-2.4, 2.4]) bx("trd", 0.04, 2.4, 0.04, 0x050608, cx + qx, 2.65, TZ0 + 0.15); }
  // led ticker ring (decorative, made-up numbers)
  const tk = { c: cv(2048, 64) }; tk.x = tk.c.getContext("2d"); const tv = { "$41": 0.0041, SOL: 141.0, BTC: 41041, ETH: 4141, JUP: 0.41, BONK: 0.0000141, GOLD: 4100, WIF: 1.41 };
  const fmtv = (v) => (v >= 1000 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toPrecision(3));
  const drawTk = () => { const x = tk.x; x.fillStyle = "#050307"; x.fillRect(0, 0, 2048, 64); x.font = '700 40px ' + MONO; x.textBaseline = "middle"; let px = 12; for (const s of Object.keys(tv)) { const ch = (Math.random() - 0.45) * 4.1; tv[s] *= 1 + ch / 400; x.fillStyle = "#ffb82b"; x.fillText(s, px, 34); px += x.measureText(s).width + 14; x.fillStyle = "#fff3d6"; const vs = fmtv(tv[s]); x.fillText(vs, px, 34); px += x.measureText(vs).width + 14; x.fillStyle = ch >= 0 ? "#2ee59d" : "#ff4d6d"; const cs = (ch >= 0 ? "▲" : "▼") + Math.abs(ch).toFixed(2) + "%"; x.fillText(cs, px, 34); px += x.measureText(cs).width + 34; if (px > 2000) break; } x.fillStyle = "rgba(0,0,0,.35)"; for (let yy = 0; yy < 64; yy += 4) x.fillRect(0, yy, 2048, 1); for (let xx = 0; xx < 2048; xx += 4) x.fillRect(xx, 0, 1, 64); if (tk.t) tk.t.needsUpdate = !0; };
  drawTk(); tk.t = ctex(tk.c, 1);
  { const pg = []; const run = (len, m) => { const q = new T.PlaneGeometry(len, 0.26); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 8.3); q.applyMatrix4(m); pg.push(q); };
    run(TX1 - TX0 - 0.6, M4((TX0 + TX1) / 2, 4.12, TZ0 + 0.2)); run(TX1 - TX0 - 0.6, M4((TX0 + TX1) / 2, 4.12, TZ1 - 0.36, 0, PI)); run(10.6, M4(15.66, 4.12, -9.8, 0, PI / 2)); run(12.4, M4(15.66, 4.12, -25.3, 0, PI / 2));
    const m = new T.Mesh(mergeGeometries(pg, !1), new T.MeshBasicMaterial({ map: tk.t, toneMapped: !1 })); m.name = "compound:ticker"; scene.add(m);
    bx("trd", TX1 - TX0 - 0.5, 0.34, 0.06, 0x08070b, (TX0 + TX1) / 2, 4.12, TZ0 + 0.16); bx("trd", TX1 - TX0 - 0.5, 0.34, 0.06, 0x08070b, (TX0 + TX1) / 2, 4.12, TZ1 - 0.32); bx("trd", 0.06, 0.34, 10.7, 0x08070b, 15.62, 4.12, -9.8); bx("trd", 0.06, 0.34, 12.5, 0x08070b, 15.62, 4.12, -25.3); }
  // world clocks (NY, London, Tokyo) on the doorway wall
  const ck = { c: cv(1024, 256) }; ck.x = ck.c.getContext("2d"); let lastSec = -1;
  const drawCk = () => { const x = ck.x; x.fillStyle = "#0b0d12"; x.fillRect(0, 0, 1024, 256); x.strokeStyle = "#c9a24a"; x.lineWidth = 6; x.strokeRect(6, 6, 1012, 244); const Z = [["NEW YORK", "America/New_York"], ["LONDON", "Europe/London"], ["TOKYO", "Asia/Tokyo"]]; const now = new Date();
    Z.forEach(([n, tz], i) => { const cx = 170 + i * 342; let t = "--:--"; try { t = now.toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit" }); } catch (e) {} fit(x, n, cx, 62, 300, 34, MONO, "#c9a24a", { w: 700 }); fit(x, t, cx, 150, 320, 72, MONO, "#ffb82b", { w: 700, glow: "rgba(255,184,43,.5)" }); if (i) { x.fillStyle = "#2a2a34"; x.fillRect(cx - 171, 30, 3, 196); } }); if (ck.t) ck.t.needsUpdate = !0; };
  drawCk(); ck.t = ctex(ck.c);
  { const m = new T.Mesh(new T.PlaneGeometry(3.6, 0.9), new T.MeshBasicMaterial({ map: ck.t, toneMapped: !1 })); m.position.set(15.58, 3.05, -12.6); m.rotation.y = PI / 2; m.name = "compound:clocks"; scene.add(m); bx("metal", 0.04, 1.0, 3.72, GOLDC, 15.54, 3.05, -12.6); }
  // 41 bank section: low brass railing with an arched opening + sign
  const BA = { w: 1024, h: 512, c: cv(1024, 512) }; const bxx = BA.c.getContext("2d");
  { bxx.fillStyle = "#0e2a1f"; bxx.fillRect(0, 0, 1024, 256); bxx.strokeStyle = "#e3bd5a"; bxx.lineWidth = 10; bxx.strokeRect(12, 12, 1000, 232); bxx.lineWidth = 3; bxx.strokeRect(28, 28, 968, 200); fit(bxx, "41 BANK", 512, 112, 900, 120, BOWL, "#f6d36b", { glow: "rgba(246,211,107,.35)" }); fit(bxx, "tellers · lend · borrow · atm", 512, 196, 860, 38, MONO, "#e8f5ec", { w: 700 });
    bxx.fillStyle = "#0e2a1f"; bxx.fillRect(0, 256, 1024, 256); fit(bxx, "41 BANK", 512, 384, 900, 140, BOWL, "#f6d36b"); }
  const bankT = ctex(BA.c); const bankM = new T.MeshBasicMaterial({ map: bankT, toneMapped: !1, side: T.DoubleSide });
  const RZ = -8.25, OX0 = 24.0, OX1 = 29.0;
  const rail = (x0, x1) => { const n = Math.max(1, Math.round((x1 - x0) / 1.15)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; cyl("metal", 0.04, 0.05, 1.0, 16, GOLDC, x, 0.5, RZ); part("metal", new T.SphereGeometry(0.075, 16, 12), GOLDC, M4(x, 1.05, RZ)); }
    cyl("metal", 0.035, 0.035, x1 - x0, 24, GOLDC, (x0 + x1) / 2, 0.98, RZ, 0, 0, PI / 2); cyl("metal", 0.02, 0.02, x1 - x0, 12, GOLDC, (x0 + x1) / 2, 0.5, RZ, 0, 0, PI / 2); P(x0, x1, RZ - 0.1, RZ + 0.1); };
  rail(TX0 + 1.3, OX0 - 0.2); rail(OX1 + 0.2, TX1 - 0.5);
  for (const x of [OX0, OX1]) { bx("metal", 0.34, 3.4, 0.34, GOLDC, x, 1.7, RZ); bx("trd", 0.5, 0.2, 0.5, 0x15392b, x, 0.1, RZ); P(x - 0.2, x + 0.2, RZ - 0.2, RZ + 0.2); }
  bx("trd", OX1 - OX0 + 0.6, 0.98, 0.36, 0x15392b, (OX0 + OX1) / 2, 3.89, RZ); bx("metal", OX1 - OX0 + 0.7, 0.05, 0.4, GOLDC, (OX0 + OX1) / 2, 3.4, RZ); bx("metal", OX1 - OX0 + 0.7, 0.05, 0.4, GOLDC, (OX0 + OX1) / 2, 4.38, RZ);
  { const q = new T.PlaneGeometry(3.6, 0.9); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + uv.getY(i) * 0.5); const m = new T.Mesh(q, bankM); m.position.set((OX0 + OX1) / 2, 3.89, RZ - 0.185); m.rotation.y = PI; m.name = "compound:bankSign"; scene.add(m);
    const q2 = new T.PlaneGeometry(3.6, 0.9); const uv2 = q2.attributes.uv; for (let i = 0; i < uv2.count; i++) uv2.setY(i, uv2.getY(i) * 0.5); const m2 = new T.Mesh(q2, bankM); m2.position.set((OX0 + OX1) / 2, 3.89, RZ + 0.185); scene.add(m2); }
  // ---- seal the doorway in the west wall (z -18.7..-15.3) with navy panelling + brass trim, and a "back to the lobby" portal on it ----
  { const c = cv(512, 1024), x = c.getContext("2d"); x.fillStyle = "#121a2e"; x.fillRect(0, 0, 512, 1024); for (const py of [0, 512]) { const gr = x.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#1b2744"); gr.addColorStop(1, "#111a30"); x.fillStyle = gr; x.fillRect(30, py + 30, 452, 452); x.strokeStyle = "#c9a24a"; x.lineWidth = 7; x.strokeRect(46, py + 46, 420, 420); }
    const nt2 = ctex(c, 1); nt2.repeat.set(1, 1);
    const DZ0 = -18.75, DZ1 = -15.25, DX = 15.56;
    const q = new T.PlaneGeometry(DZ1 - DZ0, TH); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 1.0);
    const m = new T.Mesh(q, new T.MeshLambertMaterial({ map: nt2, emissive: 0x0a1020, emissiveMap: nt2, emissiveIntensity: 0.6 })); m.position.set(DX, TH / 2, (DZ0 + DZ1) / 2); m.rotation.y = PI / 2; m.name = "compound:doorSeal"; scene.add(m);
    for (const z of [DZ0, DZ1]) bx("metal", 0.1, TH, 0.14, GOLDC, DX + 0.02, TH / 2, z);
    bx("metal", 0.1, 0.16, DZ1 - DZ0 + 0.14, GOLDC, DX + 0.02, 0.08, (DZ0 + DZ1) / 2); bx("metal", 0.1, 0.12, DZ1 - DZ0 + 0.14, GOLDC, DX + 0.02, TH - 0.06, (DZ0 + DZ1) / 2);
    P(14.8, DX + 0.15, DZ0, DZ1);
    // small exit portal on the sealed wall
    const pq = new T.PlaneGeometry(1.9, 3.1); pq.applyMatrix4(M4(DX + 0.06, 1.56, -17.0, 0, PI / 2)); const pn = pq.attributes.position.count, pa = new Float32Array(pn * 3); _c.set(0x27e1ff); for (let i = 0; i < pn; i++) { pa[i * 3] = _c.r; pa[i * 3 + 1] = _c.g; pa[i * 3 + 2] = _c.b; } pq.setAttribute("color", new T.BufferAttribute(pa, 3));
    const pm2 = new T.Mesh(pq, portalM); pm2.name = "compound:tradeExitPortal"; scene.add(pm2);
    for (const z of [-18.02, -15.98]) bx("metal", 0.12, 3.3, 0.16, GOLDC, DX + 0.08, 1.65, z);
    bx("metal", 0.12, 0.18, 2.2, GOLDC, DX + 0.08, 3.2, -17.0);
    aplane("sign", 2.3, 0.79, A, RG.exit, M4(DX + 0.07, 3.85, -17.0, 0, PI / 2));
    X.push({ x: DX + 1.2, z: -17.0, r: 1.7, label: "back to the lobby", action: () => go("front") });
  }
  // flush merged meshes
  flush("ext", mats.stone, "compound:ext"); flush("lob", mats.stone, "compound:lobby"); flush("trd", mats.stone, "compound:trade"); flush("metal", mats.metal, "compound:metal"); flush("glow", mats.glow, "compound:glow"); flush("sign", signM, "compound:signs");
  // ---------------- ground height: lobby + portico at y=0, steps down to the lawn (-0.6) ----------------
  const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  window.__gy = (x, z) => { if (z <= 0) return 0; const ax2 = Math.abs(x); if (ax2 <= 14.5 && z <= 16.5) return 0; if (ax2 < 11.1 && z <= 20.4) { let s = 0; for (let i = 0; i < 3; i++) s += ss((18.4 + i * 0.7 - z) / 0.24 + 0.5); return -H + (H / 3) * s; } return -H; };
  // ---------------- portals: walk in (or tap "play") to travel ----------------
  const TP = { lobby: [0, -3, 0, 0.05], trading: [17.4, -17, -PI / 2, 0.05], front: [0, 3.2, PI, 0.05] };
  const fade = document.createElement("div"); fade.style.cssText = "position:fixed;inset:0;background:#0b0614;opacity:0;pointer-events:none;transition:opacity .18s ease;z-index:25"; document.body.appendChild(fade);
  let cool = 0;
  function go(k) { const t = TP[k]; if (!t || performance.now() < cool) return; cool = performance.now() + 1200; fade.style.opacity = "1"; pl.x = t[0]; pl.z = t[1]; pl.yaw = t[2]; pl.pitch = t[3]; pl.vy = t[2]; pl.vp = t[3]; pl.vx = 0; pl.vz = 0; setTimeout(() => (fade.style.opacity = "0"), 200); const nm = { lobby: "the arcade", trading: "the trading room", front: "the lobby" }[k]; L.Ae && L.Ae(nm); }
  window.__compound = { go, TP };
  let last = 0, acc = 0, acc2 = 0, wi = 0;
  const cam = L.j;
  be.push(() => { const mo = window.__mp && window.__mp.others; if (!mo) return; mo.forEach((o) => { const s = o && o.tagS; if (!s) return; const d = Math.hypot(o.g.position.x - cam.position.x, o.g.position.z - cam.position.z); const op = 0.88 * Math.max(0, Math.min(1, (28 - d) / 12)); s.material.opacity = op; s.visible = op > 0.02; }); });
  be.push((t) => { if (!COIN) return; COIN.rotation.y = 0.24 * Math.sin(t * 0.3); /* gentle sway (+-14 deg) so the 41 stays readable */ COIN.position.y = 2.17 + Math.sin(t * 1.1) * 0.035; for (const sp of COIN.userData.sp) { const k = Math.pow(Math.max(0, Math.sin(t * 1.7 + sp.userData.ph)), 6); sp.material.opacity = 0.9 * k; sp.scale.setScalar(0.18 + 0.3 * k); } });
  be.push((t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; portalT.offset.y = (portalT.offset.y - dt * 0.35) % 1; tk.t.offset.x = (tk.t.offset.x + dt * 0.07) % 1;
    if (!window.__gameOn) { if (pl.z > 0 && pl.z < 1.12) { for (const d of DOORS) if (Math.abs(pl.x - d.x) < 1.3) go(d.tp); } else if (pl.z < 0 && pl.z > -1.4 && Math.abs(pl.x) < 2.7) go("front"); } if (!window.__gameOn && pl.x > 15.5 && pl.x < 16.75 && Math.abs(pl.z + 17.0) < 0.95) go("front");
    const near = pl.x > 14 && pl.z < -3 && pl.z > -33; if (!near) return; acc += dt; acc2 += dt; const s = Math.floor(Date.now() / 1000); if (s !== lastSec) { lastSec = s; drawCk(); } if (acc > 2.5) { acc = 0; for (const s2 of SY) step(s2); drawWall(wi % 2); wi++; } if (acc2 > 3.2) { acc2 = 0; drawTk(); } });
  window.__compoundReady = !0;
}
