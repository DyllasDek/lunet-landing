// Разметка страницы: одна и та же для сайта и для страницы одним файлом. Без скрипта читается подряд, с ним её рисует цветок.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * @param {import("../dictionaries/en").Dictionary["words"]} w
 * @param {{ login: string, invite: string, other: string, otherLang: string }} links
 */
export function markup(w, links) {
  const language = `<a class="tihaya" href="${links.other}" lang="${links.otherLang}" hreflang="${links.otherLang}">${esc(w.language)}</a>`;
  return `<div id="polotno" role="img" aria-label="${esc(w.mark)}"></div>
<div id="vidno"></div><div id="rost"></div><div id="iskra"></div>
<main id="doroga">
<header id="nachalo"><h1>Lunet</h1><p id="pervaya">${esc(w.first.line)}</p><nav id="verh">${language}<a href="${links.login}">${esc(w.first.login)}</a></nav></header>
${w.acts.map((act) => `<section class="akt">${act.map((t) => `<div class="vesch"><h2>${esc(t.big)}</h2>${t.list ? `<ul>${t.list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}<p>${esc(t.small)}</p>${t.alt ? `<p class="snimok">${esc(t.alt)}</p>` : ""}</div>`).join("")}</section>`).join("\n")}
<section id="konec"><div id="mesta"><h2 id="krupno">${esc(w.end.big)}</h2><a id="mesto" href="${links.invite}">${esc(w.end.button)}</a><div id="melko"><p>${esc(w.end.small)}</p><nav><a class="tihaya" href="${links.login}">${esc(w.end.login)}</a>${language}</nav></div></div></section>
</main>`;
}
