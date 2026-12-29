import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import files from "@/cvetok/faily.json";
import { getDictionary, hasLocale, languageAlternates, locales, SITE_URL } from "@/i18n";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#0E1014", viewportFit: "cover" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const { meta } = await getDictionary(lang);
  const others = await Promise.all(locales.filter((l) => l !== lang).map(getDictionary));

  return {
    title: meta.title,
    description: meta.description,
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: `/${lang}`, languages: languageAlternates() },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `/${lang}`,
      siteName: "Lunet",
      locale: meta.ogLocale,
      alternateLocale: others.map((o) => o.meta.ogLocale),
      type: "website",
      images: [{ url: files.cards[lang], width: 1200, height: 630, alt: meta.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

const faces = files.fonts
  .map((f) => `@font-face{font-family:Onest;font-weight:100 900;font-display:swap;src:url(${f.url}) format("woff2");unicode-range:${f.range}}`)
  .join("");

// The class is set before the first paint: with it the page is drawn by the flower, without it the words are simply read.
const alive = `(()=>{const r=document.documentElement.classList;if(!window.Path2D||!window.createImageBitmap||!CanvasRenderingContext2D.prototype.roundRect)return;r.add("zhivo");addEventListener("error",(e)=>{if(e.target&&e.target.id==="cvetok")r.remove("zhivo")},true)})()`;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  for (const f of files.fonts) preload(f.url, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: faces }} />
        <script dangerouslySetInnerHTML={{ __html: alive }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
