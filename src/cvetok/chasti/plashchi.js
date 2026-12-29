// ─── five cloaks, and what lies in them, one thing after another ───────────
// A cloak opens once, by its own sign, and stays open while its things follow each other. Between two things the window is drawn together
// into the sign again and opens from it anew: the same curves, the same means as the first time.
const ACTS = [
  { sign: 'ring', pleat: true, things: ['hero'] },
  { sign: 'leaf', things: ['sword'] },
  { sign: 'wave', things: ['same', 'letter', 'chat'] },
  { sign: 'flame', things: ['fight', 'vote'] },
  { sign: 'star', things: ['atlas', 'plan', 'rehearsal', 'states', 'scene', 'rest'] },
];
const corner = (x, y) => Math.max(...[[0, 0], [S.W, 0], [0, S.H], [S.W, S.H]].map(([p, q]) => Math.hypot(p - x, q - y)));
const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];
const tallOf = (pic) => DATA.sizes[pic][1] / DATA.sizes[pic][0]; // of a picture: height to width, the words on it are of different length in every language
const columns = () => ({ m: S.m, W: S.W, H: S.H, seen: S.seen, cap: S.tall ? clamp(S.W * 0.088, 28, 62) : clamp(Math.min(S.W * 0.052, S.H * 0.078), 30, 92), low: S.tall ? clamp(S.W * 0.042, 15, 24) : clamp(Math.min(S.W * 0.0185, S.H * 0.0255), 16, 27) });
const inside = (b, f) => { ctx.save(); ctx.beginPath(); ctx.roundRect(b.x, b.y, Math.max(0, b.w), Math.max(0, b.h), Math.max(0, Math.min(b.r, b.w / 2, b.h / 2))); ctx.clip(); f(); ctx.restore(); };
const mixBox = (a, b, t) => box(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.w, b.w, t), lerp(a.h, b.h, t), lerp(a.r, b.r, t));
const bounds = (L) => L.b || (L.b1 ? box(Math.min(L.b1.x, L.b2.x), Math.min(L.b1.y, L.b2.y), Math.max(L.b1.x + L.b1.w, L.b2.x + L.b2.w) - Math.min(L.b1.x, L.b2.x), Math.max(L.b1.y + L.b1.h, L.b2.y + L.b2.h) - Math.min(L.b1.y, L.b2.y), 18) : null);
const aimAt = (x, y, r) => { const far = corner(x, y); return { cx: x, cy: y, far, big: far * 1.12 / r / S.whole.k }; }; // so near that the head covers the whole window

function layActs() {
  S.things = [];
  S.acts = TOUR.map((who, n) => {
    const A = ACTS[n], a = { n, who, ...A }; a.list = A.things.map((name, i) => { const L = { name, i, act: n, n: S.things.length, look: 0.7, ...THINGS[name].lay(WORDS.acts[n][i]) }; S.things.push(L); return L; });
    if (!a.pleat) { const at = (L) => { const star = L.star && L.star(1); return aimAt(...(L.at || (star ? [star.x, star.y] : mid(bounds(L)))), cloaks[who].r); }; a.open = at(a.list[0]); a.shut = at(a.list[a.list.length - 1]); } else Object.assign(a, a.list[0].aim);
    a.look = a.list.reduce((t, L) => t + L.look, 0); return a;
  });
}
// The scroll only chooses the thing, the way to it goes by itself: whichever thing stood open, the needed one is cut in it at once, in both directions.
const slide = { act: -1, i: 0, j: -1, t: 0, since: 0, pace: 1 }, SLIDE = 0.9;
const placeOf = (L, p) => ramp(L.start + 0.02, L.stop - 0.05, p); // how far the scroll has gone along a thing: the wall and the plan go by with it
function sought(a, p, now_) { let i = 0; a.list.forEach((L, n) => { if (n && p >= L.start + (n <= now_ ? -0.05 : 0.02)) i = n; }); return i; } // at the very border it does not waver
function choose(dt, haste, speed = 0, dir = 1, wish = seenP) { // which thing is open now and which one is coming; returns whether something still goes on. wish: where the finger already is, the picture comes a moment later
  if (now.act < 0) { slide.act = slide.j = -1; return false; }
  const a = S.acts[now.act], flung = haste > 0.5, k = sought(a, flung || now.q > 0.999 ? wish : seenP, slide.act === now.act ? (slide.j < 0 ? slide.i : slide.j) : -1);
  if (slide.act !== now.act || now.q < 0.5 || calm || flung && (slide.j < 0 ? slide.i : slide.j) !== k) Object.assign(slide, { act: now.act, i: k, j: -1, t: 0, since: 0 }); // while the cloak is closed there is nothing to pass from
  else if (slide.j >= 0) { const J = a.list[slide.j], left = Math.max(0.02, dir > 0 ? J.stop - wish : wish - J.start), rate = k === slide.j && !slide.away ? clamp(SLIDE * speed / left, 1, 3.4) : 3.4; slide.pace += (rate - slide.pace) * Math.min(1, dt / 0.06); slide.t += dt / SLIDE * slide.pace; if (slide.t >= 1) // in a hurry it goes quicker, so that it is over before the scroll is past it
      Object.assign(slide, { i: slide.j, j: -1, t: 0, since: 0 }); }
  else if (k !== slide.i) { slide.since += dt; if (now.q > 0.999 && slide.since > 0.05 && (haste < 0.14 || k === (dir > 0 ? a.list.length - 1 : 0))) { slide.j = k; slide.t = 0; slide.pace = clamp(SLIDE * speed / 0.5, 1, 2.6); } } // passed quickly, the things between are not shown; but the cloak never closes over a thing that is not the last on the way
  arrange(a); return slide.j >= 0 || k !== slide.i && now.q > 0.999;
}
function arrange(a) { // some ways are drawn from their end: the fight closes round the flame, the poster gives its star back
  const { i, j } = slide, t = lerp(slide.t, soft(slide.t), 0.75), back = j >= 0 && (a.sign === 'flame' && j < i || !a.list[i].b && a.list[i].star); now.i = back ? j : i; now.j = back ? i : j; now.g = j < 0 ? 0 : back ? 1 - t : t; now.st = placeOf(a.list[now.i], seenP);
}

