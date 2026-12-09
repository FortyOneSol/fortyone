// Drop-in visitor ping for the main site (fortyone.space.fast home page). Same anonymous id as the lobby.
// <script type="module" src="/track.js"><\/script>   (set window.F41_MP_URL to the worker URL first, or edit SERVER)
const SERVER = (window.F41_MP_URL || "https://fortyone-lobby.fortyone.workers.dev").replace(/\/$/, "");
try {
  const day = new Date().toISOString().slice(0, 10); let vid = localStorage.getItem("f41v.id");
  if (!/^[a-z0-9]{16,32}$/.test(vid || "")) { const b = new Uint8Array(20); crypto.getRandomValues(b); vid = [...b].map(x => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join(""); localStorage.setItem("f41v.id", vid); }
  const d = JSON.parse(localStorage.getItem("f41v.d") || "{}"); if (d.day !== day) { d.day = day; d.f = 0; }
  if (!(d.f & 1)) { d.f |= 1; localStorage.setItem("f41v.d", JSON.stringify(d)); fetch(SERVER + "/v", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ vid, e: "load" }), keepalive: true }).catch(() => {}); }
} catch {}
