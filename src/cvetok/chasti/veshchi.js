// ─── the things themselves ─────────────────────────────────────────────────
// lay: where the words and the windows are and which pictures are needed; draw: what lies behind the window; more: further windows of the same thing.
// st goes from 0 to 1 while the thing is looked at, everything moves only with the scroll and comes back with it.
const topWords = (text, more) => { const { m, W, cap, low } = columns(); return words(text, { x: m, w: W - 2 * m, top: m + 12, max: cap, small: low, lines: 4, ...more }); };
const lowWords = (text, more) => { const { m, W, H, seen, cap, low } = columns(); return S.tall ? words(text, { x: m, w: W - 2 * m, bottom: seen - m, max: cap, small: low, lines: 4, ...more }) : words(text, { x: m, w: W - 2 * m, bottom: H - m, max: cap * 0.92, small: low, lines: 2, gap: 0.4, em: 36, ...more }); };
const overWords = (t) => { const { m, W } = columns(); return box(m, m, W - 2 * m, t.y - (S.tall ? 2 : 1.9) * m, S.tall ? 22 : 24); }; // everything above the words is a window
const fill = (b, colour) => { ctx.fillStyle = colour; ctx.fillRect(b.x, b.y, b.w, b.h); };
const PEEP = { first: 0, each: 0.24, len: 2.55 }; // seconds: when the first of the eight windows is cut, how soon after it every next one, and all of it
const SAID = [0.7, 1.7, 2.9]; // when the next lines of the talk come, seconds
const CHANGE = { tav: [0, 0, 0.5, 1.4], str: [2, 2.7, 2.9, 3.7], bru: [4.2, 4.9, 5, 5.7] }; // seconds: when every record opens and when it changes
const turnOf = (n, t) => smooth(CHANGE[n][2], CHANGE[n][3], t);

const ev = (a, i = 0) => time(a, i) / beatsOf(a)[i].len; // 0…1 of what happens by itself

