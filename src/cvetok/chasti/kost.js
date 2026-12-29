// ─── a die ─────────────────────────────────────────────────────────────────
// The usual dice of the product, drawn as the product draws them: the same solids, light, colours, bounces and turns on the way.
const V3 = { dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] };
V3.norm = (a) => V3.mul(a, 1 / (Math.hypot(...a) || 1)); V3.apply = (m, v) => [V3.dot(m[0], v), V3.dot(m[1], v), V3.dot(m[2], v)];
V3.times = (a, b) => a.map((r) => [0, 1, 2].map((i) => r[0] * b[0][i] + r[1] * b[1][i] + r[2] * b[2][i]));
V3.turn = (axis, g) => { const [x, y, z] = V3.norm(axis), c = Math.cos(g), s = Math.sin(g), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
const solids = {};
function solid(sides) { // the faces are found as the hull of the corners
  if (solids[sides]) return solids[sides]; const { dot, cross, sub, mul, add, norm } = V3, G = (1 + Math.sqrt(5)) / 2, two = [-1, 1], raw = [];
  if (sides === 20) for (const a of two) for (const b of two) raw.push([0, a, b * G], [a, b * G, 0], [a * G, 0, b]);
  else if (sides === 8) raw.push([1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]);
  else for (const x of two) for (const y of two) for (const z of two) raw.push([x, y, z]);
  const R = Math.max(...raw.map((p) => Math.hypot(...p))), v = raw.map((p) => mul(p, 1 / R)), seen = new Set(), faces = [];
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) {
    let n = cross(sub(v[j], v[i]), sub(v[k], v[i])); if (Math.hypot(...n) < 1e-6) continue; n = norm(n); let d = dot(n, v[i]); if (d < 0) { n = mul(n, -1); d = -d; } if (v.some((p) => dot(n, p) > d + 1e-4)) continue;
    const at = v.flatMap((p, m) => dot(n, p) > d - 1e-4 ? [m] : []), id = at.join(); if (seen.has(id)) continue; seen.add(id);
    const c = mul(at.reduce((q, m) => add(q, v[m]), [0, 0, 0]), 1 / at.length), a = norm(sub(v[at[0]], c)), b = cross(n, a), g = (p) => Math.atan2(dot(sub(v[p], c), b), dot(sub(v[p], c), a)); at.sort((p, q) => g(p) - g(q));
    const mids = at.map((m, q) => mul(add(v[m], v[at[(q + 1) % at.length]]), 0.5)), r = Math.min(...mids.map((m) => Math.hypot(...sub(m, c)))); faces.push({ at, n, c, r, up: norm(sub(sides === 6 ? mids[0] : v[at[0]], c)) });
  }
  return solids[sides] = { sides, v, faces };
}
const LIGHT = V3.norm([-0.45, 0.75, 0.6]), EYE = 5.5, DARK = [10, 11, 14], LIT = [36, 41, 50];
function drawDie(s, m, x, y, r, labels, top, read, alpha) {
  if (alpha <= 0 || r <= 0) return; const { dot, apply, sub, cross } = V3, see = (p) => { const k = EYE / (EYE - p[2]); return [x + p[0] * k * r, y - p[1] * k * r]; }, v = s.v.map((p) => apply(m, p)), was = ctx.globalAlpha; alpha *= was; ctx.save(); ctx.lineJoin = 'round';
  s.faces.forEach((f, i) => {
    const n = apply(m, f.n), c = apply(m, f.c); if (dot(n, sub([0, 0, EYE], c)) <= 0) return; const lit = Math.max(0, dot(n, LIGHT)), tone = DARK.map((d, j) => Math.round(d * (1 - lit) + LIT[j] * lit)); ctx.globalAlpha = alpha;
    ctx.beginPath(); f.at.forEach((q, k) => { const p = see(v[q]); if (k) ctx.lineTo(...p); else ctx.moveTo(...p); }); ctx.closePath(); ctx.fillStyle = `rgb(${tone})`; ctx.fill(); if (i === top && read > 0) { ctx.globalAlpha = alpha * read * 0.24; ctx.fillStyle = INK.accent; ctx.fill(); }
    ctx.strokeStyle = INK.accent; ctx.lineWidth = r * 0.026 * (i === top ? 1 + read * 0.6 : 1); ctx.globalAlpha = alpha * (i === top ? 1 : 1 - read * 0.45); ctx.stroke();
    const up = apply(m, f.up), right = cross(up, n), p = see(c), label = String(labels[i]), px = Math.min(f.r * r * (label.length > 1 ? 1.12 : 1.35), r * 0.8) * (i === top ? 1 + read * 0.12 : 1); ctx.globalAlpha = alpha * (i === top ? 1 : 0.62 * (1 - read * 0.55));
    ctx.save(); ctx.transform(right[0], -right[1], -up[0], up[1], p[0], p[1]); text(label, 0, px * 0.36, px, 650, INK.text, 'center'); ctx.restore();
  }); ctx.restore();
}
const chance = (seed) => (n) => { const x = Math.sin(n * 127.1 + seed * 0.317) * 43758.5453; return x - Math.floor(x); };
function castDie(sides, face, seed) { // the number that came out stands on the face that ends in front
  const s = solid(sides === 3 ? 6 : sides), rnd = chance(seed), n = s.faces.length, labels = s.faces.map((_, k) => k % sides + 1), top = Math.floor(rnd(3) * n), other = labels.indexOf(face); labels[other] = labels[top]; labels[top] = face;
  const f = s.faces[top], flat = [V3.cross(f.up, f.n), f.up, f.n]; return { s, labels, top, rnd, pose: V3.times(V3.turn([1, 0, 0], s.sides === 6 ? 0.36 : 0), flat) };
}
const REST = 0.52, DRAG = 0.6, ROLL = 0.75, BOUNCES = 3, ARCS = Array.from({ length: BOUNCES + 1 }, (_, k) => ({ d: REST ** k, h: REST ** (2 * k), v: DRAG ** k })), TOSS = ARCS.reduce((s, a) => s + a.d, 0) + ROLL, ROAD = ARCS.reduce((s, a) => s + a.d * a.v, 0) + ROLL * DRAG ** (BOUNCES + 1) / 2;
function tossAt(u) { // the way along the table and the height over it
  let left = clamp(u, 0, 1) * TOSS, way = 0; for (const a of ARCS) { if (left < a.d) { const k = left / a.d; return { way: (way + left * a.v) / ROAD, height: 4 * k * (1 - k) * a.h }; } left -= a.d; way += a.d * a.v; }
  const k = clamp(left / ROLL, 0, 1); return { way: (way + ROLL * DRAG ** (BOUNCES + 1) * (k - k * k / 2)) / ROAD, height: 0 };
}
// u: 0…1 of the throw; into: 0…1 of the way into its number; read: how far its number is lit. From the hand to the middle, r is the size of a die that lies.
function throwDie(d, u, into, read, hand, mid, r, z) {
  if (u <= 0) return; const { rnd } = d, t = tossAt(u), x = lerp(hand[0], mid[0], t.way), y = lerp(hand[1], mid[1], t.way), size = r * lerp(0.3, 1, out3(part(u, 0, 0.16))) * (1 + t.height * 0.32) * (1 + into * 0.18), alpha = clamp(u * 14, 0, 1) * (1 - part(into, 0.12, 0.72)), high = t.height * 150 * z * (0.75 + rnd(71) * 0.4); if (alpha < 0.012) return; // see pane: a gradient must not be painted with almost no opacity
  const dir = [mid[0] - hand[0], hand[1] - mid[1]], far = Math.hypot(...dir) || 1, roll = V3.turn([-dir[1] / far, dir[0] / far, 0], -1.3 * TAU * (1 - t.way) * (0.86 + rnd(5) * 0.28)), twist = V3.turn([0.25, 0.2, 1], (rnd(7) > 0.5 ? 1 : -1) * 3.4 * (1 - t.way) ** 1.4);
  const sx = x + (6 + t.height * 22) * z, sy = y + size * 0.72 + t.height * 26 * z, rx = size * (1.12 + t.height * 0.4), ry = size * (0.56 + t.height * 0.2); // the shadow stays on the table and tells how high the die is
  ctx.save(); ctx.translate(sx, sy); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha *= alpha * (1 - t.height * 0.65); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
  drawDie(d.s, V3.times(V3.times(roll, twist), d.pose), x, y - high, size, d.labels, d.top, read, alpha);
}