// ─── the hole ──────────────────────────────────────────────────────────────
const place = (x, y, u, v = u, g = 0) => { const cs = Math.cos(g), sn = Math.sin(g); return (p) => [x + (p[0] * cs - p[1] * sn) * u, y + (p[0] * sn + p[1] * cs) * v]; };
const SPAN = { star: 28.16, flame: 29.8, leaf: 22.3 }; // from the middle of a sign to its tip
const pairsOf = (a, L) => L.pairs || (L.pairs = SIDES[a.sign](cloaks[a.who].sign, rimOf(L.b)));
const bare = (a) => a.bare || (a.bare = cloaks[a.who].sign.map((c, i) => ({ a: c, b: c, first: true })));
const small = () => 0.27 * Math.min(S.W, S.seen); // the sign between two things

const HOLES = {
  leaf(a, w, from, now) { const L = a.list[now.i]; return { loops: [between(pairsOf(a, L), w, from)], show: now.i }; },
  star(a, w, from, now) {
    const { i, j, g } = now, sign = SPAN.star, r = small(), I = a.list[i], J = a.list[j];
    const star = (L, s) => { const p = L.star(s); return place(p.x, p.y, p.r / sign, p.r / sign, p.turn || 0); }; // a thing without a window keeps the star itself
    if (!g) return I.b ? { loops: [between(pairsOf(a, I), w, from)], show: i } : { loops: [between(bare(a), 0, (p) => mix(from(p), star(I, ev(I))(p), w))], show: -1 };
    if (J.b) return { loops: [between(SIDES.star(cloaks[a.who].sign, rimOf(mixBox(I.b, J.b, smooth(0.3, 0.86, g)))), 1, from)], show: i, light: 1, into: g }; // the next thing is cut by the same star right in the picture of the last one
    const p = J.star(ev(J)), e = smooth(0, 1, g); return { loops: [between(pairsOf(a, I), 1 - smooth(0, 0.72, g), place(...mix(mid(I.b), [p.x, p.y], smooth(0.1, 1, g)), Math.exp(lerp(Math.log(small() / sign), Math.log(p.r / sign), e)), undefined, (p.turn || 0) - (1 - e) * Math.PI / 2))], show: i, light: 1 - smooth(0.4, 0.86, g) }; // the window goes away and leaves what was printed under it
  },
  wave(a, w, from, now) {
    const { i, j, g } = now, I = a.list[i], J = a.list[j], s = cloaks[a.who].sign; if (!g) return { loops: waveLoops(s, I.b1, I.b2, w, from, I.apart * smooth(0.42, 0.96, w)), show: i };
    const e = smooth(0, 0.82, g), b1 = mixBox(I.b1, J.b1, e), b2 = mixBox(I.b2, J.b2, e), all = bounds({ b1, b2 }); // both windows swing like one cloth
    return { loops: waveLoops(s, b1, b2, 1 - 0.2 * Math.sin(Math.PI * Math.min(1, g / 0.86)), place(...mid(all), all.w / 62.1, all.h / 40), lerp(I.apart, J.apart, smooth(0.1, 0.6, g))), show: i, next: j, over: e };
  },
  flame(a, w, from, now, m) {
    const { i, j, g } = now, I = a.list[i], J = a.list[j], [x, y] = I.at || mid(I.b), out = 1.3 * corner(x, y) / 7.4; // so large that only what is inside the flame is left on the screen
    if (!g) { if (I.b) return { loops: [between(pairsOf(a, I), w, from)], show: i };
      const p = from([0, 0]), q = from([1, 0]), u = q[0] - p[0], k = Math.exp(lerp(Math.log(u), Math.log(Math.max(out, u)), smooth(0, 0.92, m))); return { loops: [between(bare(a), 0, place(...mix(p, [x, y + 0.1 * k], smooth(0, 0.92, m)), k))], show: i, open: m > 0.93 }; }
    const e = smooth(0, 0.92, g), last = Math.min(J.b.w, J.b.h) * 0.56 / SPAN.flame; // on the way it is already the next one that burns inside
    return { loops: [between(pairsOf(a, J), smooth(0.4, 1, g), place(...mix([x, y], mid(J.b), e), Math.exp(lerp(Math.log(out), Math.log(last), e))))], show: i, next: j, over: smooth(0.1, 0.7, g), light: 1 };
  },
};

