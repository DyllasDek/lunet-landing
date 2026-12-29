// ─── steps ─────────────────────────────────────────────────────────────────
// Nobody drags the cloth by the scroll any more: the page says which stop is next, and the passage goes there by itself, in seconds. It gathers speed softly,
// goes evenly and comes to rest softly; turned back in the middle, it slows down and goes back the same way.
const WAY = { first: 2.7, next: 3.6, inside: 2, last: 3.9, over: 2.6 }, EASE = 0.2, TURNING = 0.4; // seconds; the share of the way that goes into gathering speed; what turning round costs
const walk = { leg: null, t: 0, v: 0, from: 0, to: 0, plan: null };
const gathered = (y) => y <= 0 ? 0 : y >= 1 ? y - 0.5 : y ** 3 - y ** 4 / 2, speedOf = (y) => y <= 0 ? 0 : y >= 1 ? 1 : y * y * (3 - 2 * y); // how much is gone while a speed grows from nothing to one
const lengthOf = (a, b) => S.stops[a].act >= 0 && S.stops[a].act === S.stops[b].act ? WAY.inside : b - a > 1 ? WAY.over : a === 0 ? WAY.first : b === S.end ? WAY.last : WAY.next;
function put_(n) { walk.leg = n ? legOf(n, n) : legOf(0, 1); walk.t = n === S.end ? 1 : 0; walk.v = 0; walk.from = walk.to = n; walk.plan = null; peek.t = -1; peek.count = 0; peek.later = null; peek.answer = false; }
function shift_(leg, t) { if (walk.leg) lastTurn += turnAt(leg, t) - turnAt(walk.leg, walk.t); walk.leg = leg; walk.t = t; } // whole turns are taken off or put on where nobody sees them
function aimTo(goal, T) { const v = walk.v, D = goal - walk.t; walk.plan = { x0: walk.t, v0: v, goal, T, left: T, V: (D / T - v * EASE / 2) / (1 - EASE), s: 0 }; }
function go(n) { // from where the page stands, to any stop
  n = clamp(n, 0, S.end); if (walk.plan) return false; if (n === walk.to) return false; const at = walk.to, a = Math.min(at, n), b = Math.max(at, n);
  if (peek.t >= 0) { if (n !== at + 1) { peek.later = n; return true; } peek.t = -1; } else shift_(legOf(a, b), at === a ? 0 : 1); // what has looked out goes on from where it is; before going back it hides
  walk.from = at; walk.to = n; if (n) accept(); if (calm) land(); else aimTo(n === a ? 0 : 1, lengthOf(a, b)); wake(); return true;
}
function turnBack() { // the same passage, from the same place, the other way
  if (peek.later !== null) { peek.later = null; peek.answer = true; } if (!walk.plan) return; const { leg } = walk, n = walk.from; walk.from = walk.to; walk.to = n; const goal = n === leg.a ? 0 : 1; aimTo(goal, Math.max(0.42, Math.abs(goal - walk.t) * lengthOf(leg.a, leg.b) + TURNING)); wake();
}
function land() { const n = walk.to; if (n > walk.from) taken++; walk.t = n === walk.leg.a ? 0 : 1; const { leg, t } = walk; put_(n); lastTurn += turnAt(walk.leg, walk.t) - turnAt(leg, t); post({ k: 'stoit', n }); }
// What comes next looks out: the passage further begins, goes a little way and comes back.
const PEEK = { first: 2400, later: 5000, again: 6500, times: 2, out: 0.8, stay: 0.1, back: 1, same: 0.12, star: 0.15, other: 0.024 }; // ms of rest before; seconds; the share of the way
let taken = 0; // how many times the visitor has gone further: who knows the way is seldom shown it
const peek = { t: -1, far: 0, count: 0, later: null, answer: false };
const waitPeek = () => walk.plan || walk.to < 1 || walk.to >= S.end || peek.count >= (taken < 4 ? PEEK.times : 1) ? 0 : peek.count ? PEEK.again : taken < 4 ? PEEK.first : PEEK.later;
function lookFurther() { const n = walk.to, A = S.stops[n], B = S.stops[n + 1], count = peek.count + 1; shift_(legOf(n, n + 1), 0); walk.from = n; walk.v = 0; peek.t = 0; peek.count = count; peek.far = A.act !== B.act ? PEEK.other : S.acts[A.act].list[A.i].star ? PEEK.star : PEEK.same; }
function peep(dt) { // returns whether it goes on
  if (peek.t < 0) return false; const hide = peek.later !== null || peek.answer, { out, stay, back } = PEEK; peek.t += dt;
  const x = hide ? walk.t * Math.exp(-dt / 0.065) : peek.far * smooth(0, out, peek.t) * (1 - smooth(out + stay, out + stay + back, peek.t)); walk.v = (x - walk.t) / dt; walk.t = x;
  if (hide ? x > 0.0012 : peek.t < out + stay + back) return true;
  const n = walk.to, { count, later, answer } = peek, was = turnAt(walk.leg, walk.t); put_(n); lastTurn += turnAt(walk.leg, walk.t) - was; peek.count = count; if (later !== null) go(later); else if (answer) post({ k: 'stoit', n }); return true;
}
function stride(dt) { // one frame of the way; returns whether it goes on
  const p = walk.plan; if (!p) return false; p.s = Math.min(1, p.s + dt / p.T); p.left = p.T * (1 - p.s); const { s } = p, e = EASE;
  walk.t = clamp(p.x0 + p.T * (p.v0 * (s - e * gathered(s / e)) + p.V * e * (gathered(s / e) - gathered((s - 1 + e) / e))), 0, 1); walk.v = p.v0 * (1 - speedOf(s / e)) + p.V * (speedOf(s / e) - speedOf((s - 1 + e) / e));
  if (s >= 1) { land(); return false; } return true;
}
