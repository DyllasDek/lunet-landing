// Собирает цветок в public/cvetok: поток, страничный скрипт, снимки, шрифт. В именах файлов — отпечаток содержимого, их можно хранить вечно.
// node src/cvetok/sobrat.mjs            — файлы для сайта и их список faily.json, который читает страница
// node src/cvetok/sobrat.mjs файл.html  — ещё и вся русская страница одним файлом, для показа по ссылке
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../public/cvetok");
const read = (...path) => readFileSync(join(HERE, ...path));
const part = (name) => read("chasti", name).toString();

// Ядро из частей с общей областью видимости: на странице и в потоке это одна и та же функция yadro.
const PARTS = ["plashch.js", "ekran.js", "shagi.js", "tkan.js", "risunok.js", "slova.js", "snimki.js", "okna.js", "plashchi.js", "chasy.js", "kost.js", "boy.js", "golos.js", "veshchi.js", "konec.js", "kadr.js", "serdce.js"];
const core = `// The flower itself: the cloth, the wheel and the drawing. It touches neither the page nor the window, only the canvas it is given,
// so the same function runs in a worker (120 frames a second in Safari too) or, where there is none, right on the page.
var yadro = ((MARK) => function yadro(GIVEN, post, env) {
'use strict';
const DATA = { ...MARK, ...GIVEN }, WORDS = DATA.words;
${PARTS.map(part).join("\n")}
return hear;
})(${JSON.stringify({ ...JSON.parse(read("kontury.json")), znaki: JSON.parse(read("znaki.json")) })});
if (typeof document === 'undefined') { let core; onmessage = (e) => { if (e.data.k === 'env') core = yadro(e.data.lines, (m, over) => postMessage(m, over || []), e.data.env); else core(e.data); }; }
`;
// В общей области второе имя молча перебило бы первое, поэтому сборка о нём говорит.
const names = PARTS.flatMap((n) => [...part(n).matchAll(/^(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1])), twice = names.filter((n, i) => names.indexOf(n) !== i);
if (twice.length) throw new Error(`одно имя в двух частях цветка: ${twice.join(", ")}`);
const page = part("stranica.js");

/** Размер webp из заголовка: VP8 (с потерями), VP8L (без потерь), VP8X (расширенный). */
function webpSize(b) {
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}
const webp = (b) => `data:image/webp;base64,${b.toString("base64")}`;
const FONTS = [
  { file: "onest-cyrillic.woff2", range: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116" },
  { file: "onest-latin.woff2", range: "U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2122,U+2212" },
];
/** Порядок, в котором снимки встречаются на странице: в нём они и едут. */
const ORDER = ["sheet", "kd", "art", "slot", "note", "list", "desk0", "tel0", "desk1", "tel1", "tel2", "lenta", "lentat", "fon", "lic", "karta", "wall", "map", "plan0", "one0", "two0", "one1", "two1", "full", "card", "way", "lico", "stol", "mikro", "plan1", "table"];
const place = (n) => { const i = ORDER.indexOf(n), j = ORDER.findIndex((o) => !/\d$/.test(o) && n.startsWith(o)); return (i < 0 ? j : i) * 1000 + (Number(n.match(/\d+$/)?.[0]) || 0); };

function pictures(lang) {
  const dir = join(HERE, "snimki", lang), get = (sub) => Object.fromEntries(readdirSync(join(dir, sub)).filter((f) => f.endsWith(".webp")).map((f) => [f.slice(0, -5), readFileSync(join(dir, sub, f))]).sort((a, b) => place(a[0]) - place(b[0])));
  return { full: get("polnye"), small: get("melkie"), tiny: get("kroshki"), lines: JSON.parse(readFileSync(join(dir, "stroki.json"))) }; // stroki: где на снимке переписки кончается каждая реплика
}

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
function put(name, ext, body) {
  const file = `${name}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.${ext}`;
  writeFileSync(join(OUT, file), body); return `/cvetok/${file}`;
}
const files = { cards: {}, potok: put("potok", "js", core), stranica: put("stranica", "js", page), fonts: FONTS.map((f) => ({ range: f.range, url: put(f.file.slice(0, -6), "woff2", read("shrift", f.file)) })), langs: {} };
for (const lang of readdirSync(join(HERE, "snimki")).filter((x) => /^[a-z]{2}$/.test(x))) {
  const p = pictures(lang), names = Object.keys(p.full);
  files.cards[lang] = put(`kartochka-${lang}`, "png", read("kartochki", `${lang}.png`));
  files.langs[lang] = {
    lines: p.lines,
    sizes: Object.fromEntries(names.map((n) => [n, webpSize(p.full[n])])),
    pics: Object.fromEntries(names.map((n) => [n, put(`${n}-${lang}`, "webp", p.full[n])])),
    minis: put(`melkie-${lang}`, "json", JSON.stringify(Object.fromEntries(Object.entries(p.small).map(([n, b]) => [n, webp(b)])))),
    tiny: Object.fromEntries(Object.entries(p.tiny).map(([n, b]) => [n, webp(b)])),
  };
}
writeFileSync(join(HERE, "faily.json"), JSON.stringify(files, null, 1) + "\n");
console.log(`цветок: ${readdirSync(OUT).length} файлов в public/cvetok`);

// ─── вся страница одним файлом ─────────────────────────────────────────────
if (process.argv[2]) {
  const lang = process.argv[3] || "ru", other = lang === "ru" ? "en" : "ru", { default: dict } = await import(pathToFileURL(join(HERE, `../dictionaries/${lang}.ts`)).href), w = dict.words, p = pictures(lang), names = Object.keys(p.full);
  const { markup } = await import("./razmetka.mjs"), css = readFileSync(join(HERE, "../app/globals.css")).toString();
  const given = { scene: w.scene, lines: p.lines, sizes: files.langs[lang].sizes, fonts: FONTS.map((f) => ({ range: f.range, url: `data:font/woff2;base64,${read("shrift", f.file).toString("base64")}` })), pics: Object.fromEntries(names.map((n) => [n, webp(p.full[n])])), minis: Object.fromEntries(Object.entries(p.small).map(([n, b]) => [n, webp(b)])), tiny: {} };
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0E1014">
<title>${dict.meta.title}</title>
<meta name="description" content="${dict.meta.description}">
<style>${css}</style>
</head>
<body>
<script>document.documentElement.classList.add('zhivo')</script>
${markup(w, { login: "https://play.lunet.one", invite: "https://t.me/lunet_one", other: `https://lunet.one/${other}`, otherLang: other })}
<script type="application/json" id="cvetok-faily">${JSON.stringify(given)}</script>
<script type="text/plain" id="cvetok-potok">${core}</script>
<script>${page}</script>
</body>
</html>
`;
  writeFileSync(process.argv[2], html); console.log(`${process.argv[2]}: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} МБ`);
}
