// ─── heart ─────────────────────────────────────────────────────────────────
// Safari calls requestAnimationFrame 60 times a second on any screen, in a worker as well, but shows every frame a worker draws.
// So there the worker keeps its own time: 120 beats a second, set against the page's own frames, which do follow the screen.
// A frame that lands right on the screen's refresh is lost or doubled, PHASE keeps it in the middle. Elsewhere the screen calls us itself.
const PHASE = 5, APART = 5, LATE = 2.8, FAST = 1000 / 120;
let P = FAST, beatAt = 0, beats = 0, beatLast = 0, beatGap = 1000 / 60, next = 0;
function beat(t) {
  if (beatLast && t - beatLast < 70) { beatGap += (t - beatLast - beatGap) * 0.1; P = beatGap > 27 && beatGap < 42 && !env.framed ? 1000 / 60 : FAST; } // a phone saving its battery gives a frame in 33 ms; a page inside another one gets them rarely as well, but the screen is as quick as ever
  beatLast = t; let d = (t - beatAt) % P; d -= P * Math.round(d / P); beatAt += d * Math.max(0.05, 1 / ++beats);
}
let last = 0, going = false, ticket = 0, frame = 0, timer = 0, lastTurn = 0, idleSince = 0, breathing = true, frozen = false, meter = null, count = 0, drawnAt = 0;
const relay = new MessageChannel(), due = (id) => { if (going && id === ticket) tick(next); }; relay.port1.onmessage = (e) => due(e.data);
function plan() { // when the next frame is due
  const id = ++ticket;
  if (!env.own) { frame = requestAnimationFrame((t) => { if (going && id === ticket) tick(t + shift); }); return; }
  const from = beatAt + PHASE; let k = from + Math.ceil((clockNow() - LATE - from) / P) * P; // a frame that is late by a trifle is still drawn, not left out
  if (k - next < P * 0.5) k += P; // never two frames for one refresh
  next = k; const left = Math.max(next, drawnAt + APART) - clockNow(); // two frames sent almost together may arrive in the wrong order
  if (left < 1.2) relay.port2.postMessage(id); else frame = setTimeout(due, left, id);
}
let ended = false;
function see() { // the picture of this moment
  now = stand(walk.leg, walk.t); arrange(walk.from, walk.t);
  const on = walk.to === S.end && (!walk.plan || walk.t > 0.36); if (on !== ended) { ended = on; post({ k: 'finale', on }); } // the words of the page come when there is room for them
}
function settle() { // put the cloth exactly where it belongs
  for (const c of cloaks) { pose(c, lastTurn, now.who === c.i ? now.q : 0, c.T1); c.T0.set(c.T1); c.X.set(c.T1); c.V.fill(0); }
  restless = false;
}
function spinStill(from, w, secs) { // let the cloth live through a steady turn without drawing it
  let a = from; frameDt = 1 / 60;
  for (const c of cloaks) { pose(c, a, 0, c.T1); c.X.set(c.T1); }
  for (let i = 0; i < secs * 60; i++) { a += w / 60; for (const c of cloaks) { c.T0.set(c.T1); pose(c, a, 0, c.T1); } for (let s = 1; s <= 4; s++) { clock += 1 / 240; for (const c of cloaks) substep(c, s / 4, 1 / 240, w); } }
  return a;
}
function tick(ms) {
  const t0 = performance.now();
  const dt = clamp(last ? (ms - last) / 1000 : (env.own ? P : 1000 / 60) / 1000, 1 / 500, 1 / 18), before = now;
  last = ms; frameDt = dt; const moving = stride(dt) || peep(dt), looking = blink(dt);
  see();
  if (hold && before.zone === now.zone && now.free > 0.05) wheel.turn[now.zone] = (before.turn + wheel.turn[now.zone] * before.free - now.turn) / now.free; // in the hand only the hand turns it
  if (before.zone !== now.zone) { wheel.speed = 0; wheel.home = now.zone === 1; }
  if (now.q > 0) { if (hold) { hold = null; post({ k: 'free' }); } if (hover) hover.want = 0; }
  if (hold) { follow(ms); hold.grip = Math.min(1, hold.grip + dt / 0.12); } else roll(dt, now.zone);
  if (now.p > 0 && now.free < 1) { wheel.speed *= Math.exp(-dt * 7 * (1 - now.free)); if (Math.abs(wheel.speed) < 0.05) wheel.speed = 0; } // scrolling takes the wheel over
  if (now.free === 1) { // whole turns do not matter, only what is left of them has to be unwound by the scroll
    const z = now.zone, extra = TAU * Math.round((wheel.turn[z] - 0.2 + STEP) / TAU);
    if (extra) { wheel.turn[z] -= extra; lastTurn -= extra; }
  }
  const turn = now.turn + wheel.turn[now.zone] * now.free, spin = (turn - lastTurn) / dt;
  if (hover) { hover.power += (hover.want - hover.power) * (1 - Math.exp(-dt / 0.14)); hover.fresh -= dt * 4; const f = Math.exp(-dt / 0.07); hover.v[0] *= f; hover.v[1] *= f; if (hover.want === 0 && hover.power < 0.01) hover = null; }
  if (breath.on) { breath.t += dt; if (breath.t > 4.4) breath.on = false; }
  const n = Math.max(1, Math.round(dt / CLOTH.dt)), h = dt / n; let away = 0, pace = 0;
  for (const c of cloaks) { c.T0.set(c.T1); pose(c, turn, now.who === c.i ? now.q : 0, c.T1); }
  if (calm) for (const c of cloaks) { c.X.set(c.T1); for (let j = 0; j < 2 * NN; j++) c.V[j] = (c.T1[j] - c.T0[j]) / dt; }
  else for (let s = 1; s <= n; s++) { clock += h; for (const c of cloaks) if (!c.away) substep(c, s / n, h, spin); }
  for (const c of cloaks) if (c.away) { c.X.set(c.T1); for (let j = 0; j < 2 * NN; j++) c.V[j] = (c.T1[j] - c.T0[j]) / dt; } else for (let j = 2 * NC; j < 2 * NN; j++) { away = Math.max(away, Math.abs(c.X[j] - c.T1[j])); pace = Math.max(pace, Math.abs(c.V[j] - (c.T1[j] - c.T0[j]) / dt)); }
  if (now.end > 0 || guest.g > 0) { // the empty place is cloth as well
    guest.g = guest.want ? Math.min(1, guest.g + dt / 0.62) : Math.max(0, guest.g - dt / 0.45); guest.T0.set(guest.T1); poseGuest(guest.T1); if (!guest.live || calm) { guest.T0.set(guest.T1); guest.X.set(guest.T1); guest.V.fill(0); guest.live = true; }
    if (calm) guest.g = guest.want; else for (let s = 1; s <= n; s++) substep(guest, s / n, h, 0);
  } else guest.live = false;
  lastTurn = turn;
  const alive = pass(dt); tellPlay(); const busy = moving || alive || clockNow() < melting || (guest.live && guest.g !== guest.want) || !!hold || wheel.speed !== 0 || wheel.home || breath.on || looking || (hover && (hover.fresh > 0 || hover.want === 0)) || pace > 0.6;
  restless = away > 2;
  if (!busy && away < 0.12) settle();
  if (calm) calmPose(); show(ms, t0); bury((!walk.plan || env.strips) && peek.t < 0); tell(); if (count % 6 === 0) tend();
  if (busy) plan();
  else { going = false; last = next = 0; if (meter) meter.rest(); post({ k: 'go', on: false }); if (!idleSince) idleSince = clockNow(); rest(); }
}
function show(ms, t0) { count++; drawnAt = clockNow(); draw(); if (meter) { stamp(); meter.add(ms, t0); } }
function stop() { going = false; ticket++; last = next = 0; if (env.own) clearTimeout(frame); else cancelAnimationFrame(frame); }
function start() { if (going || hidden) return; going = true; beats = Math.min(beats, 3); clearTimeout(timer); post({ k: 'go', on: true }); plan(); }
function wake() { idleSince = 0; start(); }
function rest() { // between breaths nothing is drawn at all
  tend(true); if (!gauged) setTimeout(() => { if (!going) gauge(); }, 300); clearTimeout(timer); if (calm || hidden || !breathing) return;
  if (now.q > 0.55) { const wait = waitPeek(); if (wait) timer = setTimeout(() => { lookFurther(); start(); }, wait); return; }
  const idle = clockNow() - idleSince, call = eyes.count < EYES.times && !walk.to && !walk.plan;
  timer = setTimeout(() => {
    if (call && !seesAll()) return rest(); if (call) { eyes.t = 0; eyes.power = 1; eyes.count++; } else { breath.on = true; breath.t = 0; breath.dir = -breath.dir; }
    start();
  }, call ? (eyes.count ? EYES.again : EYES.first) : idle > 120000 ? 12000 : idle > 40000 ? 6000 : 2200);
}
// Without motion the invitation is a held moment: the flower is caught in the middle of a turn, hems still behind.
function calmPose() {
  if (!invite.live || now.p !== 0 || hold || wheel.turn[0] !== 0) return;
  lastTurn = spinStill(-0.3 - 1.2 * 2.4, 2.4, 1.2); restless = true;
}
let told = '', could = null, landed = 0;
function tell() { // the page only needs to know whether the flower can be taken, and where it is
  const can = canHold(); if (can === could && going && count % 8) return;
  const a = [can, S.k, ...S.C].join(); if (a !== told) { told = a; could = can; post({ k: 'grab', can, C: S.C, r: S.k }); }
}

