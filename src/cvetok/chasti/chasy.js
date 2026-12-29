// ─── time ──────────────────────────────────────────────────────────────────
// The scroll moves only the cloth: it turns, opens, closes, goes from one thing to the next. What happens on a screen has its own time: it begins
// when the thing stands open before the eyes, goes at its own pace to the end and stays so. The finger neither hurries nor holds it.
// A beat: how long it lasts in seconds, from which place of its thing (st) it may begin, and from which it goes back (only where it would otherwise be seen ended too soon).
const beatsOf = (L) => L.beats || (L.beats = (THINGS[L.name].beats || []).map((b) => ({ from: 0, back: -1, ...b, t: 0, on: false })));
const visible = (L) => now.act === L.act && now.q > 0.42 && (now.i === L.i || now.g > 0 && now.j === L.i);
function pass(dt, haste = 0) { // returns whether anything still goes on
  let going = false;
  for (const L of S.things) for (const b of beatsOf(L)) {
    if (!visible(L)) { b.on = !!b.kept && seenP > L.stop; b.t = b.on ? b.len : 0; continue; } // seen anew, it begins anew; what is kept is whole when one comes back to it from below
    const here = now.i === L.i && !now.g, ready = now.q > 0.985 && (here || b.early !== undefined && now.j === L.i && now.g > b.early);
    if (calm) { b.t = here ? b.len : 0; continue; }
    if (!b.on && ready && now.st >= b.from) b.on = true;
    if (b.on && b.back >= 0 && here && now.st < b.back) b.on = false;
    const was = b.t; if (b.kept && (b.on || seenP > L.stop)) { b.on = true; b.t = haste > 0.5 && seenP > L.start ? b.len : Math.min(b.len, b.t + dt * (seenP > L.stop - 0.05 ? 6 : clamp(Math.abs(flow) * 1.3, 1, 2.5))); } // the cloak closes over it whole
    else b.t = b.on ? Math.min(b.len, b.t + dt) : b.back >= 0 ? Math.max(0, b.t - dt * 1.7) : b.t; if (b.t !== was || b.on && b.t < b.len) going = true;
  }
  return going;
}
function setTime(sec) { for (const L of S.things) for (const b of beatsOf(L)) { const here = visible(L) && now.i === L.i; b.on = here; b.t = !here ? 0 : now.st < b.from ? 0 : sec === undefined ? b.len : Math.min(b.len, sec); } } // for a look at one moment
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
