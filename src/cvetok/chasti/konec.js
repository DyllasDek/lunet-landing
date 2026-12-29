// ─── the end: there is room for one more ───────────────────────────────────
// Six places now, and one of them is only an outline: the place is the button. The words are the page's own and come up with it.
function lastScreen() {
  const { m, W, H, seen, cap, low } = columns(), rad = (deg) => deg * Math.PI / 180;
  const pill = (fs, h, room) => { face(fs, 600); return Math.min(fs, fs * (room - h * 0.9) / ctx.measureText(WORDS.end.button).width); };
  if (S.tall) { // on a phone the strip with the clock cuts straight, so there the upper cloak is seen whole
    const h = clamp(low * 3.3, 50, 68); face(cap, 600); const n = breakUp(WORDS.end.big, W - 2 * m).length; face(low, 500); const s = breakUp(WORDS.end.small, W - 2 * m).length, text = n * cap * 1.07 + s * low * 1.42 + low * 3.4 + h + m * 1.6;
    const up = env.strips ? 332 : 280, k = clamp((seen - text - m) / (up + 336), 0.5, W / 400), C = [W / 2, up * k + Math.max(0, (seen - text - m - (up + 336) * k) / 2)], y = C[1] + 344 * k; // the button stands under the empty place, not on it
    return { k, C, shift: [0, -12, -24, 24, 12].map(rad), turn: Math.PI, link: { pill: [C[0], y + h / 2, h, true], least: 212 * k, fs: pill(low * 1.2, h, W - 2 * m), hit: [C[0] - 104 * k, C[1] + 128 * k, 200 * k, 160 * k], x: m, w: W - 2 * m, low: y + h + m * 0.8, big: cap, small: low } };
  }
  const k = Math.min(H / 706, W / 800, (W - m - clamp(W * 0.3, 236, 330)) / 592), C = [Math.max(W * lerp(0.3, 0.36, smooth(1.3, 1.8, W / H)), 246 * k), H * 0.5 + 10 * k], x = C[0] + 346 * k, px = x, h = 66 * k;
  return { k, C, shift: [-30, -42, 6, -6, -18].map(rad), turn: Math.PI / 2, link: { pill: [px, C[1], h, false], fs: pill(clamp(21 * k, 18, 34), h, W - m - px), hit: [C[0] + 130 * k, C[1] - 96 * k, 166 * k, 206 * k], x, w: W - m - x, up: C[1] - 128 * k, low: C[1] + 120 * k, big: cap * 0.96, small: low * 1.06 } };
}