// ─── frames, only with #zamer ──────────────────────────────────────────────
const TAG = [40, 8, 8, 12]; // where the frame's number is written in black and white, for a camera that films the screen
function stamp() { for (let k = 0; k < TAG[3] + 2; k++) { ctx.fillStyle = k === 0 || k <= TAG[3] && count >> k - 1 & 1 ? '#fff' : '#000'; ctx.fillRect(TAG[0] + k * TAG[2], TAG[1], TAG[2], TAG[2]); } }
function startMeter() {
  let prev = 0, list = [];
  meter = {
    log: [], rest() { prev = 0; if (list.length) post({ k: 'meter', list }); list = []; },
    add(ms, t0) {
      const t = performance.now(); if (prev && t0 - prev < 400) list.push([t0 - prev, t - t0]); prev = t0;
      meter.log.push([count, ms, now.turn + wheel.turn[now.zone] * now.free, +place_().toFixed(4), clockNow(), +(t - t0).toFixed(1), landed, now.i + (now.g ? now.g : 0), walk.to]); landed = 0; if (meter.log.length > 6000) meter.log.shift();
      if (list.length > 20) { post({ k: 'meter', list }); list = []; }
    },
  };
}

// ─── news from the page ────────────────────────────────────────────────────
// A canvas never changes its size: stretching its frame and changing its picture would reach the screen apart, and for a couple of frames the flower
// would be squashed. While the window fits into the canvas the flower is just laid out anew, otherwise the page lays a new canvas over the old one.
let wanted = null, asking = false;
const ratioFor = (z) => Math.min(z.ratio || 1, dense, Math.sqrt(9e6 / (z.W * z.H)));
const fits = (z) => S && ratioFor(z) === S.dpr && Math.round(z.W * S.dpr) <= canvas.width && Math.round(z.H * S.dpr) <= canvas.height;
function lay(m) { canvas = m.canvas; ctx = canvas.getContext('2d', { alpha: false }); }
function begin(m) {
  lay(m); calm = m.calm; hidden = m.hidden;
  measure(m.size); tellRoad(); put_(clamp(m.n, 0, S.end)); see(); lastTurn = now.turn; settle();
  if (walk.to) accept();
  if (m.meter) startMeter();
  if (!calm && !walk.to) { // the first thing a visitor sees is the flower somebody has just let go of
    const w = 5.2, way = travel(w), full = Math.round(way / STEP) * STEP; wheel.speed = -w; wheel.slow = way / full;
    lastTurn = wheel.turn[0] = spinStill(full + 0.8 * w, -w, 0.8);
  }
  show(clockNow(), performance.now()); wake();
}
const plainS = () => ({ W: S.W, H: S.H, seen: S.seen, dpr: S.dpr, tall: S.tall, m: S.m, end: S.end, k: S.k, C: S.C, near: S.near });
function tellRoad() { post({ k: 'road', h: S.road, S: plainS(), end: S.last.link }); }
function resize(size) { wanted = size; if (fits(size)) layOut(size); else if (!asking) { asking = true; post({ k: 'canvas', size, ratio: ratioFor(size) }); } }
function layOut(size) { measure(size); const { a, b } = walk.leg; walk.leg = legOf(a, b); see(); settle(); pass(0); show(clockNow(), performance.now()); tellRoad(); wake(); }
function renew(m) { // the new canvas is here; until its first frame the old one shows through
  asking = false; const z = m.size; lay(m); layOut(z); post({ k: 'laid' });
  if (wanted && (wanted.W !== z.W || wanted.H !== z.H || wanted.ratio !== z.ratio)) resize(wanted);
}
// How dear is one frame here? Asked once, in the first rest, on a canvas nobody sees, with the graphics card waited for. Where it takes most of the time there is
// between two frames, the picture is drawn at two points instead of three: on a small screen it is hardly seen, and a jerk is.
let gauged = false, dear = 0;
function gauge(limit = 6) {
  if (gauged || !env.own || S.dpr <= 2) return; gauged = true; const was = [canvas, ctx], c = new OffscreenCanvas(canvas.width, canvas.height); canvas = c; ctx = c.getContext('2d', { alpha: false });
  try { dear = 1e9; for (let i = 0; i < 10 && dear > limit * 0.6; i++) { const t = performance.now(); draw(); ctx.getImageData(0, 0, 1, 1); dear = Math.min(dear, performance.now() - t); } } // the best of ten: a card that was asleep is slow at first
  finally { [canvas, ctx] = was; c.width = 1; }
  if (dear > limit) { dense = 2; resize({ W: S.W, H: S.H, seen: S.seen, ratio: 3 }); }
}
// Single moments, for looking and for measuring
const probe = {
  freeze() { frozen = true; breathing = false; invite.live = false; eyes.t = peek.t = -1; breath.on = false; hover = null; wheel.speed = 0; wheel.home = false; clearTimeout(timer); if (going) { stop(); post({ k: 'go', on: false }); } },
  still(n, turn = 0, sec) { probe.freeze(); wheel.turn = [turn, 0]; put_(n); probe.at(turn, sec); },
  way(a, b, t, sec, from = a) { probe.freeze(); wheel.turn = [0, 0]; put_(from); walk.leg = legOf(Math.min(a, b), Math.max(a, b)); walk.from = from; walk.to = from === a ? b : a; walk.t = t; walk.plan = { left: 1 }; probe.at(0, sec); walk.plan = null; }, // a moment of a passage
  at(turn, sec) { see(); setTime(sec); lastTurn = now.turn + turn * now.free; settle(); if (now.end > 0) { poseGuest(guest.T1); guest.T0.set(guest.T1); guest.X.set(guest.T1); guest.V.fill(0); } tend(true); show(clockNow(), performance.now()); },
  spun(w, secs = 2, stopped = 0) { probe.still(0); let a = spinStill(0, w, secs); if (stopped) { const n = Math.round(stopped * 60); for (let i = 0; i < n; i++) { for (const c of cloaks) { c.T0.set(c.T1); pose(c, a, 0, c.T1); } for (let s = 1; s <= 4; s++) { clock += 1 / 240; for (const c of cloaks) substep(c, s / 4, 1 / 240, 0); } } } restless = true; show(clockNow(), performance.now()); },
  draw() { show(clockNow(), performance.now()); },
  gauge(limit) { gauged = false; gauge(limit); return [+dear.toFixed(1), dense]; },
  dear() { return [gauged, +dear.toFixed(1), dense, S.dpr]; },
  cost(n = 10) { const t = performance.now(); for (let i = 0; i < n; i++) { draw(); ctx.getImageData(0, 0, 1, 1); } return +((performance.now() - t) / n).toFixed(1); }, // with the graphics card waited for
  further() { lookFurther(); start(); },
  eyes(t) { probe.freeze(); wheel.turn = [0, 0]; put_(0); see(); lastTurn = now.turn; settle(); eyes.t = t; eyes.power = 1; show(clockNow(), performance.now()); eyes.t = -1; },
  wake() { frozen = false; wake(); },
  guest(g) { guest.g = guest.want = g; },
  stock() { return [...shelf.keys()].length + '/' + asked.size; },
  speed(v) { wheel.speed = v; wheel.slow = 1; wake(); },
  invited() { accept(); },
  photo() { draw(); const d = ctx.getImageData(0, 0, Math.round(S.W * S.dpr), Math.round(S.H * S.dpr)); return { w: d.width, h: d.height, data: d.data.buffer }; },
  look() {},
  things() { return S.things.map((L) => L.name); },
  times() { return S.things.map((L) => [L.name, ...beatsOf(L).map((b) => [b.len, b.from, +b.t.toFixed(2), b.on])]); },
  stop() { return { from: walk.from, to: walk.to, t: +walk.t.toFixed(3), goes: !!walk.plan }; },
  hole(...way) { // the hole in the cloth as it is drawn: its area, its middle and its size
    probe.way(...way); if (now.act < 0) return null; const a = S.acts[now.act], h = holeNow(a, cloaks[a.who], now.q); let area = 0, x = 0, y = 0, L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    for (const loop of h.loops) { const P = loop.flatMap((c) => [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((t) => at(c, t))); P.forEach((u, i) => { const v = P[(i + 1) % P.length], k = u[0] * v[1] - v[0] * u[1]; area += k / 2; x += (u[0] + v[0]) * k / 6; y += (u[1] + v[1]) * k / 6; L = Math.min(L, u[0]); R = Math.max(R, u[0]); T = Math.min(T, u[1]); B = Math.max(B, u[1]); }); }
    return { area: Math.abs(area), x: x / area, y: y / area, w: R - L, h: B - T, n: h.loops.length, head: cloaks[a.who].hs * S.k };
  },
  log() { const l = meter ? meter.log.splice(0) : []; return l; },
};
const state = () => ({ S: plainS(), now, going, wheel: { turn: wheel.turn.slice(), speed: wheel.speed } });
function hear(m) { // the way in
  if (m.k === 'beat') beat(m.t);
  else if (m.k === 'go') go(m.n);
  else if (m.k === 'back') turnBack();
  else if (m.k === 'skoree') { hurried = true; wake(); }
  else if (m.k === 'down') takeHand(m);
  else if (m.k === 'move') moveHand(m);
  else if (m.k === 'up' || m.k === 'cancel') letGo(m);
  else if (m.k === 'leave') { if (hover) { hover.want = 0; wake(); } }
  else if (m.k === 'size') resize(m.size);
  else if (m.k === 'canvas') renew(m);
  else if (m.k === 'hidden') { hidden = m.on; if (hidden) { clearTimeout(timer); stop(); } else wake(); }
  else if (m.k === 'calm') { calm = m.on; wake(); }
  else if (m.k === 'pic') arrive(m);
  else if (m.k === 'kitchen') { kitchen = m.port; kitchen.onmessage = (e) => arrive(e.data); }
  else if (m.k === 'guest') { guest.want = m.on ? 1 : 0; wake(); }
  else if (m.k === 'probe') { const got = probe[m.what](...m.args); post({ k: 'answer', id: m.id, got, state: state() }, got && got.data ? [got.data] : []); }
  else if (m.k === 'things') { // fonts and the picture first: the words must not blink in a strange face
    const set = self.fonts || document.fonts, faces = m.fonts.map((f) => new FontFace('Onest', f.bytes, { weight: '100 900', unicodeRange: f.range }));
    Promise.all(faces.map((f) => f.load().then(() => set.add(f)))).then(() => { const x = m.test ? new OffscreenCanvas(8, 8).getContext('2d') : null; if (m.test && !(x && x.roundRect && self.requestAnimationFrame)) throw 0; post({ k: 'can' }); }).catch(() => post({ k: 'cannot' }));
  } else if (m.k === 'begin') begin(m);
}