// ─── drawing of an open cloak ──────────────────────────────────────────────
function say(L, e) { if (L.t && e > 0) speak(L.t, e, L.from, L.edge); }
const holeNow = (a, c, q) => { const m = ramp(0.42, 1, q); return a.pleat ? { loops: slitOf(c, a, ramp(0.56, 1, q)) } : HOLES[a.sign](a, smooth(0.06, 1, m), place(S.C[0] + c.hx * S.k, S.C[1] + c.hy * S.k, c.hs * S.k), now, m); };
// An open cloak is never quite still under the finger: what lies in it goes by a little, a twentieth of the scroll, and so nothing stands dead and then breaks away.
const goes = (L) => { const A = S.acts[L.act].list, first = L === A[0], last = L === A[A.length - 1]; return S.H * 0.06 * ((L.start + L.stop) / 2 - clamp(seenP, L.start - +first, L.stop + +last)); }; // it is already on its way while the cloak opens, and still while it closes
const drift = (a) => { const { i, j, g } = now, d = g ? lerp(goes(a.list[i]), goes(a.list[j]), smooth(0, 1, g)) : goes(a.list[i]); return glide ? d : Math.round(d * S.dpr) / S.dpr; }; // by whole points only at rest, there the picture must be sharp
function drawAct(a, c, q) {
  if (a.pleat) return drawPleat(a, c, q);
  const m = ramp(0.42, 1, q), { i, j, g } = now, I = a.list[i], J = a.list[j], cloth = c.colour, hole = holeNow(a, c, q), opened = smooth(0.5, 1, m);
  if (now.covered) { if (!hole.open) { ctx.fillStyle = cloth; ctx.fillRect(0, 0, S.W + 2, canvas.height / S.dpr); } } else drawHead(c, true);
  ctx.save(); ctx.translate(0, drift(a) * smooth(0, 1, m));
  for (const L of [I, J]) if (L && THINGS[L.name].under) { // printed on the cloth: it goes away and comes back together with it, growing small in the middle of the head
    ctx.save(); if (!g && q < 1) { const [cx, cy] = a.shut.cx === undefined ? mid(L.b) : [a.shut.cx, a.shut.cy], f = c.hs * S.k / (a.shut.big * S.whole.k); ctx.globalAlpha *= smooth(0.42, 0.6, q); ctx.translate(S.C[0] + c.hx * S.k, S.C[1] + c.hy * S.k); ctx.scale(f, f); ctx.translate(-cx, -cy); }
    THINGS[L.name].under(L, ev(L), 1, g ? spread(hole.loops) : null, g < 0.5 && I.t ? I.t.y + (1 - soft(1 - ramp(0, 0.5, g))) * (S.H - I.t.y + 8) - 6 : undefined); ctx.restore();
  }
  if (!hole.open) { say(I, g ? 1 - ramp(0, 0.5, g) : ramp(I.from === 'left' || I.from === 'right' ? 0.6 : 0.36, 1, m)); if (g) say(J, ramp(J.from === 'right' || J.from === 'left' ? 0.66 : 0.4, 1, g)); }
  const light = hole.light === undefined ? smooth(0, 0.34, m) : hole.light, at_ = (L) => placeOf(L, seenP), show = (n) => THINGS[a.list[n].name].draw(a.list[n], at_(a.list[n]), c);
  const content = () => { if (hole.show < 0) return; show(hole.show); if (hole.next >= 0) { ctx.save(); sea(hole.over); ctx.clip(); if (a.sign === 'flame') { ctx.fillStyle = NIGHT; ctx.fillRect(0, -60, S.W + 2, canvas.height / S.dpr + 120); } show(hole.next); ctx.restore(); } };
  if (hole.open) { ctx.fillStyle = NIGHT; ctx.fillRect(0, -60, S.W + 2, canvas.height / S.dpr + 120); content(); } else pane(hole.loops, content, m > 0.4 ? cloth : null, light);
  const more = (L, on) => { if (L && on > 0 && THINGS[L.name].more) THINGS[L.name].more(L, at_(L), on, cloth, a); };
  more(I, g ? 1 - ramp(...(hole.into ? [0.5, 0.88] : [0, 0.34]), g) : opened);
  if (hole.into) bud(a, J.b, ramp(-0.04, 0.96, g), () => show(j), cloth);
  if (g) more(J, ramp(...(hole.into ? [0.3, 1] : [0.7, 1]), g)); ctx.restore();
}
const spread = (loops) => { let L = 1e9, T = 1e9, R = -1e9, B = -1e9; for (const l of loops) for (const c of l) for (const t of [0, 0.25, 0.5, 0.75]) { const [x, y] = at(c, t); L = Math.min(L, x); R = Math.max(R, x); T = Math.min(T, y); B = Math.max(B, y); } return box(L, T, R - L, B - T); };
function bud(a, b, t, content, cloth) { // one more cut in the same cloth, by the same sign
  if (t < 0.08) return; const w = smooth(0.25, 1, t), r = Math.min(b.w, b.h) * 0.42 * smooth(0, 0.6, t) / SPAN[a.sign]; pane([between(SIDES[a.sign](cloaks[a.who].sign, rimOf(b)), w, place(...mid(b), r))], content, cloth, smooth(0.1, 0.5, t));
}
function sea(crest, low = 0) { // one wave goes through everything at once
  const c = lerp(-0.12, 1.12, crest), X = (y) => S.W * c + Math.sin(y / S.H * TAU * 0.9 + c * 5) * S.W * 0.045; ctx.beginPath(); ctx.moveTo(-S.W, -60); for (let y = -60; y <= S.H + 60; y += 12) ctx.lineTo(X(y), y); ctx.lineTo(-S.W, S.H + 60); ctx.closePath();
}
function front(b, t, slope = 0.35) { // the slanting edge behind which a thing is already different
  const d = b.h * slope, x = lerp(b.x - d, b.x + b.w + d, t); ctx.beginPath(); ctx.moveTo(b.x - 2 * d, b.y - 2); ctx.lineTo(x + d / 2, b.y - 2); ctx.lineTo(x - d / 2, b.y + b.h + 2); ctx.lineTo(b.x - 2 * d, b.y + b.h + 2); ctx.closePath();
}
const turned = (b, t, before, after) => { if (t < 1) before(); if (t > 0) { ctx.save(); if (t < 1) { front(b, t); ctx.clip(); } after(); ctx.restore(); } };

function drawPleat(a, c, q) { // the ring: a pleat becomes a slit, the slit a sheet
  const L = a.list[0], m = ramp(0.56, 1, q), thing = THINGS[L.name]; if (q > 0.3) { drawCloak(c); drawFolds(c, 1 - smooth(0.56, 0.9, q), a.foldNo); }
  const loops = slitOf(c, a, m); ctx.save(); ctx.translate(0, drift(a) * smooth(0, 1, m)); say(L, ramp(0.5, 1, m)); pane(loops, () => thing.draw(L, now.st, c), m > 0.5 ? c.colour : null, smooth(0.04, 0.4, m)); thing.more(L, now.st, soft(ramp(0.04, 1, m)), c.colour, a); ctx.restore();
}
