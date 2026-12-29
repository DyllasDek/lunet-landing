// ─── time ──────────────────────────────────────────────────────────────────
// The passages move only the cloth: it turns, opens, closes, goes from one thing to the next. What happens on a screen has its own time: it begins
// when the page has come to its stop, goes at its own pace to the end and stays so.
// A beat: how long it lasts in seconds, and from which place of its thing it begins. Where a thing goes by before the eyes (the wall, the plan), way says how long.
const HUSH = 0.45, EASY = 1.6; // seconds given to look round before anything happens; how many times slower everything goes than it was first written
const beatsOf = (L) => L.beats || (L.beats = (THINGS[L.name].beats || []).map((b) => ({ from: 0, ...b, t: 0, on: false })));
const visible = (L) => now.act === L.act && now.q > 0.42 && (now.i === L.i || now.g > 0 && now.j === L.i);
const went = (L) => THINGS[L.name].way ? L.gone || 0 : 0.5;
const place_ = () => walk.leg.a + walk.t * (walk.leg.b - walk.leg.a); // on the whole way: a whole number is a stop
// While something happens on a screen a gesture further does not turn the page, it only brings the thing to its end quickly: nobody is carried away by a chance touch.
const HURRY = 6; let hurried = false, haste = 1, played = false;
function playing() { const L = !walk.plan && !calm && S.things[walk.to - 1]; return !!L && (!!THINGS[L.name].way && (L.gone || 0) < 1 || beatsOf(L).some((b) => b.t < b.len)); }
function tellPlay() { const on = playing(); if (!on) hurried = false; if (on !== played) { played = on; post({ k: 'igra', on }); } }
function pass(dt) { // returns whether anything still goes on
  haste = hurried ? Math.min(HURRY, haste + dt * 20) : 1; const own = walk.plan ? -1 : walk.to - 1, plain = dt;
  let going = false; const stands = !walk.plan || walk.plan.left < 0.08;
  for (const L of S.things) {
    dt = L.n === own ? plain * haste : plain; const seen = visible(L), here = seen && now.i === L.i && !now.g || walk.to === L.n + 1 && seen, way = THINGS[L.name].way;
    if (way) { const was = L.gone || 0; L.gone = !seen ? 0 : calm ? 1 : here && stands || was > 0 ? Math.min(1, was + dt / way / EASY) : 0; if (L.gone !== was) going = true; if (L.i === now.i && L.act === now.act) now.st = L.gone; }
    for (const b of beatsOf(L)) {
      if (!seen) { b.on = !!b.kept && place_() > L.n + 1; b.t = b.on ? b.len : 0; b.hush = 0; continue; } // seen anew, it begins anew; what is kept is whole when one comes back to it from below
      if (calm) { b.t = here ? b.len : 0; continue; }
      if (!b.on && here && (stands || b.early !== undefined && now.g > b.early) && went(L) >= b.from) b.on = true;
      if (b.on && !b.t && b.early === undefined && !way && (b.hush = (b.hush || 0) + dt) < HUSH) { going = true; continue; }
      const was = b.t; if (b.on) b.t = Math.min(b.len, b.t + dt / (b.easy || EASY) * (b.kept && walk.plan && walk.from === L.n + 1 ? 6 : 1)); if (b.t !== was || b.on && b.t < b.len) going = true; // the cloak closes over it whole
    }
  }
  return going;
}
function setTime(sec) { for (const L of S.things) { const seen = visible(L) && now.i === L.i, way = THINGS[L.name].way; if (way) { L.gone = !seen ? 0 : sec === undefined ? 1 : Math.min(1, sec / way); if (seen) now.st = L.gone; } for (const b of beatsOf(L)) { b.on = seen; b.t = !seen ? 0 : sec === undefined ? b.len : clamp(sec - (way || 0) * b.from, 0, b.len); } } } // for a look at one moment
const time = (L, i = 0) => beatsOf(L)[i].t;

// The curves of the product, by their names there
const bezier = (x1, y1, x2, y2) => { const f = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3; return (t) => { if (t <= 0) return 0; if (t >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < t) lo = m; else hi = m; } return f(y1, y2, (lo + hi) / 2); }; };
const OUT = bezier(0.2, 0.8, 0.2, 1), INOUT = bezier(0.5, 0, 0.2, 1), SWING = bezier(0.3, 0, 0.4, 1), NEAR = bezier(0.5, 0, 0.5, 1), FLY = bezier(0.3, 0.7, 0.2, 1);
const out3 = (k) => 1 - (1 - k) ** 3, backOut = (k, s = 1.3) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// Values that go from mark to mark: [when, value, curve of the way here]
function along(t, marks) { let v = marks[0][1]; for (let i = 1; i < marks.length; i++) { const [b, to, ease] = marks[i], a = marks[i - 1][0]; if (t <= a) break; const from = marks[i - 1][1]; v = lerp(from, to, (ease || ((x) => x))(part(t, a, b))); } return v; }

// ─── signs of the product's own typefaces, as outlines ─────────────────────
const glyphs = {};
function sign(set, ch) { const k = set + ch; if (!glyphs[k]) { const g = DATA.znaki[set][ch]; glyphs[k] = { w: g[0] / 1000, p: new Path2D(g[1]) }; } return glyphs[k]; }
const wideOf = (set, s, size) => [...s].reduce((n, ch) => n + (ch === '→' ? 1 : sign(set, ch).w) * size, 0);
function figures(set, s, x, y, size, colour, centre = true) { // the middle of the line of digits, or its left end, on the base line
  let at = centre ? x - wideOf(set, s, size) / 2 : x; ctx.fillStyle = colour;
  for (const ch of s) { if (ch === '→') { arrow(at + size * 0.5, y - size * 0.33, size * 0.62, colour); at += size; continue; } const g = sign(set, ch); ctx.save(); ctx.translate(at, y); ctx.scale(size / 1000, size / 1000); ctx.fill(g.p); ctx.restore(); at += g.w * size; }
}
function arrow(x, y, l, colour) { ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = l * 0.11; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - l / 2, y); ctx.lineTo(x + l / 2, y); ctx.moveTo(x + l * 0.18, y - l * 0.32); ctx.lineTo(x + l / 2, y); ctx.lineTo(x + l * 0.18, y + l * 0.32); ctx.stroke(); ctx.restore(); }
function text(s, x, y, size, weight, colour, align = 'left') { ctx.font = `${weight} ${size}px Onest, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = colour; ctx.fillText(s, x, y); ctx.textAlign = 'left'; }
const INK = { text: '#ECEEF1', text2: '#A1A8B4', surface: '#15181D', surface2: '#1B1F26', surface3: '#242932', edge: '#373E4A', accent: '#FF6A3D', good: '#4CC98A', warn: '#F2B544', on: '#1A0B05' };
