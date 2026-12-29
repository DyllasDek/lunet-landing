// The strips a phone browser keeps above and below the page take the colour of what lies next to them.
// The page repaints itself for that and may lose a frame, so where there are no such strips it is asked to only when the page stands.
let ground = NIGHT, soil = NIGHT;
function paintGround(colour) { soil = colour; }
function bury(rests) { if (rests && soil !== ground) { ground = soil; post({ k: 'ground', colour: ground }); } }

// ─── the one who has not come yet ──────────────────────────────────────────
const guest = makeCloak({ ...DATA.cloaks[1], colour: '#FF6A3D' }, 1); guest.want = 0; guest.g = 0;
function poseGuest(out) {
  const L = S.last, e = now.end, phi = L.turn, cs = Math.cos(phi), sn = Math.sin(phi), hx = guest.headUp[0] * 1.2, hy = guest.headUp[1] * 1.2, px = hx * cs - hy * sn, py = hx * sn + hy * cs;
  for (let j = 0; j < NN; j++) { const g = smooth(0, 1, guest.g * 1.7 - 0.7 * NODE_U[j]), s = lerp(0.12, 1, g), x = guest.arm[j][0] * s, y = guest.arm[j][1] * s; out[2 * j] = px + x * cs - y * sn; out[2 * j + 1] = py + x * sn + y * cs; }
  guest.q = 0; guest.s = guest.hs = 1; guest.phi = phi; guest.hx = px; guest.hy = py; guest.e = e;
}
let seatLine = null, seatLong = 0;
const plus = () => { ctx.beginPath(); ctx.rect(-19, -4.6, 38, 9.2); ctx.rect(-4.6, -19, 9.2, 38); ctx.fill(); };
function drawSeat(e) { // an empty place: a bold outline with a sign no one wears yet, and cloth that comes when a hand is near
  if (e <= 0 && guest.g <= 0) return; // before its time it is not there at all: its dark round used to pass over the moon
  const L = S.last, k = S.k, x = S.C[0] + guest.hx * k, y = S.C[1] + guest.hy * k, g = guest.g;
  if (!seatLine) {
    const c = guest, p = new Path2D(), P = c.pts, cs = Math.cos(-STEP), sn = Math.sin(-STEP), up = (i) => { const q = P[i]; return [q[0] * cs - q[1] * sn - c.headUp[0], q[0] * sn + q[1] * cs - c.headUp[1]]; };
    const a = up(0); p.moveTo(...a); for (let i = 1; i < c.outline; i += 3) p.bezierCurveTo(...up(i), ...up(i + 1), ...up(i + 2)); p.closePath(); seatLine = p;
    let q = a; for (let i = 1; i < c.outline; i += 3) { const b = [q, up(i), up(i + 1), up(i + 2)]; let was = q; for (let n = 1; n <= 8; n++) { const z = at(b, n / 8); seatLong += Math.hypot(z[0] - was[0], z[1] - was[1]); was = z; } q = b[3]; }
  }
  const pen = 5.4, gap = 52 + pen / 2; // the line goes round the head as the cloth of the others does: along the cloak, and by an arc where the head is
  ctx.save(); ctx.translate(x, y); ctx.rotate(L.turn); ctx.scale(k, k); ctx.strokeStyle = MOON; ctx.lineWidth = pen; ctx.lineJoin = 'round';
  ctx.save(); ctx.beginPath(); ctx.rect(-900, -900, 1800, 1800); ctx.arc(0, 0, gap, 0, TAU, true); ctx.clip('evenodd'); if (e < 1) ctx.setLineDash([seatLong * e, seatLong]); ctx.stroke(seatLine); ctx.restore();
  ctx.save(); ctx.clip(seatLine); ctx.beginPath(); ctx.arc(0, 0, gap, -Math.PI / 2 - Math.PI * smooth(0.5, 1, e), -Math.PI / 2 + Math.PI * smooth(0.5, 1, e)); ctx.stroke(); ctx.restore(); ctx.restore();
  if (g > 0.01) { weave(guest, k); drawCloak(guest); drawFolds(guest, 1, -1); }
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(0, 0, 52 * Math.max(smooth(0, 0.4, e), smooth(0, 0.5, g)), 0, TAU); ctx.fill();
  const r = 39.7 * smooth(0, 0.4, e); ctx.fillStyle = MOON; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); if (g > 0) { ctx.fillStyle = guest.colour; ctx.beginPath(); ctx.arc(0, 0, r * smooth(0, 0.5, g), 0, TAU); ctx.fill(); }
  ctx.scale(r / 39.7, r / 39.7); ctx.fillStyle = NIGHT; plus(); ctx.restore();
}

let restless = false;
function draw() {
  const { W, H, dpr } = S, big = now.act >= 0 ? cloaks[now.who] : null, a = big ? S.acts[now.act] : null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
  const L = big && a.list[now.i], N = big && a.list[now.j], full = L && L.full ? now.g <= 0.5 : !!(N && N.full) && now.g > 0.5; // the fight takes the whole window: the bars of a phone are dark from the first moment it opens
  if (peek.t < 0) paintGround(now.covered && !full ? big.colour : NIGHT); // what only looks out does not repaint the bars
  for (const c of cloaks) if (!c.away) weave(c, S.k);
  if (!now.covered) {
    drawMoon(now.moon, S.k);
    // every hem lies over the back of the next one, all the way round
    const loose = big && a.pleat && now.q > 0.02, order = [1, 0, 4, 3, 2].filter((i) => !cloaks[i].away && !(loose && i === big.i)); // only the cloth that spreads itself is over all the others
    if (now.end > 0) drawSeat(smooth(0.42, 1, now.end));
    for (const i of order) { drawCloak(cloaks[i]); drawFolds(cloaks[i], 1, -1); }
    if (restless && !now.end && !cloaks[1].away && !(loose && big.i === 1)) {
      const c = cloaks[1], x = now.hub.x * S.k, y = now.hub.y * S.k, g = Math.atan2(c.hy * S.k - y, c.hx * S.k - x); ctx.save(); ctx.beginPath(); ctx.moveTo(S.C[0] + x, S.C[1] + y); ctx.arc(S.C[0] + x, S.C[1] + y, 420 * S.k * now.hub.s, g + 0.55, g + 2.4); ctx.closePath(); ctx.clip();
      drawCloak(c); drawFolds(c, 1, -1); ctx.restore();
    }
    if (loose && now.q <= 0.3) { drawCloak(big); drawFolds(big, 1, a.foldNo); } // the heads of all lie over the cloth of all
    for (const i of order) if (!big || i !== big.i) drawHead(cloaks[i]); // the one that opens draws its own
  }
  if (big) { drawAct(a, big, now.q); if (a.pleat) drawHead(big); }
  if (!now.covered) drawTitle(walk.leg.a ? 2 * H : walk.t * 1.13 * H);
}
