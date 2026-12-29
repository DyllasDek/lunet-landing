// ─── pictures ──────────────────────────────────────────────────────────────
// A small copy of every picture is here from the very beginning, so a window is never empty however fast the page is scrolled. The full ones come one by
// one while the visitor looks at the flower, are shrunk once, point for point as they lie on the screen, and melt in. Those far away are let go.
const shelf = new Map(), asked = new Set(), minis = new Map(), MELT = 180; let tending = 0, melting = 0, kitchen = null; // kitchen: a worker of its own that unpacks and shrinks the pictures
const wantsOf = (x) => Object.values(x.prints || {});
const sizeOf = (pr) => { const d = Math.min(S.dpr, (pr.max || 1e9) / pr.w); return [Math.round(pr.w * d), Math.round(pr.h * d)]; };
const keyOf = (pr) => [pr.pic, ...sizeOf(pr), pr.from || ''].join();
function tend(force) { // one step of the work at a time: the things that lie nearest on the way are kept, the others are let go
  const all = S.things, here = clamp((walk.plan ? walk.to : walk.leg.a) - 1, 0, all.length - 1), urgent = now && now.q > 0, far = (x) => Math.abs(x.n - here - 0.1), keep = new Set();
  let job = null; for (const x of all.slice().sort((x, y) => far(x) - far(y))) if (Math.abs(x.n - here) <= (S.tall ? 1 : x.near || 2)) for (const pr of wantsOf(x)) { const k = keyOf(pr); keep.add(k); if (!shelf.has(k) && !job && !asked.has(k)) job = { k, pr, n: x.n }; }
  for (const [k, v] of shelf) if (!keep.has(k)) { v.pic.close && v.pic.close(); shelf.delete(k); }
  if (job && !asked.size && (force || !going || urgent && Math.abs(job.n - here) < 1 || clockNow() - tending > 50)) { tending = clockNow(); asked.add(job.k); const [w, h] = sizeOf(job.pr); const want = { k: 'want', pic: job.pr.pic, key: job.k, w, h, from: job.pr.from }; if (kitchen) kitchen.postMessage(want); else post(want); }
}
const tray = new Map(); // pictures that are still coming, strip by strip
function gather(m) {
  let t = tray.get(m.key); if (!t) { const c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: m.W, height: m.H }) : new OffscreenCanvas(m.W, m.H); tray.set(m.key, t = { c, x: c.getContext('2d', { alpha: false }) }); }
  t.x.drawImage(m.piece, 0, m.y); m.piece.close && m.piece.close(); if (!m.last) return null; tray.delete(m.key); return t.c.transferToImageBitmap ? t.c.transferToImageBitmap() : t.c;
}
function arrive(m) {
  if (m.piece) { const bitmap = gather(m); if (!bitmap) return; m = { key: m.key, bitmap }; }
  if (m.mini) { const was = minis.get(m.mini); if (was && was.width >= m.bitmap.width) return m.bitmap.close && m.bitmap.close(); minis.set(m.mini, m.bitmap); if (now && now.q > 0.4) wake(); return; }
  asked.delete(m.key); landed++; if (!m.bitmap) return;
  if (S.things.some((a) => wantsOf(a).some((x) => keyOf(x) === m.key))) { const seen = now.q > 0.4; shelf.set(m.key, { pic: m.bitmap, born: seen && !frozen ? clockNow() : -1e9 }); if (seen) melting = clockNow() + MELT + 40; } else m.bitmap.close && m.bitmap.close();
  if (frozen) show(clockNow(), performance.now()); else if (now.q > 0.4) wake(); tend(frozen);
}
const picOf = (pr) => { const got = shelf.get(keyOf(pr)), s = got ? got.pic : minis.get(pr.pic); return s ? [s, 0, 0, s.width, s.height] : null; }; // the picture as it is now, to be laid anywhere
const blit = (pic, ...where) => pic && ctx.drawImage(...pic, ...where);
function put(pr, x, y, w = pr.w, h = pr.h) {
  const got = shelf.get(keyOf(pr)), d = S.dpr, t = got ? (clockNow() - got.born) / MELT : 0, exact = w === pr.w; if (exact) { x = Math.round(x * d) / d; y = Math.round(y * d) / d; w = Math.round(w * d) / d; h = Math.round(h * d) / d; }
  if (t < 1) { const s = minis.get(pr.pic), [fx, fy, fw, fh] = pr.from || [0, 0, 1, 1]; if (s) ctx.drawImage(s, fx * s.width, fy * s.height, fw * s.width, fh * s.height, x, y, w, h); }
  if (got) { const g = ctx.globalAlpha; if (t < 1) ctx.globalAlpha = g * clamp(t, 0, 1); ctx.drawImage(got.pic, x, y, w, h); ctx.globalAlpha = g; }
}