const THINGS = {
  hero: { // the ring closes round a number and opens into what it is made of
    beats: [{ len: 1.9 }],
    lay(text) {
      const { m, W, H, seen, cap, low } = columns(), a = {}, long = tallOf('sheet'); let top = 0;
      if (S.tall) {
        top = 0.185; a.t = topWords(text); const y = a.t.y + a.t.h + cap * 0.7, w = Math.min(W - 2 * m, (seen - y - m * 0.8) / 1.28);
        a.b = box((W - w) / 2, y, w, Math.min(w * (long - top * long), seen - y - m * 0.8), Math.min(30, w * 0.075)); a.from = 'below'; a.edge = y;
        const kd = tallOf('kd'), low_ = (h) => Math.min(a.b.h - h - w * 0.045, w * 0.86); let ch = Math.min(w * 0.86 * kd, w * 0.6); if (low_(ch) < w * 0.83) ch = w * 0.72 * kd; // in a low window the card stands beside the number, or it would lie on it
        const cw = ch / kd; a.card = box(a.b.x + w - cw - w * 0.045, a.b.y + low_(ch), cw, ch, ch * 0.081);
      } else {
        const h = Math.min(H - 2 * m, 960), w = h / long, x = Math.min(Math.max(m + cap * 9.6 + w, W * 0.9), W - m) - w;
        a.b = box(x, (H - h) / 2, w, h, Math.min(30, w * 0.075)); a.t = words(text, { x: m, w: x - 2 * m, bottom: a.b.y + h, max: cap, small: low }); a.from = 'right'; a.edge = x;
        const kd = tallOf('kd'), cw = Math.min((x - 2 * m) * 0.84, 620, (a.t.y - a.b.y - m) / kd); a.card = box(m, a.b.y, cw, cw * kd, cw * kd * 0.081);
      }
      const up = top * long * a.b.w, cx = a.b.x + a.b.w / 2; a.num = [a.b.x + a.b.w * 0.0845, a.b.y - up + a.b.w * long * 0.515, a.b.w * 0.058]; a.six = [a.card.x + a.card.w - a.card.h * 0.169, a.card.y + a.card.h * 0.16];
      a.prints = { sheet: { pic: 'sheet', w: a.b.w, h: a.b.h, from: [0, top, 1, a.b.h / (long * a.b.w)] }, kd: { pic: 'kd', w: a.card.w, h: a.card.h } };
      a.aim = { b: a.b, foldNo: S.tall ? 1 : 2, cx, bottom: 2 * H, top: -1.45 * H, wide: Math.max(1.65 * (W / 2 + Math.abs(cx - W / 2)), 0.42 * 3.45 * H), big: 3.45 * H / S.whole.k / 166 }; return a;
    },
    draw(a) { put(a.prints.sheet, a.b.x, a.b.y); },
    more(a, st, on, cloth) { // the same ring that is on the head; it opens after the sheet and closes before it
      const e = ev(a) * on; if (e <= 0) return; const [nx, ny, nr] = a.num, [sx, sy] = a.six, ring = smooth(0.02, 0.24, e), go = smooth(0.26, 0.6, e), open = smooth(0.5, 0.92, e);
      const r = lerp(nr * lerp(2.6, 1, ring), a.card.h * 0.19, go), x = lerp(nx, sx, go), y = lerp(ny, sy, go), th = nr * 0.34, b = a.card;
      ctx.save(); ctx.lineWidth = th;
      if (go > 0) {
        ctx.beginPath(); const L = lerp(x - r, b.x, open), T = lerp(y - r, b.y, open), R = lerp(x + r, b.x + b.w, open), B = lerp(y + r, b.y + b.h, open); ctx.roundRect(L, T, R - L, B - T, lerp(r, b.r, open));
        ctx.strokeStyle = cloth; ctx.lineWidth = S.m * 0.36 + th * 2; ctx.stroke(); ctx.fillStyle = '#242830'; ctx.fill(); ctx.save(); ctx.clip(); put(a.prints.kd, lerp(x - (sx - b.x), b.x, open), lerp(y - (sy - b.y), b.y, open)); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(nx, ny, nr * lerp(2.6, 1, ring) + th / 2, -Math.PI / 2, -Math.PI / 2 + TAU * ring); ctx.strokeStyle = cloth; ctx.lineWidth = th; ctx.stroke(); ctx.restore(); // it stays there: this number, this card
    },
  },
  sword: { // the picture of the sword goes into the hand, and the sheet has a new line
    beats: [{ len: 2.6 }],
    lay(text) {
      const { m, W, H, seen, cap, low } = columns(), a = {}, k = tallOf('slot'), g = S.tall ? m * 0.42 : m * 0.5, listOf = (n) => (65 + 72 * n) / 357; // the title of the list and n lines of it, for a width of one
      if (S.tall) {
        a.t = topWords(text); const y = a.t.y + a.t.h + cap * 0.6, w = W - 2 * m, nh = w * 0.215, all = seen - y - m * 0.8, rows = all > w * (listOf(2) + 0.215 + 0.62) + 2 * g ? 2 : 1, lh = w * listOf(rows), h = clamp(all - lh - nh - 2 * g, 130, w * 1.05);
        a.b = box(m, y, w, h, 22); a.note = box(m, y + h + g, w, nh, 16); a.list = box(m, y + h + nh + 2 * g, w, lh, 18); a.from = 'below'; a.edge = y;
        if (W > 600) { const c = Math.min(w * 0.56, (all - g - lh) / k), rw = w - c - g; a.b = box(m, y, c, c * k, 24); a.note = box(m + c + g, y + c * k - rw * 0.228, rw, rw * 0.228, 16); a.list = box(m, y + c * k + g, w, lh, 24); } // a tablet: the card, its words beside it, the list below
      } else {
        const w = Math.min(W * 0.46, (H - 2 * m) / (k + 0.225), 640), h = w * k, note = w * 0.2, y = (H - h - note - g) / 2; a.b = box(m, y, w, h, w * 0.055); a.note = box(m, y + h + g, w, note, w * 0.04); a.from = 'left'; a.edge = m + w;
        const x = m + w + m * 1.2, tw = W - m - x, lw = Math.min(tw, 560); a.t = words(text, { x, w: tw, top: y - cap * 0.1, max: cap, small: low, lines: 5 });
        const free = H - y - (a.t.y + a.t.h) - m * 0.9, n = clamp(Math.floor((free / lw * 357 - 65) / 72), 0, 4); if (n) a.list = box(x, H - y - lw * listOf(n), lw, lw * listOf(n), w * 0.045);
      }
      const f = a.b, cw = Math.min(f.w, f.h / k), b = box(f.x + (f.w - cw) / 2, f.y, cw, cw * k), s = cw / 1176; a.card = b; a.slot = box(b.x + 313 * s, b.y + 286 * s, 555 * s, 554 * s, 62 * s); // where the picture lies on the card
      a.prints = { card: { pic: 'slot', w: b.w, h: b.h }, art: { pic: 'art', w: f.w, h: f.w / 0.8 }, note: { pic: 'note', w: a.note.w, h: a.note.w * 88 / 386 }, ...a.list && { list: { pic: 'list', w: a.list.w, h: a.list.w * 353 / 357 } } }; return a;
    },
    draw(a, st) {
      const hand = smooth(0.08, 0.4, ev(a)), b = a.b; if (hand > 0) { fill(b, '#1B1F27'); put(a.prints.card, a.card.x, a.card.y); }
      if (hand >= 1) return; // the picture itself shrinks into its place on the card
      const f = mixBox(box(b.x, b.y, b.w, b.h, 0), a.slot, hand), full = a.slot.w / 0.545, p = mixBox(box(b.x, b.y, b.w, b.w / 0.8, 0), box(a.slot.x - full * 0.227, a.slot.y - full / 0.8 * 0.03, full, full / 0.8, 0), hand); inside(f, () => put(a.prints.art, p.x, p.y, p.w, p.h));
    },
    more(a, st, on, cloth, act) {
      const t = part(ev(a), 0.3, 0.52) * on, l = part(ev(a), 0.42, 0.64) * on; bud(act, a.note, t, () => { fill(a.note, '#13171B'); put(a.prints.note, a.note.x, a.note.y - (a.prints.note.h - a.note.h) / 2); }, cloth);
      if (a.list) bud(act, a.list, l, () => this.lines(a, a.list, smooth(0.66, 1, ev(a))), cloth);
    },
    lines(a, b, t) { // the lines part, and the new one comes from the side of the sword
      const pr = a.prints.list, u = b.w / 357, head = 65 * u, row = 72 * u, part = smooth(0, 0.6, t), come = smooth(0.25, 1, t);
      clipTo(b.x, b.y, b.w, head); put(pr, b.x, b.y); ctx.restore(); clipTo(b.x, b.y + head + row * part, b.w, b.h); put(pr, b.x, b.y - row * (1 - part)); ctx.restore();
      if (part > 0) { clipTo(b.x, b.y + head, b.w, row * part); fill(box(b.x, b.y + head, b.w, row), '#15191E'); put(pr, b.x - (1 - come) * b.w, b.y); ctx.restore(); }
    },
  },
  same: { // a computer and a phone, one picture and one wave through both
    beats: [{ len: 1.7 }],
    lay(text) { const a = twoScreens(text, 0.205); a.look = 0.5; a.prints = { d0: a.desk('desk0'), p0: a.tel('tel0'), d1: a.desk('desk1'), p1: a.tel('tel1') }; return a; },
    draw(a) { const st = ev(a), P = a.prints, two = (d, p) => { if (lone !== 2) put(d, a.b1.x, a.b1.y); if (lone !== 1) put(p, a.b2.x, a.b2.y); }; if (st < 1) two(P.d0, P.p0); if (st > 0) { ctx.save(); sea(smooth(0.18, 1, st)); ctx.clip(); two(P.d1, P.p1); ctx.restore(); } },
  },
  letter: { // nothing changes on the computer, and on the phone there is a letter
    beats: [{ len: 2.4 }],
    lay(text) { const a = twoScreens(text, 0.3); a.look = 0.5; a.prints = { d1: a.desk('desk1'), p1: a.tel('tel1'), p2: a.tel('tel2') }; return a; },
    draw(a) { const st = ev(a), P = a.prints; if (lone !== 2) put(P.d1, a.b1.x, a.b1.y); if (lone === 1) return; const y = a.b2.y - Math.max(0, P.p2.h * 0.82 - a.b2.h) * smooth(0.62, 1, st); clipTo(a.b2.x, a.b2.y, a.b2.w, a.b2.h); turned(a.b2, smooth(0.16, 0.6, st), () => put(P.p1, a.b2.x, y), () => put(P.p2, a.b2.x, y)); ctx.restore(); }, // a short window goes down to the words «only you»
  },
  chat: { // both windows are one again: heroes talk between the games, line after line comes from below
    beats: [{ len: 3.7 }],
    lay(text) {
      const { m, W, H, seen, cap, low } = columns(), a = { apart: 0 }; let b; a.pic = S.tall ? 'lentat' : 'lenta'; const r = a.r = DATA.lines[a.pic];
      if (S.tall) { a.t = topWords(text); const y = a.t.y + a.t.h + cap * 0.6, w = Math.min(W - 2 * m, 560), h = Math.min(seen - y - m * 0.8, w * 1.62); b = box((W - w) / 2, y, w, h, 22); a.edge = y; }
      else { const h = Math.min(H - 2 * m, 900), w = Math.min(W * 0.57, h * 1.02); b = box(W - m - w, (H - h) / 2, w, h, 26); a.t = words(text, { x: m, w: W - 3.2 * m - w, bottom: b.y + h, max: cap, small: low, lines: 4 }); a.edge = b.x; }
      a.whole = b; const cut = b.w * 0.6; a.b1 = box(b.x, b.y, cut, b.h, 22); a.b2 = box(b.x + cut, b.y, b.w - cut, b.h, 22); a.from = S.tall ? 'below' : 'right'; a.prints = { c: { pic: a.pic, w: b.w, h: b.w * r.h / r.w } }; return a;
    },
    draw(a) { // the talk moves up with every new line; its head and the field to write in stay where they are
      const b = a.whole, r = a.r, u = b.w / r.w, t = time(a), n = r.rows.length - 1, low = b.y + b.h - (r.h - r.foot) * u, top = b.y + r.head * u; let end = r.rows[n - 3]; for (let i = 0; i < 3; i++) end = lerp(end, r.rows[n - 2 + i], OUT(part(t, SAID[i], SAID[i] + 0.32)));
      const pr = a.prints.c, whole = (y0, y1, y) => { clipTo(b.x, y, b.w, (y1 - y0) * u); put(pr, b.x, y - y0 * u); ctx.restore(); }; fill(b, '#0E1013'); const pad = (r.foot - r.rows[n]) * u; for (let i = 0; i + 1 < r.cuts.length; i++) { const h = (r.cuts[i + 1] - r.cuts[i]) * u, y = low - pad - (end - r.cuts[i]) * u, whole_ = part(y - top, -0.1 * h, -0.02 * h); if (y >= low - pad || whole_ <= 0) continue; const y0 = Math.max(y, top), y1 = Math.min(y + h, low - pad); ctx.save(); ctx.globalAlpha *= whole_; clipTo(b.x, y0, b.w, y1 - y0); put(pr, b.x, y - r.cuts[i] * u); ctx.restore(); ctx.restore(); } // a line that does not fit is not there at all
      whole(r.foot, r.h, low); whole(0, r.head, b.y);
    },
  },
  fight: { // the two of them stand in front, the dice roll, the blow lands, the hits go down
    beats: [{ len: FIGHT_LEN, easy: 1 }],
    lay(text) {
      const { m, W, H, cap, low } = columns(), a = { near: 1, full: true }, BW = 1060, BH = 512.5; // the scene in its own points; the two and what is beside them take 330–730 across and 55–440 down
      if (S.tall) { a.t = lowWords(text, { lines: 3 }); const s = Math.max(W / BW, Math.min((a.t.y - m * 0.3) / 446, W / 360)); a.s = s; a.o = [W / 2 - 547 * s, 0]; const gap = a.t.y - BH * s - m * 0.4; if (gap > 0) { a.t.y -= gap * 0.6; a.t.lowY -= gap * 0.6; } }
      else { const s = Math.max(H / BH, W / BW, Math.min(H * 0.97 / 385, W * 0.62 / 361)); a.s = s; a.o = [clamp(W - 738 * s, W - BW * s, 0), clamp(H / 2 - 247 * s, H - BH * s, 0)]; a.t = words(text, { x: m, w: a.o[0] + 372 * s - m * 1.4, bottom: H - m, max: cap, small: low, lines: 4 }); }
      const w = Math.min(W, BW * a.s + a.o[0]), h = Math.min(H, BH * a.s + a.o[1]); a.words = a.t; a.t = null; a.at = [a.o[0] + 510 * a.s, a.o[1] + 250 * a.s]; a.low = h; a.wide = w; a.scene = { ...WORDS.scene };
      a.prints = { bg: { pic: 'fon', w: w * 1.07, h: h * 1.07, from: [-a.o[0] / a.s / BW, -a.o[1] / a.s / BH, w / a.s / BW, h / a.s / BH] }, hero: { pic: 'lic-bruna', w: 104 * a.s, h: 104 * a.s }, foe: { pic: 'lic-naem', w: 104 * a.s, h: 104 * a.s } }; return a;
    },
    draw(a) {
      const W = a.scene; W.heroPic = picOf(a.prints.hero); W.foePic = picOf(a.prints.foe); fill(box(0, -60, S.W + 2, canvas.height / S.dpr + 120), NIGHT); put(a.prints.bg, -0.035 * a.wide, -0.035 * a.low);
      if (a.low < S.H - 2) { const g = ctx.createLinearGradient(0, a.low - 90 * a.s, 0, a.low); g.addColorStop(0, 'rgba(14,16,20,0)'); g.addColorStop(1, NIGHT); ctx.fillStyle = g; ctx.fillRect(0, a.low - 90 * a.s, S.W + 2, 90 * a.s + 1); }
      ctx.save(); ctx.translate(...a.o); ctx.scale(a.s, a.s); drawFight(a, time(a)); ctx.restore(); if (!now.g || now.i === a.i) write(a.words, MOON, now.g ? 1 - ramp(0, 0.14, now.g) : 1);
    },
  },
  vote: { // the faces come to the cards one by one, and the die decides
    beats: [{ len: VOTE.len }],
    lay(text) {
      const { m, W, H, seen, cap, low } = columns(), a = {}, k = 1.4; let u;
      if (S.tall) { a.t = topWords(text); const y = a.t.y + a.t.h + cap * 0.6, w = Math.min(W - 2 * m, (seen - y - m * 0.8) / k, 560); a.b = box((W - w) / 2, y + Math.max(0, seen - m - y - w * k) * 0.3, w, w * k, 22); a.from = 'below'; a.edge = y; }
      else { const h = Math.min(H - 2 * m, W * 0.52 * k), w = h / k; a.b = box(W - m - w, (H - h) / 2, w, h, 26); a.t = words(text, { x: m, w: W - 3.2 * m - w, bottom: a.b.y + h, max: cap, small: low, lines: 6 }); a.from = 'right'; a.edge = a.b.x; }
      u = a.unit = Math.min(a.b.w / 316, a.b.h / 432); a.scene = { ...WORDS.scene }; a.prints = {}; ['karta-ruiny', 'karta-taverna', 'karta-mira'].forEach((pic, i) => { a.prints['c' + i] = { pic, w: 140 * u * 1.125, h: 121 * u * 1.125 }; }); ['lic-bruna', 'lic-tarn', 'lic-ilva'].forEach((pic, i) => { a.prints['f' + i] = { pic, w: 30 * u, h: 30 * u }; }); return a;
    },
    draw(a) { drawVote(a, time(a)); },
  },
  atlas: { // the wall of the whole world goes by; one of the pictures on it is a map, it opens and we look round, from pin to pin
    way: 3.2, beats: [{ len: 4.2, from: 0.52 }],
    lay(text) {
      const a = {}, t = lowWords(text), b = overWords(t); a.t = t; a.b = b; a.from = 'floor'; a.z = Math.max(b.w / 1020 * (S.tall ? 2 : 1), b.h / 1274); a.my = Math.max(b.w * (S.tall ? 1.4 : 1), b.h * 1.12 / tallOf('map'));
      a.prints = { wall: { pic: 'wall', w: 1020 * a.z, h: 1020 * a.z * tallOf('wall'), max: 2040 }, map: { pic: 'map', w: a.my, h: a.my * tallOf('map'), max: 1700 } }; return a;
    },
    draw(a, st) {
      const b = a.b, z = a.z, P = a.prints, go = smooth(0, 0.55, st), e = ev(a), into = smooth(0, 0.24, e), way = smooth(0.26, 1, e), x = S.tall ? b.x - lerp(515, 0, go) * z : b.x, y0 = Math.max(0, P.wall.h - b.h), y = b.y - y0 * lerp(S.tall ? 0.62 : 0.72, 0, go);
      if (into < 1) put(P.wall, x, y); if (into <= 0) return; // the first card of the wall is the map of the land
      const card = box(x, y, 243 * z, 180 * z, 14 * z), clip = mixBox(card, box(b.x, b.y, b.w, b.h, 0), into), M = P.map, s0 = 243 * z / M.w, k = lerp(s0, 1, into), my = -lerp(Math.min(M.h * 0.07, M.h - b.h), Math.min(M.h * 0.5, M.h - b.h), way), mx = (b.w - M.w) * lerp(0.2, 0.75, way);
      inside(clip, () => put(M, lerp(card.x, b.x + mx, into), lerp(card.y - (M.h * s0 - card.h) / 2, b.y + my, into), M.w * k, M.h * k));
    },
  },
  plan: { // the look goes along the arrows
    way: 3.4,
    lay(text) { const t = lowWords(text), b = overWords(t), a = { t, b, from: 'floor' }; a.z = Math.max(b.h / 236, b.w / (S.tall ? 215 : 560)); if (S.tall) a.z = Math.max(b.h / 390, b.w / 180); a.prints = { plan0: { pic: 'plan0', w: 885 * a.z, h: 390 * a.z, max: 2655 } }; return a; },
    draw(a, st) { const [x, y] = planAt(a, [[112, 205], [377, 108], [655, 205]], smooth(0.04, 0.94, st)); put(a.prints.plan0, x, y); },
  },
  rehearsal: { // the same evening through the eyes of two players, and one of them has her own picture
    beats: [{ len: 1.7 }],
    lay(text) {
      const { m, W } = columns(), a = {}, t = lowWords(text), all = overWords(t), g = m * 0.5; a.t = t; a.from = 'floor';
      if (S.tall) { const h = (all.h - g) / 2; let w = Math.min(all.w, h * 1.45); if (w > all.w * 0.88) w = all.w; a.b = box(m, all.y, w, h, 20); a.c = box(W - m - w, all.y + h + g, w, h, 20); } else { const w = (all.w - g) / 2, h = Math.min(all.h, w * tallOf('one0')), y = all.y + (all.h - h) / 2; a.b = box(all.x, y, w, h, 22); a.c = box(all.x + w + g, y, w, h, 22); }
      const w = a.b.w, h = w * tallOf('one0'); a.prints = { one0: { pic: 'one0', w, h }, two0: { pic: 'two0', w, h }, one1: { pic: 'one1', w, h }, two1: { pic: 'two1', w, h } }; return a;
    },
    draw(a, st) { const t = smooth(0.35, 1, ev(a)), P = a.prints; fill(a.b, '#0E1013'); turned(a.b, t, () => put(P.one0, a.b.x, a.b.y), () => put(P.one1, a.b.x, a.b.y)); },
    more(a, st, on, cloth, act) { const t = smooth(0.35, 1, ev(a)), P = a.prints; bud(act, a.c, on, () => { fill(a.c, '#0E1013'); turned(a.c, t, () => put(P.two0, a.c.x, a.c.y), () => put(P.two1, a.c.x, a.c.y)); }, cloth); },
  },
  states: { // a record becomes what it has become: a place, a man, the heroine; and her new face is at once in the talk and at the table
    beats: [{ len: 7 }],
    lay(text) {
      const { m, W } = columns(), a = {}, t = lowWords(text), all = overWords(t), g = m * 0.42, P = a.prints = {}, N = ['tav', 'str', 'bru'], each = (f) => N.forEach((n) => [0, 1].forEach((s) => f(n, s))); a.t = t; a.from = 'floor';
      if (S.tall && W < 620) { // the card of the atlas and its way under it
        const strip = clamp(all.h - g - all.w * 0.885, all.h * 0.27, all.w * 0.44), h = Math.min(all.h - strip - g, all.w), w = all.w, cw = Math.max(w, h); a.b = box(all.x, all.y, w, h, 22); a.way = box(all.x, all.y + h + g, all.w, strip, 18); a.one = true;
        each((n, s) => { P[n + s] = { pic: `card-${n}${s}`, w: cw, h: cw }; }); const ch = Math.max(strip, all.w * 0.46); a.talk = box(all.x, all.y + all.h - ch, all.w, ch, 18); const sw = Math.min(all.w * 0.68, 420), sh = sw * tallOf('stol'); a.seat = box(all.x + m * 0.45, a.talk.y - g * 0.4 - sh, sw, sh, sh * 0.27);
      } else { // the picture itself on the whole window: the face on the left, the way of the record on the right
        a.b = all; const { x, y, w, h } = all, face = Math.max(1.38 * w, h * 1.62), wide = Math.max(w, h / tallOf('full-tav0'), h / tallOf('full-tav1'));
        each((n, s) => { const pic = `full-${n}${s}`, pw = n === 'tav' ? wide : face, ph = pw * tallOf(pic); P[n + s] = { pic, w: pw, h: ph, x: n === 'tav' ? x + (w - pw) / 2 : x + clamp(0.29 * w - 0.5 * pw, w - pw, 0), y: y + clamp((n === 'tav' ? 0.5 : 0.44) * h - (n === 'tav' ? 0.5 : 0.42) * ph, h - ph, 0) }; });
        const pad = m * 0.55, ww = Math.min(w * 0.46, h * 1.05, 720), wh = ww * 0.45, ch = ww * 0.52; a.way = box(x + w - ww - pad, y + h - wh - pad, ww, wh, 20); a.talk = box(x + w - ww - pad, y + h - ch - pad, ww, ch, 20); const sw = ww * 0.62, sh = sw * tallOf('stol'); a.seat = box(x + w - sw - pad, a.talk.y - sh - m * 0.5, sw, sh, sh * 0.27);
        if (a.seat.y < y + pad) { const k = (a.talk.y - m * 0.5 - y - pad) / sh; a.seat = box(x + w - sw * k - pad, y + pad, sw * k, sh * k, sh * k * 0.27); }
      }
      const v = tallOf('way-tav0'), seen = a.way.w * (a.one ? 1.42 : 1.6); each((n, s) => { P['way-' + n + s] = { pic: `way-${n}${s}`, w: seen, h: seen * v }; });
      const tw = Math.max(a.talk.w, a.talk.h / tallOf('lico')); P.talk = { pic: 'lico', w: tw, h: tw * tallOf('lico') }; P.seat = { pic: 'stol', w: a.seat.w, h: a.seat.h }; return a;
    },
    one(a, n, t) { // before and after, with one edge between them
      const p = a.prints[n + 0], b = a.b, x = a.one ? b.x : p.x, y = a.one ? b.y + (b.h > p.h * 0.97 ? 0 : Math.min(0, b.h - p.h * 0.885)) : p.y, q = a.prints[n + 1]; // a card ends between the name and the line under it, never across a line
      turned(b, t, () => put(p, x, y), () => put(q, a.one ? x : q.x, a.one ? y : q.y));
    },
    draw(a, st, c) { // one record after another, by themselves; a new one opens by the star in the picture of the last one
      const A = S.acts[a.act], t = time(a), show = (n) => this.one(a, n, turnOf(n, t)), i = t >= CHANGE.bru[1] ? 2 : t >= CHANGE.str[1] ? 1 : 0, N = ['tav', 'str', 'bru'], next = CHANGE[N[i + 1]]; show(N[i]); if (next && t > next[0]) bud(A, a.b, part(t, next[0], next[1]), () => show(N[i + 1]), c.colour);
    },
    way(a) {
      const b = a.way, st = time(a), at = CHANGE, N = ['tav', 'str', 'bru'], i = st < at.str[0] ? 0 : st < at.bru[0] ? 1 : 2, pic = (n, s) => { const p = a.prints['way-' + n + s]; put(p, b.x + (b.w - p.w) / 2 - (a.one ? 0 : p.w * 0.025), b.y + (b.h - p.h) * (p.h > b.h ? 0.9 : 0.5)); }; fill(b, '#0F1114');
      const come = i ? smooth(at[N[i]][0], at[N[i]][1], st) : 1; if (come < 1) turned(b, come, () => pic(N[i - 1], 1), () => pic(N[i], 0)); else turned(b, turnOf(N[i], st), () => pic(N[i], 0), () => pic(N[i], 1));
    },
    more(a, st, on, cloth, act) {
      const P = a.prints, t = time(a), talk = part(t, 6, 6.6) * on, seat = part(t, 6.35, 6.95) * on; if (talk < 1) bud(act, a.way, on, () => this.way(a), cloth);
      bud(act, a.talk, talk, () => { fill(a.talk, '#0E1013'); put(P.talk, a.talk.x, a.talk.y + (a.talk.h - P.talk.h)); }, cloth); bud(act, a.seat, seat, () => put(P.seat, a.seat.x, a.seat.y), cloth);
    },
  },
  scene: { // one press: the ruins come on, and the picture on the card becomes the table itself
    beats: [{ len: 2.2 }],
    lay(text) {
      const t = lowWords(text), b = overWords(t), a = { t, b, from: 'floor' }, w = Math.max(b.w, b.h * 1.6); a.z = S.tall ? Math.max(b.h / 390, b.w / 180) : Math.max(b.h / 236, b.w / 560);
      a.prints = { plan0: { pic: 'plan0', w: 885 * a.z, h: 390 * a.z, max: 2655 }, plan1: { pic: 'plan1', w: 595 * a.z, h: 390 * a.z, max: 1785 }, table: { pic: 'table', w, h: w / 1.6 } }; return a;
    },
    draw(a, st) {
      const b = a.b, z = a.z, P = a.prints, e = ev(a), on = smooth(0.14, 0.32, e), up = smooth(0.5, 1, e), [x, y] = planAt(a, [[620, 190], [655, 205]], smooth(0, 0.3, e));
      if (up < 1) { put(P.plan0, x, y); if (on > 0) inside(mixBox(box(x + 655 * z, y + 205 * z, 0, 0, 0), box(x + 290 * z, y, 595 * z, 390 * z, 0), on), () => put(P.plan1, x + 290 * z, y)); }
      if (up <= 0) return; const from = box(x + 580.2 * z, y + 154.5 * z, 149.5 * z, 49.8 * z, 8 * z), clip = mixBox(from, box(b.x, b.y, b.w, b.h, 0), up), pr = P.table, s0 = 149.5 * z / pr.w / 0.72, k = lerp(s0, 1, up), tx = S.tall ? b.x + b.w * 0.5 - pr.w * 0.64 : b.x + b.w / 2 - pr.w / 2;
      inside(clip, () => put(pr, lerp(from.x - pr.w * s0 * 0.28, clamp(tx, b.x + b.w - pr.w, b.x), up), lerp(from.y - (pr.h * s0 - from.h) * 0.42, b.y, up), pr.w * k, pr.h * k));
    },
  },
  rest: { // and eight things more: the star goes from one to the next and cuts a window for each, beside its words
    beats: [{ len: PEEP.len, kept: true, early: 0.3 }],
    lay(text) {
      const { m, W, H, seen, low } = columns(), narrow = S.tall, gx = m * (narrow ? 0.6 : 1), cw = (W - 2 * m - gx) / 2, head = low * (narrow ? 1.3 : 1.7), top = m + head * 1.75, foot = low * (narrow ? 2.6 : 2.3), row = (seen - m - top - foot) / 4, items = []; let fs, ww, wh, rows;
      if (narrow) for (fs = Math.min(cw * 0.125, 34); ; fs *= 0.97) { face(fs, 600); rows = text.list.map((s) => breakUp(s, cw)); wh = Math.min(cw / 1.755, row - fs * (1.08 * 2 + 0.95)); ww = wh * 1.755; if (rows.every((r) => r.length <= 2 && r.every((s) => ctx.measureText(s).width <= cw)) || fs < 13) break; }
      else { wh = Math.min(row * 0.86, cw * 0.46 / 1.755); ww = wh * 1.755; const room = cw - ww - m * 0.55; for (fs = Math.min(wh * 0.34, 52); ; fs *= 0.97) { face(fs, 600); rows = text.list.map((s) => breakUp(s, room)); if (rows.every((r) => r.length <= 3 && r.every((s) => ctx.measureText(s).width <= room)) || fs < 14) break; } }
      const lh = fs * 1.08, high = narrow ? wh + fs * (0.45 + 2.16) : wh, gap = Math.min((seen - m - top - foot - high * 4) / 3.4, m), a = { fs, lh, head, title: text.big, top, x: m };
      rows.forEach((r, i) => { const x = m + (i % 2) * (cw + gx), y = top + (i >> 1) * (high + gap); face(fs, 600); items.push({ r, b: box(x, y, ww, wh, narrow ? 12 : 16), x: narrow ? x : x + ww + m * 0.55, y: narrow ? y + wh + fs * 0.45 : y + (wh - r.length * lh) / 2, wide: Math.max(...r.map((s) => ctx.measureText(s).width)) }); });
      a.items = items; const end = top + high * 4 + gap * 3; face(low, 500); a.low = low; a.low2 = breakUp(text.small, W - 2 * m - low * 1.7); a.end = Math.min(end + low * (narrow ? 0.5 : 1.1), seen - m * 0.6 - a.low2.length * low * 1.35);
      a.prints = {}; items.forEach((it, i) => { a.prints['m' + i] = { pic: 'mikro' + i, w: ww, h: wh }; });
      const stops = [...items.map((it) => mid(it.b)), [m + low * 0.55, a.end + low * 0.62]]; a.star = (e) => { const f = clamp((e * PEEP.len - PEEP.first) / PEEP.each, 0, 8), i = Math.min(7, Math.floor(f)), t = f - i, p = mix(stops[i], stops[i + 1], smooth(0.25, 1, t)), r0 = wh * 0.24, r1 = low * 0.62; return { x: p[0], y: p[1], r: f > 7 ? lerp(r0, r1, smooth(0.25, 1, t)) : r0, turn: (i + smooth(0.25, 1, t)) * Math.PI / 2 }; }; return a;
    },
    draw() {},
    under(a, st, on, lid, floor = 1e9) { // all of it is printed on the cloth: when the window goes away, the words are already there
      const free = (x, y, w, h) => { const near = lid ? Math.max(x - lid.x - lid.w, lid.x - x - w, y - lid.y - lid.h, lid.y - y - h) : 1e9; return smooth(0, a.low, floor - y - h) * lerp(1, smooth(-a.low, a.low, near), lid ? ramp(0.14, 0.4, lid.w / S.W) : 0); }, faint = (k, f) => { if (k > 0.01) { const was = ctx.globalAlpha; ctx.globalAlpha = was * k; ink(); f(); ctx.globalAlpha = was; } }, T = st * PEEP.len, act = S.acts[a.act], cloth = cloaks[act.who].colour, ink = () => { ctx.fillStyle = NIGHT; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; };
      faint(free(a.x, a.top - a.head * 1.6, a.fs * 8, a.head * 1.3), () => { face(a.head, 600); ctx.fillText(a.title, a.x, a.top - a.head * 0.72); });
      a.items.forEach((it, i) => { const t = part(T, PEEP.first + i * PEEP.each, PEEP.first + i * PEEP.each + 0.62) * smooth(0, it.b.h * 1.1, floor - it.b.y - it.b.h); /* before the words that come from below it closes */ if (t <= 0) return; bud(act, it.b, t, () => put(a.prints['m' + i], it.b.x, it.b.y), cloth); faint(smooth(0.15, 0.75, t) * free(it.x, it.y, it.wide, it.r.length * a.lh), () => { face(a.fs, 600); it.r.forEach((s, k) => ctx.fillText(s, it.x, it.y + k * a.lh + a.fs * 0.9)); }); });
      faint(free(a.x, a.end, a.fs * 8, a.low * 3), () => { face(a.low, 500); a.low2.forEach((s, k) => ctx.fillText(s, a.x + a.low * 1.7, a.end + a.low * (1 + k * 1.35))); }); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    },
  },
};

function twoScreens(text, share) { // the wide window and the narrow one, standing on one line
  const { m, W, H, seen, cap, low } = columns(), a = { from: 'below', apart: 1 }, k = tallOf('tel1'); let crop;
  if (S.tall) {
    a.t = topWords(text); const big = share > 0.25, y = a.t.y + a.t.h + cap * 0.6, w = W - 2 * m, left = seen - y - m * 0.8, h = Math.min(w * (big ? 0.38 : 0.7), left * (big ? 0.27 : 0.5)), pw = Math.min(w * (big ? 0.72 : 0.56), big ? 420 : 300);
    a.b1 = box(m, y, w, h, 18); const py = y + h - m * 0.6; a.b2 = box(W - m - pw, py, pw, Math.min(pw * 2.1, seen - py - m * 0.8), 22); crop = [0.285, 0, 0.715, 0.715 * 1.6 * h / w];
  } else {
    const room = H - 2 * m, pw = clamp(Math.min(W * share, room / k), 150, 440), ph = Math.min(pw * k, room), w = W - 2 * m - pw - m * 0.7, set = { x: m, w, max: cap * 0.92, small: low, lines: 2, gap: 0.4, em: 36 }; a.t = words(text, { ...set, bottom: 0 }); const h = Math.min(w * 0.625, H - 2.7 * m - a.t.h);
    a.b2 = box(W - m - pw, H - m - ph, pw, ph, pw * 0.11); a.b1 = box(m, H - m - h, w, h, 18); crop = [0, 0, 1, 1.6 * h / w]; a.t = words(text, { ...set, bottom: a.b1.y - m * 0.7 });
  }
  a.edge = a.b1.y; a.desk = (pic) => ({ pic, w: a.b1.w, h: a.b1.h, from: crop }); a.tel = (pic) => ({ pic, w: a.b2.w, h: a.b2.w * k }); return a;
}
function planAt(a, path, f) { // the middle of the window goes along the path, but never leaves the plan
  const n = path.length - 1, g = f * n, i = Math.min(n - 1, Math.floor(g)), t = n > 1 ? smooth(0.14, 0.88, g - i) : g, p = mix(path[i], path[i + 1], t), b = a.b, z = a.z;
  return [clamp(b.x + b.w / 2 - p[0] * z, b.x + b.w - 885 * z, b.x), clamp(b.y + b.h / 2 - p[1] * z, b.y + b.h - 390 * z, b.y)];
}
