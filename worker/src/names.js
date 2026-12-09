// Server copy of the lobby's username rules (3-16 chars, a-z 0-9 _, blocklists).
const r13 = t => t.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 97 + 13) % 26 + 97));
const BAD = ["shpx","funt","fuvg","ovgpu","phag","avtt","snt","ergneq","jubar","fyhg","encr","anmv","uvgyre","cnxv","xvxr","fcvp","puvax","genaal","qlxr","cebfgvghgr","chffl","nffubyr","pbpx","gjng","jnaxre","cravf","intvan"].map(r13);
const BADC = ["niger","niga","fagot"];
const RES = ["dev","devs","developer","admin","administrator","mod","mods","moderator","staff","team","owner","founder","ceo","official","support","system","bot","bvo","parce","elparce","fortyone","the41","host","sysop","gm","help"];
const RESS = ["admin","moderator","official","staff","support","fortyone","sysop","developer"];
const M1 = {0:"o",1:"i",3:"e",4:"a",5:"s",$:"s","@":"a","!":"i","|":"i",7:"t"}, M2 = {...M1, 1:"l","|":"l"};
const sub = (t, M) => t.toLowerCase().replace(/[01345$@!|7]/g, c => M[c]).replace(/_/g, "");
export function nameOk(v) {
  if (typeof v !== "string") return false; v = v.trim();
  if (v.length < 3 || v.length > 16 || !/^[A-Za-z0-9_]+$/.test(v)) return false;
  const q1 = sub(v, M1), q2 = sub(v, M2), n1 = q1.replace(/(.)\1+/g, "$1"), n2 = q2.replace(/(.)\1+/g, "$1");
  const raw = v.toLowerCase().replace(/[^a-z]/g, ""), base = raw.replace(/(.)\1+/g, "$1");
  if (BAD.some(w => q1.includes(w) || q2.includes(w)) || BADC.some(w => n1.includes(w) || n2.includes(w))) return false;
  if (RES.includes(raw) || RES.includes(base) || RES.includes(n1) || RES.includes(n2) || RESS.some(w => n1.includes(w) || n2.includes(w) || raw.includes(w))) return false;
  return true;
}
export const CHARS = ["male-casual","female-casual","male-suit","female-suit","female-formal","male-worker","male-punk","female-witch","male-spacesuit"];
export const TINTS = ["none","purple","pink","lime"];
