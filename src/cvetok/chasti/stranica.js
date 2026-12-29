// The page: it listens to the hand and to every gesture that means «further» or «back», paints the browser's own strips and keeps out of the drawing.
(() => {
const table = document.getElementById('polotno'), road = document.getElementById('doroga'), probe = document.getElementById('vidno'), whole = document.getElementById('rost'), root = document.documentElement;
const theme = document.querySelector('meta[name=theme-color]'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const base = performance.timeOrigin, webkit = /^Apple/.test(navigator.vendor), meter = location.hash.startsWith('#zamer');
// A phone keeps bars above and below the page, they take its colour. What is fixed Safari cuts off at the lower one, and lets the usual flow of a page go on under it:
// so there nothing is fixed, the picture is longer than the window, and the page does not scroll at all; the stop is written down instead.
const strips = matchMedia('(pointer: coarse)').matches; root.classList.toggle('telefon', strips);
const el = (id) => document.getElementById(id), text = (id) => el(id).textContent;
const FILES = JSON.parse(text('cvetok-faily')); // where everything lies: addresses on the site, the files themselves in the single page
const bytes = async (url) => url.startsWith('data:') ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)) : new Uint8Array(await (await fetch(url)).arrayBuffer());
const size = () => ({ W: table.clientWidth, H: whole.clientHeight || table.clientHeight, seen: probe.clientHeight || table.clientHeight, ratio: window.devicePixelRatio });

let canvas = null, old = [];
function lay(z, ratio, spare = 1) { // a canvas with the picture's own size, cut off by the window
  const c = document.createElement('canvas'), full = (side, most) => Math.round((z.W * z.H * ratio * ratio > 7e6 ? side : Math.max(side, Math.min(side * spare, most))) * ratio);
  c.width = full(z.W, screen.width); c.height = strips ? Math.round(Math.max(z.H, table.clientHeight) * ratio) : full(z.H, screen.height); c.style.width = c.width / ratio + 'px'; c.style.height = c.height / ratio + 'px'; table.append(c); return c;
}
let send = null, grab = { can: false, C: [0, 0], r: 1 }, held = null, going = false, beating = 0, S = null, seen = {}, asked = 0;
const waiting = new Map(), list = [];

// ─── the page's own words and links ────────────────────────────────────────
// The words stand in the markup, the drawing takes them from there.
const seat = el('mesto'), end = el('konec'), big = el('krupno'), low = el('melko'), parts = [...document.querySelectorAll('.akt')], first = el('verh'), stopsAt = [...document.querySelectorAll('.vesch')];
const WORDS = {
  first: { line: text('pervaya') }, acts: parts.map((x) => [...x.querySelectorAll('.vesch')].map((v) => ({ big: v.querySelector('h2').textContent, small: v.querySelector('p').textContent, list: [...v.querySelectorAll('li')].map((l) => l.textContent) }))),
  end: { big: big.textContent, button: seat.textContent, small: low.querySelector('p').textContent },
};
// The sign that there is more. It comes when nothing happens on the screen any longer, and goes as soon as the page turns.
const more = el('dalee');
function call() {
  const on = !!S && !!send && !goes && !plays && at < S.end; root.classList.toggle('zovet', on); if (!on) return;
  const d = S.tall ? 46 : 50, side = Math.max(14, S.m * 0.6), words = at === 0; more.classList.toggle('slovami', words); more.style.setProperty('--dv', d + 'px');
  more.style.left = (words ? (S.W - more.offsetWidth) / 2 : S.W - side - d) + 'px'; more.style.top = S.seen - side - d + 'px';
}
more.addEventListener('click', () => step(1));
const stand = el('mesta'); let placed = null, last = false;
// The words of the end stand still and appear in their places when the flower has made room for them. When, the flower says.
const arrive = () => end.classList.toggle('prishlo', last);
function place(m) { // the link of the end stands right in the empty place
  placed = m; const e = m.end, z = m.S, set = (x, css) => Object.assign(x.style, css); root.style.setProperty('--m', z.m + 'px'); root.style.setProperty('--fs', (z.tall ? 17 : 18) + 'px'); first.classList.toggle('stolbik', z.tall);
  set(stand, { height: z.H + 'px' }); end.classList.toggle('sboku', !z.tall); arrive(); const [px, py, ph, mid] = e.pill; set(seat, { left: px + 'px', top: py - ph / 2 + 'px', height: ph + 'px', fontSize: e.fs + 'px', padding: `0 ${ph * 0.45}px`, minWidth: (e.least || 0) + 'px' });
  if (mid) seat.style.left = px - seat.offsetWidth / 2 + 'px';
  const at = seat.offsetLeft; ['--x', '--y', '--w', '--h'].forEach((k, i) => seat.style.setProperty(k, e.hit[i] - (i === 0 ? at : i === 1 ? py - ph / 2 : 0) + 'px')); // the empty place itself answers as well
  set(big, { left: e.x + 'px', width: e.w + 'px', fontSize: e.big + 'px', top: (e.up || e.low) + 'px', transform: e.up ? 'translateY(-100%)' : 'none' });
  set(low, { left: e.x + 'px', width: e.w + 'px', fontSize: e.small + 'px', top: (e.up ? e.low : e.low + big.offsetHeight) + 'px' });
  if (!strips) stopsAt.forEach((x, i) => { x.style.top = (i + 1) * z.H + 'px'; }); end.classList.add('gotov');
}
const guest = (on) => send && send({ k: 'guest', on });
for (const [name, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) seat.addEventListener(name, () => guest(on || seat.matches(':focus-visible')));

// ─── stops ─────────────────────────────────────────────────────────────────
// The page is a row of stops, a window's height each. One gesture is one step, however strong it is: while the passage goes, gestures the same way are not counted
// and not kept for later, and the next one is heard a moment after the page has come to rest. A gesture back in the middle turns the passage round.
// The browser's own scroll only follows, when all is still (a scroll under a finger confuses the finger): it keeps the place for a reload, for the bar at the side and for those who listen to the page.
const PAUSE = 260; let at = 0, was = 0, way = 0, goes = false, after = 0, wished = null, mine = -1, idle = 0, finger = null, plays = false, hurryAt = 0, still = 0; const LOOK = 500; // the time to look at how it ended
const note = 'lunet:' + location.pathname, noted = () => { const [n] = performance.getEntriesByType('navigation'); try { return n && n.type !== 'navigate' && +sessionStorage.getItem(note) || 0; } catch { return 0; } }; // only for coming back to the same page
const settleScroll = () => { if (!S || goes || finger) return; if (strips) { try { sessionStorage.setItem(note, at); } catch {} if (window.scrollY && !zoomed()) window.scrollTo(0, 0); return; } mine = Math.round(at * S.H); if (Math.abs(window.scrollY - mine) > 1) window.scrollTo(0, mine); };
function leave(n) { plays = false; root.classList.remove('zovet'); hurryAt = still = 0; was = at; way = Math.sign(n - at); at = n; goes = true; root.classList.toggle('dalshe', at > 0); send({ k: 'go', n }); beat(); }
function step(d) { // returns whether it was heard
  if (!S || !send) return false;
  if (goes) { if (d === way) return false; [at, was, way] = [was, at, -way]; wished = null; root.classList.toggle('dalshe', at > 0); send({ k: 'back' }); return true; }
  const t = performance.now(); if (d > 0 && at < S.end && (t < still || plays && !(hurryAt && t - hurryAt > 3500))) { if (t >= still && !hurryAt) { hurryAt = t; send({ k: 'skoree' }); } return true; } // what happens on the screen is brought to its end first
  if (d === way && t < after || at + d < 0 || at + d > S.end) return false; leave(at + d); return true;
}
function goTo(n) { n = Math.min(S.end, Math.max(0, n)); if (goes) wished = n; else if (n !== at) leave(n); else settleScroll(); } // far at once: the shortest way there
function stands(n) { at = n; goes = false; after = performance.now() + PAUSE; root.classList.toggle('dalshe', at > 0); const w = wished; wished = null; if (w !== null && w !== n) leave(w); else { settleScroll(); setTimeout(call, 60); } }
addEventListener('scroll', () => { // moved by somebody else: the bar at the side, a search on the page, a reader aloud
  if (strips) return settleScroll(); if (!S || Math.abs(window.scrollY - mine) < 2) return; clearTimeout(idle); idle = setTimeout(() => { if (Math.abs(window.scrollY - mine) >= 2) goTo(Math.round(window.scrollY / S.H)); }, 140);
}, { passive: true });
const zoomed = () => !!window.visualViewport && window.visualViewport.scale > 1.04, alive = () => root.classList.contains('zhivo');
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => root.classList.toggle('lupa', zoomed())); // a page looked at through a glass is moved by the finger as any other

// A wheel sends a stream: a push of a trackpad runs on for a second or two after the fingers are gone. A new gesture is a pause before it, a turn, or a push stronger
// than what was dying away. A wheel that is held and does not weaken takes one step after another, in the time of the passages.
const roll = { t: -1e9, sum: 0, used: false, sign: 0, power: 0, peak: 0, low: 1e9, since: 0, past: [] };
addEventListener('wheel', (e) => {
  if (!alive() || e.ctrlKey || zoomed()) return; e.preventDefault(); const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 600 : 1); if (!dy || Math.abs(e.deltaX) > Math.abs(dy) * 1.2) return;
  const t = performance.now(), gap = t - roll.t, sign = Math.sign(dy), quick = Math.abs(dy) / Math.min(60, Math.max(8, gap)); roll.t = t;
  const fresh = () => Object.assign(roll, { sum: 0, used: false, sign, power: quick, peak: quick, low: 1e9, past: [] });
  if (gap > 160 && (Math.abs(dy) > 3 || gap > 700) || sign !== roll.sign && Math.abs(dy) > 2) fresh(); else if (sign !== roll.sign) return;
  roll.power += (quick - roll.power) * 0.35; roll.sum += dy; roll.peak = Math.max(roll.peak, roll.power); roll.past.push([t, roll.power]); while (roll.past.length && t - roll.past[0][0] > 300) roll.past.shift();
  if (roll.used) {
    if (roll.power < roll.peak * 0.5) roll.low = Math.min(roll.low, roll.power);
    if (roll.power > Math.max(roll.low * 2.4, roll.low + 0.35)) fresh(); // pushed anew while the last push was dying away
    else if (t - roll.since > 1250 && roll.power > roll.peak * 0.5 && roll.past.length > 2 && t - roll.past[0][0] > 200 && roll.power > roll.past[0][1] * 0.85) { roll.used = false; roll.sum = dy * 9; } // still held
    else return;
  }
  if (Math.abs(roll.sum) >= 4) { roll.used = true; roll.since = t; roll.low = 1e9; roll.peak = roll.power; step(sign); }
}, { passive: false });
addEventListener('keydown', (e) => {
  if (!alive() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const far_ = { Home: 0, End: S && S.end }[e.key], d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]; if (far_ === undefined && !d) return; e.preventDefault(); if (!S) return; if (d) step(d); else goTo(far_);
});
document.addEventListener('focusin', (e) => { if (!S || !alive()) return; if (end.contains(e.target)) { if (at !== S.end) goTo(S.end); } else if (first.contains(e.target) && at) goTo(0); }); // whoever goes by the keyboard from link to link is taken along

