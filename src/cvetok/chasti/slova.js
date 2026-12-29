// ─── words ─────────────────────────────────────────────────────────────────
const face = (size, weight) => { ctx.font = `${weight} ${size}px Onest, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = (weight > 550 ? -0.025 * size : 0).toFixed(2) + 'px'; };
const glue = (t) => t.replace(/(^|[\s(])((?!(?:он|мы|ты|вы|я|их|её) )[а-яёa-z]{1,2}|для|без|или|его|как|что) /gi, '$1$2\u00a0').replace(/ (же|ли|бы)(?=[\s,.])/g, '\u00a0$1'); // no lonely preposition at the end of a line
function breakUp(text, width) { // as few lines as fit, and of the most even length
  const words = glue(text).split(' '), n = words.length, one = ctx.measureText(' ').width, w = words.map((x) => ctx.measureText(x).width), cost = Array(n + 1).fill(1e18), from = Array(n + 1).fill(0), count = Array(n + 1).fill(0); cost[0] = 0;
  for (let i = 1; i <= n; i++) { let sum = -one; for (let j = i - 1; j >= 0; j--) { sum += one + w[j]; if (sum > width && j < i - 1) break; const c = cost[j] + 1e7 + (width - Math.min(sum, width)) ** 2 * (i === n ? 0.6 : 1); if (c < cost[i]) { cost[i] = c; from[i] = j; count[i] = count[j] + 1; } } }
  const out = []; for (let i = n; i > 0; i = from[i]) out.unshift(words.slice(from[i], i).join(' ')); return out;
}
// The big words take the size at which they fit into their lines, the small ones stay readable. The box says where they stand and from which edge they grow.
function words(text, box) {
  const { x, w, lines = 3, max, min = 24, small, gap = 0.62, em = 27 } = box; let fs = max, big;
  for (; ; fs *= 0.965) { face(fs, 600); big = breakUp(text.big, w); const wide = Math.max(...big.map((s) => ctx.measureText(s).width)); if (fs <= min || big.length <= lines && wide <= w) break; }
  face(small, 500); const lh = fs * 1.07, sl = small * 1.42, low = breakUp(text.small, Math.min(w, small * em)), h = big.length * lh + fs * gap + low.length * sl;
  const y = box.bottom !== undefined ? box.bottom - h + (sl - small) * 0.5 : box.top;
  face(fs, 600); const wide = Math.max(...big.map((s) => ctx.measureText(s).width));
  const t = { x, y, w, h, fs, lh, big, small, sl, low, lowY: y + big.length * lh + fs * gap };
  face(fs, 600); t.rows = big.map((s, i) => ({ s, i, big: true, w: ctx.measureText(s).width })); face(small, 500); t.rows.push(...low.map((s, i) => ({ s, i, w: ctx.measureText(s).width }))); return t;
}
const baseOf = (t, row) => row.big ? t.y + t.fs * 0.86 + row.i * t.lh : t.lowY + t.small * 0.95 + row.i * t.sl;
function rowAt(t, row, dx, dy) { face(row.big ? t.fs : t.small, row.big ? 600 : 500); ctx.fillText(row.s, t.x + dx, baseOf(t, row) + dy); }
function write(t, colour, share = 1) { // share: how many of its lines are still there
  ctx.fillStyle = colour; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; t.rows.slice(0, Math.ceil(t.rows.length * share)).forEach((row) => rowAt(t, row, 0, 0)); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
// The words come out from behind the window, and only by whole lines: while a line would show a scrap of itself, it is not there yet.
function speak(t, e, from, edge) {
  if (e <= 0) return; ctx.fillStyle = NIGHT; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const step = Math.min(0.07, 0.48 / t.rows.length);
  t.rows.forEach((row, n) => {
    const own = smooth(n * step, n * step + 0.52, e), size = row.big ? t.fs : t.small; let dx = 0, dy = 0, here = 1;
    if (from === 'below') { dy = (1 - soft(e)) * (edge - t.y); here = part(edge - size * 0.25 - baseOf(t, row) - dy, 0, size * 0.5); if (here <= 0) return; }
    else if (from === 'floor') dy = (1 - soft(e)) * (S.H - t.y + 8);
    else if (!own) return;
    else dx = (1 - own) * (from === 'left' ? Math.min(0, edge + S.m * 0.75 - t.x) : Math.max(0, edge - 12 - t.x - row.w));
    if (here < 1) { ctx.save(); ctx.globalAlpha *= here; rowAt(t, row, dx, dy); ctx.restore(); } else rowAt(t, row, dx, dy);
  });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
const clipTo = (x, y, w, h) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); };

