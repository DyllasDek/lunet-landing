import { notFound } from "next/navigation";
import files from "@/cvetok/faily.json";
import { markup } from "@/cvetok/razmetka.mjs";
import { getDictionary, hasLocale, locales } from "@/i18n";

const APP_URL = "https://play.lunet.one";
const CHANNEL_URL = "https://t.me/lunet_one";

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const { words } = await getDictionary(lang);
  const other = locales.find((l) => l !== lang) ?? lang;
  const given = { potok: files.potok, fonts: files.fonts, ...files.langs[lang], scene: words.scene };

  return (
    <>
      {/* The flower puts its canvas and places the links here before React wakes up, so the inside is not React's business. */}
      <div
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: markup(words, { login: APP_URL, invite: CHANNEL_URL, other: `/${other}`, otherLang: other }) }}
      />
      <script
        type="application/json"
        id="cvetok-faily"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(given).replace(/</g, "\\u003c") }}
      />
      <script id="cvetok" src={files.stranica} defer />
    </>
  );
}
