// The page: it listens to the hand and the scroll, paints the browser's own strips and keeps out of the drawing.
(() => {
const table = document.getElementById('polotno'), road = document.getElementById('doroga'), probe = document.getElementById('vidno'), root = document.documentElement;
const theme = document.querySelector('meta[name=theme-color]'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const base = performance.timeOrigin, webkit = /^Apple/.test(navigator.vendor), meter = location.hash.startsWith('#zamer');
const el = (id) => document.getElementById(id), text = (id) => el(id).textContent;
const FILES = JSON.parse(text('cvetok-faily')); // where everything lies: addresses on the site, the files themselves in the single page
const bytes = async (url) => url.startsWith('data:') ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)) : new Uint8Array(await (await fetch(url)).arrayBuffer());
const size = () => ({ W: table.clientWidth, H: table.clientHeight, seen: probe.clientHeight || table.clientHeight, ratio: window.devicePixelRatio });

let canvas = null, old = [];
function lay(z, ratio, spare = 1) { // a canvas with the picture's own size, cut off by the window
  const c = document.createElement('canvas'), full = (side, most) => Math.round((z.W * z.H * ratio * ratio > 7e6 ? side : Math.max(side, Math.min(side * spare, most))) * ratio);
  c.width = full(z.W, screen.width); c.height = full(z.H, screen.height); c.style.width = c.width / ratio + 'px'; c.style.height = c.height / ratio + 'px'; table.append(c); return c;
}
let send = null, grab = { can: false, C: [0, 0], r: 1 }, held = null, going = false, beating = 0, until = 0, S = null, seen = {}, asked = 0;
const waiting = new Map(), list = [];

// ─── the page's own words and links ────────────────────────────────────────
// The words stand in the markup, the drawing takes them from there.
const seat = el('mesto'), end = el('konec'), big = el('krupno'), low = el('melko'), parts = [...document.querySelectorAll('.akt')], first = el('verh');
const WORDS = {
  first: { line: text('pervaya') }, acts: parts.map((x) => [...x.querySelectorAll('.vesch')].map((v) => ({ big: v.querySelector('h2').textContent, small: v.querySelector('p').textContent, list: [...v.querySelectorAll('li')].map((l) => l.textContent) }))),
  end: { big: big.textContent, button: seat.textContent, small: low.querySelector('p').textContent },
};
const stand = el('mesta'); let placed = null, last = false;
// The words of the end stand still and appear in their places when the flower has made room for them. When, the flower says.
const arrive = () => end.classList.toggle('prishlo', last);
end.addEventListener('focusin', () => { if (S && window.scrollY < S.t.F1 * S.H - 2) window.scrollTo(0, S.t.F1 * S.H); });
function place(m) { // the end stands where the last window of the page stands, the link right in the empty place
  placed = m; const e = m.end, z = m.S, set = (x, css) => Object.assign(x.style, css); root.style.setProperty('--m', z.m + 'px'); root.style.setProperty('--fs', (z.tall ? 17 : 18) + 'px'); first.classList.toggle('stolbik', z.tall);
  const track = 0.62 * z.H; set(end, { top: e.top - track + 'px', height: z.H + track + 'px' }); set(stand, { height: z.H + 'px' }); end.classList.toggle('sboku', !z.tall); arrive(); const [px, py, ph, mid] = e.pill; set(seat, { left: px + 'px', top: py - ph / 2 + 'px', height: ph + 'px', fontSize: e.fs + 'px', padding: `0 ${ph * 0.45}px`, minWidth: (e.least || 0) + 'px' });
  if (mid) seat.style.left = px - seat.offsetWidth / 2 + 'px';
  const at = seat.offsetLeft; ['--x', '--y', '--w', '--h'].forEach((k, i) => seat.style.setProperty(k, e.hit[i] - (i === 0 ? at : i === 1 ? py - ph / 2 : 0) + 'px')); // the empty place itself answers as well
  set(big, { left: e.x + 'px', width: e.w + 'px', fontSize: e.big + 'px', top: (e.up || e.low) + 'px', transform: e.up ? 'translateY(-100%)' : 'none' });
  set(low, { left: e.x + 'px', width: e.w + 'px', fontSize: e.small + 'px', top: (e.up ? e.low : e.low + big.offsetHeight) + 'px' });
  parts.forEach((x, i) => { x.style.top = z.t.acts[i].b * z.H + 'px'; }); end.classList.add('gotov');
}
const guest = (on) => send && send({ k: 'guest', on });
for (const [name, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) seat.addEventListener(name, () => guest(on || seat.matches(':focus-visible')));

// ─── hand ──────────────────────────────────────────────────────────────────
const far = (e) => Math.hypot(e.clientX - grab.C[0], e.clientY - grab.C[1]) / grab.r;
const point = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
const drop = () => { held = null; root.classList.remove('v-ruke'); };
table.addEventListener('pointerdown', (e) => {
  if (!send || e.button || held !== null || !grab.can || far(e) > 360) return;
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

// ─── scroll, and the page's own frames for the worker to set its time by ───
function pulse(t) {
  beating = 0; send({ k: 'beat', t, y: window.scrollY });
  if (!document.hidden && (going || performance.now() < until)) beating = requestAnimationFrame(pulse);
}
const beat = () => { if (!beating) beating = requestAnimationFrame(pulse); };
addEventListener('scroll', (e) => { if (!send) return; until = performance.now() + 250; send({ k: 'scroll', t: e.timeStamp, y: window.scrollY }); beat(); }, { passive: true });
addEventListener('resize', () => send && send({ k: 'size', size: size() }));
document.addEventListener('visibilitychange', () => send && send({ k: 'hidden', on: document.hidden }));
calm.addEventListener('change', () => send && send({ k: 'calm', on: calm.matches }));

// ─── what the flower says back ─────────────────────────────────────────────
function hear(m) {
  if (m.k === 'go') { going = m.on; root.classList.toggle('idyot', going); if (going) beat(); }
  else if (m.k === 'grab') { grab = m; if (!m.can) table.classList.remove('mozhno'); }
  else if (m.k === 'free') drop();
  else if (m.k === 'ground') { root.style.backgroundColor = document.body.style.backgroundColor = m.colour; theme.content = m.colour; }
  else if (m.k === 'road') { S = m.S; road.style.height = m.h + 'px'; place(m); if (m.y != null) { window.scrollTo(0, m.y); send({ k: 'placed', y: window.scrollY }); } }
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
function begin(to, cv, over) { send = to; send({ k: 'begin', canvas: cv, size: size(), y: window.scrollY, calm: calm.matches, hidden: document.hidden, meter }, over); if (meter) box(); setTimeout(() => openKitchen(api.engine === 'поток'), 0); }
const inline = el('cvetok-potok'), source = inline ? URL.createObjectURL(new Blob([inline.textContent], { type: 'text/javascript' })) : FILES.potok;
async function here() { // no worker or no canvas for it: the same flower on the page itself
  if (!window.yadro) await new Promise((ok, no) => { const x = document.createElement('script'); x.src = source; x.onload = ok; x.onerror = no; document.head.append(x); });
  const core = window.yadro(lines, (m) => queueMicrotask(() => m.k === 'can' || m.k === 'cannot' ? begin(core, canvas = fresh()) : hear(m)), { base, own: false, framed: window.self !== window.top });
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
  w.postMessage({ k: 'env', lines, env: { base, own: webkit, framed: window.self !== window.top } }); things(true).then((x) => w.postMessage(...x), plain);
}
const plain = () => root.classList.remove('zhivo'); // nothing works out: the page is simply read

// ─── for looking at single moments, and the meter ──────────────────────────
const ask = (what, ...args) => new Promise((r) => { const id = ++asked; waiting.set(id, r); send({ k: 'probe', id, what, args }); });
const api = window.__cvetok = {
  engine: '', ask, still: (p, turn) => ask('still', p, turn), spun: (w, secs, stopped) => ask('spun', w, secs, stopped), draw: () => ask('draw'), wake: () => ask('wake'), freeze: () => ask('freeze'), photo: () => ask('photo'), log: () => ask('log'), look: () => ask('look').then(() => seen),
  get S() { return S; }, get now() { return seen.now; }, get busy() { return going; }, wheel: { get turn() { return seen.wheel && seen.wheel.turn; }, get speed() { return seen.wheel && seen.wheel.speed; }, set speed(v) { ask('speed', v); } }, meter: { list },
};
let label = null;
function box() { label = document.createElement('output'); label.id = 'zamer'; document.body.append(label); }
function count(more) {
  list.push(...more); if (list.length > 20000) list.splice(0, 5000);
  const a = list.slice(-240).map((x) => x[0]), sum = a.reduce((x, y) => x + y, 0); if (label && a.length) label.textContent = `${api.engine}: ${Math.round(a.length / sum * 1000)} в секунду, худший промежуток ${Math.max(...a).toFixed(0)} мс`;
}
if (window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen && !location.hash.includes('stranica')) { try { there(); } catch { here().catch(plain); } } else here().catch(plain);
})();
