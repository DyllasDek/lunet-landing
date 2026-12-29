// ─── steps ─────────────────────────────────────────────────────────────────
// Nobody drags the cloth by the scroll any more: the page says which stop is next, and the passage goes there by itself, in seconds. It gathers speed softly,
// goes evenly and comes to rest softly; turned back in the middle, it slows down and goes back the same way.
const WAY = { first: 1.15, next: 1.3, inside: 0.8, last: 2, over: 1.35 }, EASE = 0.32, TURNING = 0.3; // seconds; the share of the way that goes into gathering speed; what turning round costs
const walk = { leg: null, t: 0, v: 0, from: 0, to: 0, plan: null };
const gathered = (y) => y <= 0 ? 0 : y >= 1 ? y - 0.5 : y ** 3 - y ** 4 / 2, speedOf = (y) => y <= 0 ? 0 : y >= 1 ? 1 : y * y * (3 - 2 * y); // how much is gone while a speed grows from nothing to one
const lengthOf = (a, b) => S.stops[a].act >= 0 && S.stops[a].act === S.stops[b].act ? WAY.inside : b - a > 1 ? WAY.over : a === 0 ? WAY.first : b === S.end ? WAY.last : WAY.next;
function put_(n) { walk.leg = n ? legOf(n, n) : legOf(0, 1); walk.t = n === S.end ? 1 : 0; walk.v = 0; walk.from = walk.to = n; walk.plan = null; }
function shift_(leg, t) { if (walk.leg) lastTurn += turnAt(leg, t) - turnAt(walk.leg, walk.t); walk.leg = leg; walk.t = t; } // whole turns are taken off or put on where nobody sees them
function aimTo(goal, T) { const v = walk.v, D = goal - walk.t; walk.plan = { x0: walk.t, v0: v, goal, T, left: T, V: (D / T - v * EASE / 2) / (1 - EASE), s: 0 }; }
function go(n) { // from where the page stands, to any stop
  n = clamp(n, 0, S.end); if (walk.plan) return false; if (n === walk.to) return false; const at = walk.to, a = Math.min(at, n), b = Math.max(at, n);
  shift_(legOf(a, b), at === a ? 0 : 1); walk.from = at; walk.to = n; walk.v = 0; if (n) accept(); if (calm) land(); else aimTo(n === a ? 0 : 1, lengthOf(a, b)); wake(); return true;
}
function turnBack() { // the same passage, from the same place, the other way
  if (!walk.plan) return; const { leg } = walk, n = walk.from; walk.from = walk.to; walk.to = n; const goal = n === leg.a ? 0 : 1; aimTo(goal, Math.max(0.42, Math.abs(goal - walk.t) * lengthOf(leg.a, leg.b) + TURNING)); wake();
}
function land() { const n = walk.to; walk.t = n === walk.leg.a ? 0 : 1; const { leg, t } = walk; put_(n); lastTurn += turnAt(walk.leg, walk.t) - turnAt(leg, t); post({ k: 'stoit', n }); }
function stride(dt) { // one frame of the way; returns whether it goes on
  const p = walk.plan; if (!p) return false; p.s = Math.min(1, p.s + dt / p.T); p.left = p.T * (1 - p.s); const { s } = p, e = EASE;
  walk.t = clamp(p.x0 + p.T * (p.v0 * (s - e * gathered(s / e)) + p.V * e * (gathered(s / e) - gathered((s - 1 + e) / e))), 0, 1); walk.v = p.v0 * (1 - speedOf(s / e)) + p.V * (speedOf(s / e) - speedOf((s - 1 + e) / e));
  if (s >= 1) { land(); return false; } return true;
}