// ─── hand ──────────────────────────────────────────────────────────────────
const far = (e) => Math.hypot(e.clientX - grab.C[0], e.clientY - grab.C[1]) / grab.r;
const point = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
const drop = () => { held = null; root.classList.remove('v-ruke'); };
// A finger that goes up or down turns the page over, a finger that leads round turns the flower. At the side of the flower both begin alike: there a quick straight one is a page.
addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || !alive() || zoomed()) return; finger = finger ? { off: true, id: e.pointerId } : { id: e.pointerId, x: e.screenX, y: e.screenY, rx: e.clientX - grab.C[0], ry: e.clientY - grab.C[1], t: e.timeStamp, end: e.screenY, way: 0, turns: false }; });
addEventListener('pointermove', (e) => {
  if (!finger || finger.off || e.pointerId !== finger.id || finger.turns) return; const x = e.screenX - finger.x, y = e.screenY - finger.y, l = Math.hypot(x, y);
  if (finger.way) { // the same finger may think better of it
    if ((e.screenY - finger.end) * finger.way < 0) finger.end = e.screenY; else if ((e.screenY - finger.end) * finger.way > 56 && step(-finger.way)) { finger.way = -finger.way; finger.end = e.screenY; }
    return;
  }
  if (l < 9 || Math.abs(y) < Math.abs(x) * 1.1) { if (l > 40 && held === e.pointerId) finger.turns = true; return; }
  if (held === e.pointerId) {
    const { rx, ry } = finger, r = Math.hypot(rx, ry), round = r < 40 ? 0 : Math.abs(rx * y - ry * x) / r / l, straight = Math.abs(y) / l, quick = l / Math.max(8, e.timeStamp - finger.t);
    if (!(straight > 0.8 && (round < 0.55 || quick > 0.5 && l > 22))) { if (l > 44 || e.timeStamp - finger.t > 260) finger.turns = true; return; }
  }
  const d = y < 0 ? 1 : -1; if (!step(d)) return; finger.way = d; finger.end = e.screenY; if (held === e.pointerId) { drop(); send({ k: 'cancel', id: e.pointerId, t: e.timeStamp }); }
});
// A touch that neither moved nor lingered turns the page as well: further, and at the left edge back. A link stays a link.
const TOUCH = { still: 10, short: 350, back: 0.3 };
// A mouse that clicks and does not drag goes further as well.
let press = null;
addEventListener('pointerdown', (e) => { press = e.pointerType === 'mouse' && !e.button && alive() ? { x: e.screenX, y: e.screenY, t: e.timeStamp } : null; });
addEventListener('pointerup', (e) => { const p = press; press = null; if (p && e.pointerType === 'mouse' && Math.hypot(e.screenX - p.x, e.screenY - p.y) < 6 && e.timeStamp - p.t < 400 && !(e.target.closest && e.target.closest('a,button'))) step(1); });
function touched(e) {
  const f = finger; if (e.type !== 'pointerup' || f.off || f.way || f.turns || Math.hypot(e.screenX - f.x, e.screenY - f.y) > TOUCH.still || e.timeStamp - f.t > TOUCH.short || e.target.closest && e.target.closest('a,button')) return;
  step(at && e.clientX < root.clientWidth * TOUCH.back ? -1 : 1);
}
for (const name of ['pointerup', 'pointercancel']) addEventListener(name, (e) => { if (finger && (finger.id === e.pointerId || finger.off)) { touched(e); if (finger.way) { quiet = e.timeStamp; } finger = null; settleScroll(); } });
let quiet = -1e9; addEventListener('click', (e) => { if (e.timeStamp - quiet < 80 && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true); // a swipe that began on a link is not a press
table.addEventListener('pointerdown', (e) => {
  if (!send || e.button || held !== null || goes || !grab.can || far(e) > 360) return;
  held = e.pointerId; try { table.setPointerCapture(held); } catch {}
  root.classList.add('v-ruke'); send({ k: 'down', id: held, ...point(e) });
});
table.addEventListener('pointermove', (e) => {
  if (!send) return; const mouse = e.pointerType === 'mouse';
  if (held === null) { if (!mouse) return; table.classList.toggle('mozhno', grab.can && far(e) < 330); if (grab.can) send({ k: 'move', mouse, ...point(e) }); return; }
  if (e.pointerId !== held) return;
  const more = e.getCoalescedEvents ? e.getCoalescedEvents().map(point) : []; send({ k: 'move', id: held, mouse, ...point(e), more: more.length ? more : undefined });
});
table.addEventListener('pointerleave', () => send && send({ k: 'leave' }));
for (const [name, k] of [['pointerup', 'up'], ['pointercancel', 'cancel']]) table.addEventListener(name, (e) => { if (e.pointerId !== held) return; const id = held; drop(); send({ k, id, t: e.timeStamp }); });

// ─── the page's own frames, for the worker to set its time by ──────────────
function pulse(t) { beating = 0; send({ k: 'beat', t }); if (!document.hidden && (going || goes)) beating = requestAnimationFrame(pulse); }
const beat = () => { if (!beating) beating = requestAnimationFrame(pulse); };
addEventListener('resize', () => send && send({ k: 'size', size: size() }));
document.addEventListener('visibilitychange', () => send && send({ k: 'hidden', on: document.hidden }));
calm.addEventListener('change', () => send && send({ k: 'calm', on: calm.matches }));

// ─── what the flower says back ─────────────────────────────────────────────
function hear(m) {
  if (m.k === 'go') { going = m.on; root.classList.toggle('idyot', going); if (going) beat(); }
  else if (m.k === 'grab') { grab = m; if (!m.can) table.classList.remove('mozhno'); }
  else if (m.k === 'free') drop();
  else if (m.k === 'ground') { root.style.backgroundColor = document.body.style.backgroundColor = m.colour; theme.content = m.colour; root.style.setProperty('--zemlya', m.colour); }
  else if (m.k === 'road') { S = m.S; if (!strips) road.style.height = m.h + 'px'; place(m); settleScroll(); call(); }
  else if (m.k === 'stoit') stands(m.n);
  else if (m.k === 'igra') { if (plays && !m.on && !goes) still = performance.now() + LOOK; plays = m.on; hurryAt = 0; call(); }
  else if (m.k === 'want') { if (chef) chef.want(m); else early.push(m.key); }
  else if (m.k === 'finale') { last = m.on; arrive(); }
  else if (m.k === 'canvas') { const was = canvas; old.push(was); canvas = lay(m.size, m.ratio, 1.2); const cv = hand(canvas); send({ k: 'canvas', canvas: cv, size: m.size }, cv === canvas ? [] : [cv]); }
  else if (m.k === 'laid') { const gone = old.splice(0); setTimeout(() => gone.forEach((c) => c.remove()), 120); }
  else if (m.k === 'meter') count(m.list);
  else if (m.k === 'answer') { seen = m.state; S = seen.S; waiting.get(m.id)(m.got); waiting.delete(m.id); }
}

// ─── start ─────────────────────────────────────────────────────────────────
// Pictures are unpacked and shrunk in a worker of their own and go from there straight to the one that draws: neither the page nor the drawing waits for them.
// They are shrunk by the processor, not by the graphics card, which has frames to show. A page without an address of its own (a file from the disk) may not do that; there the browser unpacks them behind the page's back, and the page only passes them on.
// First crumbs of all of them, they come with the page itself; then small copies, all in one file; then the full ones, in the order of the page.
function cook(F, out) {
  const page = typeof document !== 'undefined', kept = new Map(), load = page ? async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; } : async (u) => (await fetch(u)).blob();
  const raw = (pic) => { if (!kept.has(pic)) { const p = load(F.pics[pic]); kept.set(pic, p); p.catch(() => kept.delete(pic)); } return kept.get(pic); };
  const small = async (set) => { for (const k in set) { try { const bitmap = await createImageBitmap(await load(set[k])); out({ k: 'pic', mini: k, bitmap }, [bitmap]); } catch {} } };
  const all = async () => { await small(F.tiny); try { await small(typeof F.minis === 'string' ? await (await fetch(F.minis)).json() : F.minis); } catch {} if (!F.save) for (const k in F.pics) { try { await raw(k); } catch {} } };
  const want = async (m) => {
    const [w, h] = F.sizes[m.pic], [fx, fy, fw, fh] = m.from || [0, 0, 1, 1], k = Math.min(1, m.w / (fw * w)), W = Math.round(fw * w * k), H = Math.round(fh * h * k), rest = (ms) => new Promise((r) => setTimeout(r, ms)); // to the very points it will take
    try {
      const pic = await raw(m.pic); if (page) await pic.decode();
      const c = page ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : new OffscreenCanvas(W, H), x = c.getContext('2d', { alpha: false, willReadFrequently: !page }), whole = page ? pic : await createImageBitmap(pic);
      x.imageSmoothingQuality = 'high'; x.drawImage(whole, fx * w, fy * h, fw * w, fh * h, 0, 0, W, H); if (!page) whole.close(); await rest(page ? 40 : 0); // taken at once, it would make the one who draws wait until the graphics card has finished it
      const step = Math.max(64, Math.floor(250000 / W)); for (let y = 0; y < H; y += step) { const piece = await createImageBitmap(c, 0, y, W, Math.min(step, H - y)); out({ k: 'pic', key: m.key, piece, y, W, H, last: y + step >= H }, [piece]); await rest(10); } // by a strip at a time: a whole picture takes the drawing longer than a frame
      if (page) c.width = 0;
    } catch { setTimeout(() => out({ k: 'pic', key: m.key, bitmap: null }), 1500); } // no connection: it will be asked for again
  };
  return { all, want, load };
}
const larder = () => { const whole = (u) => u.startsWith('data:') ? u : new URL(u, location.href).href; return { tiny: FILES.tiny, minis: typeof FILES.minis === 'string' ? whole(FILES.minis) : FILES.minis, pics: Object.fromEntries(Object.entries(FILES.pics).map(([k, u]) => [k, whole(u)])), sizes: FILES.sizes, save: !!(navigator.connection && navigator.connection.saveData) }; };
let chef = null; const early = [], again = () => { for (const key of early.splice(0)) send({ k: 'pic', key, bitmap: null }); }; // asked for before anybody could answer
const byHand = () => { if (chef) return; chef = cook(larder(), (m, over) => send(m, over)); again(); chef.all(); };
function openKitchen(own) { // own: the drawing lives in a worker too
  if (!own) return byHand();
  try {
    const w = new Worker(URL.createObjectURL(new Blob([`const cook = ${cook}; onmessage = async (e) => { const { F, port } = e.data, chef = cook(F, (m, over) => port.postMessage(m, over)); try { (await createImageBitmap(await chef.load(Object.values(F.tiny)[0]))).close(); new OffscreenCanvas(1, 1).getContext('2d').fill(); } catch { return postMessage(0); } port.onmessage = (x) => chef.want(x.data); postMessage(1); chef.all(); };`], { type: 'text/javascript' }))), c = new MessageChannel();
    const no = () => { w.terminate(); byHand(); }; w.onerror = no; w.onmessage = (e) => { if (e.data) { send({ k: 'kitchen', port: c.port2 }, [c.port2]); again(); } else no(); }; w.postMessage({ F: larder(), port: c.port1 }, [c.port1]);
  } catch { byHand(); }
}
async function things(test) {
  const fonts = await Promise.all(FILES.fonts.map(async (f) => ({ range: f.range, bytes: (await bytes(f.url)).buffer })));
  if (FILES.fonts[0].url.startsWith('data:')) for (const f of fonts) document.fonts.add(new FontFace('Onest', f.bytes.slice(0), { weight: '100 900', unicodeRange: f.range }));
  return [{ k: 'things', test, fonts }, fonts.map((f) => f.bytes)];
}
document.fonts.ready.then(() => placed && place(placed)); document.fonts.addEventListener('loadingdone', () => placed && place(placed)); // the words of the page are measured in their own face
const fresh = () => { const z = size(); return lay(z, Math.min(z.ratio || 1, 3, Math.sqrt(9e6 / (z.W * z.H)))); };
const lines = { lines: FILES.lines, sizes: FILES.sizes, words: { ...WORDS, scene: FILES.scene } };
let hand = (c) => c; // how a canvas is given away
function begin(to, cv, over) { send = to; at = strips ? noted() : Math.round(window.scrollY / (whole.clientHeight || 1)); root.classList.toggle('dalshe', at > 0); send({ k: 'begin', canvas: cv, size: size(), n: at, calm: calm.matches, hidden: document.hidden, meter }, over); if (meter) box(); setTimeout(() => openKitchen(api.engine === 'поток'), 0); }
const inline = el('cvetok-potok'), source = inline ? URL.createObjectURL(new Blob([inline.textContent], { type: 'text/javascript' })) : FILES.potok;
async function here() { // no worker or no canvas for it: the same flower on the page itself
  if (!window.yadro) await new Promise((ok, no) => { const x = document.createElement('script'); x.src = source; x.onload = ok; x.onerror = no; document.head.append(x); });
  const core = window.yadro(lines, (m) => queueMicrotask(() => m.k === 'can' || m.k === 'cannot' ? begin(core, canvas = fresh()) : hear(m)), { base, own: false, framed: window.self !== window.top, strips });
  api.engine = 'страница'; core((await things(false))[0]);
}
function there() {
  const w = new Worker(source); let begun = false;
  const back = () => { if (!begun) { begun = true; w.terminate(); here().catch(plain); } };
  w.onerror = back; w.onmessage = (e) => {
    if (begun) return hear(e.data); if (e.data.k !== 'can') return back();
    begun = true; let cv; canvas = fresh(); hand = (c) => c.transferControlToOffscreen(); try { cv = hand(canvas); } catch { hand = (c) => c; canvas.remove(); w.terminate(); return here().catch(plain); }
    api.engine = 'поток'; begin((m, over) => w.postMessage(m, over || []), cv, [cv]);
  };
  w.postMessage({ k: 'env', lines, env: { base, own: webkit, framed: window.self !== window.top, strips } }); things(true).then((x) => w.postMessage(...x), plain);
}
const plain = () => { send = S = null; root.classList.remove('zhivo'); }; // nothing works out: the page is simply read

// ─── for looking at single moments, and the meter ──────────────────────────
const ask = (what, ...args) => new Promise((r) => { const id = ++asked; waiting.set(id, r); send({ k: 'probe', id, what, args }); });
const api = window.__cvetok = {
  engine: '', ask, step, goTo, still: (n, turn, sec) => ask('still', n, turn, sec), spun: (w, secs, stopped) => ask('spun', w, secs, stopped), draw: () => ask('draw'), wake: () => ask('wake'), freeze: () => ask('freeze'), photo: () => ask('photo'), log: () => ask('log'), look: () => ask('look').then(() => seen),
  get S() { return S; }, get at() { return { at, was, goes }; }, get now() { return seen.now; }, get busy() { return going; }, wheel: { get turn() { return seen.wheel && seen.wheel.turn; }, get speed() { return seen.wheel && seen.wheel.speed; }, set speed(v) { ask('speed', v); } }, meter: { list },
};
let label = null;
function box() { label = document.createElement('output'); label.id = 'zamer'; document.body.append(label); }
function count(more) {
  list.push(...more); if (list.length > 20000) list.splice(0, 5000);
  const a = list.slice(-240).map((x) => x[0]), sum = a.reduce((x, y) => x + y, 0); if (label && a.length) label.textContent = `${api.engine}: ${Math.round(a.length / sum * 1000)} в секунду, худший промежуток ${Math.max(...a).toFixed(0)} мс`;
}
if (window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen && !location.hash.includes('stranica')) { try { there(); } catch { here().catch(plain); } } else here().catch(plain);
})();
