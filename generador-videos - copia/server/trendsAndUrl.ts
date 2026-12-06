import { StyleId } from "../src/types/video";
import { buildViralScript } from "./scriptEnhancer";

export interface TrendItem {
  id: string;
  title: string;
  source: string;
  link: string;
  pubDate: string;
  summary: string;
  suggestedScript: string;
  live: boolean;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseRssItems(xml: string, fallbackSource: string): Array<{
  title: string;
  source: string;
  link: string;
  pubDate: string;
  summary: string;
}> {
  const items: Array<{
    title: string;
    source: string;
    link: string;
    pubDate: string;
    summary: string;
  }> = [];

  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of itemMatches.slice(0, 12)) {
    const titleRaw = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
    const linkRaw = raw.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || "";
    const dateRaw = raw.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1] || "";
    const sourceRaw = raw.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] || fallbackSource;
    const descRaw = raw.match(/<description[^>]*>([\s\S]*?)<\/description>/i)?.[1] || "";

    const title = decodeHtmlEntities(titleRaw).replace(/\s+-\s+[^-]+$/, "").trim();
    if (!title || title.length < 10) continue;

    items.push({
      title,
      source: decodeHtmlEntities(sourceRaw) || fallbackSource,
      link: decodeHtmlEntities(linkRaw),
      pubDate: decodeHtmlEntities(dateRaw),
      summary: decodeHtmlEntities(descRaw).slice(0, 180),
    });
  }
  return items;
}

const OFFLINE_CURATED_TRENDS = [
  {
    title: "Cambios en el recibo de la luz y precios de la energía en España",
    source: "Actualidad Económica",
    summary: "Análisis de las nuevas franjas horarias y el impacto del IVA en la factura eléctrica.",
  },
  {
    title: "Nueva regulación de alquileres y ayudas a la compra de vivienda joven",
    source: "Tendencias Vivienda",
    summary: "Topes al alquiler en zonas tensionadas y avales públicos para primera hipoteca.",
  },
  {
    title: "Subida de aranceles a coches eléctricos y fin de bonificaciones locales",
    source: "Motor y Mercado",
    summary: "Cómo cambia el precio real entre coche eléctrico, híbrido y gasolina.",
  },
  {
    title: "Estafas de voz clonada con Inteligencia Artificial y cómo bloquearlas",
    source: "Tecnología y Seguridad",
    summary: "Crecen los fraudes por llamada telefónica clonando voces familiares en 3 segundos.",
  },
  {
    title: "Nuevas cotizaciones de autónomos y tramos de IRPF para este año",
    source: "Fiscalidad Hoy",
    summary: "Cuotas mensuales según ingresos netos reales y deducciones clave en la renta.",
  },
];

export async function fetchDailyTrends(styleId: StyleId = "flat-explainer"): Promise<{
  live: boolean;
  trends: TrendItem[];
}> {
  const feeds = [
    { url: "https://news.google.com/rss?hl=es&gl=ES&ceid=ES:es", label: "Google News España" },
    { url: "https://trends.google.com/trending/rss?geo=ES", label: "Google Trends España" },
    {
      url: "https://news.google.com/rss/headlines/section/topic/WORLD?hl=es&gl=ES&ceid=ES:es",
      label: "Google News Mundo",
    },
  ];

  const collected: Array<{
    title: string;
    source: string;
    link: string;
    pubDate: string;
    summary: string;
    live: boolean;
  }> = [];

  for (const feed of feeds) {
    try {
      const res = await fetch(feed.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MotionStudioBot/1.0)",
        },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const parsed = parseRssItems(xml, feed.label);
      for (const item of parsed) {
        if (!collected.some((c) => c.title.toLowerCase() === item.title.toLowerCase())) {
          collected.push({ ...item, live: true });
        }
        if (collected.length >= 6) break;
      }
      if (collected.length >= 5) break;
    } catch {
      // Fallback to next RSS feed or offline set
    }
  }

  const usedLive = collected.length > 0;
  const baseList = usedLive
    ? collected.slice(0, 5)
    : OFFLINE_CURATED_TRENDS.map((t, idx) => ({
        title: t.title,
        source: `${t.source} (Modo sin conexión)`,
        link: `https://news.google.com/search?q=${encodeURIComponent(t.title)}`,
        pubDate: new Date().toISOString(),
        summary: t.summary,
        live: false,
        idx,
      }));

  const trends: TrendItem[] = await Promise.all(
    baseList.map(async (item, idx) => ({
      id: `trend-${idx + 1}`,
      title: item.title,
      source: item.source,
      link: item.link,
      pubDate: item.pubDate,
      summary: item.summary || item.title,
      suggestedScript: await buildViralScript(item.title, styleId),
      live: item.live,
    }))
  );

  return { live: usedLive, trends };
}

function extractTopFactsFromText(rawBodyText: string): string[] {
  const sentences = rawBodyText
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 38 && s.length <= 220);

  const scored = sentences.map((s) => {
    let pts = 0;
    if (/\d/.test(s)) pts += 4;
    if (/%|€|\$|millones|mil|horas|d[ií]as|a[nñ]os/i.test(s)) pts += 4;
    if (/(?:seg[uú]n|aumenta|reduce|proh[ií]be|aprueba|descubre|demuestra|cuesta|sube|baja)/i.test(s)) {
      pts += 2;
    }
    return { s, pts };
  });

  scored.sort((a, b) => b.pts - a.pts);
  const chosen: string[] = [];
  for (const item of scored) {
    if (chosen.length >= 4) break;
    if (!chosen.some((existing) => existing.slice(0, 28) === item.s.slice(0, 28))) {
      chosen.push(item.s);
    }
  }
  return chosen;
}

export async function extractScriptFromUrl(
  rawUrl: string,
  styleId: StyleId = "flat-explainer"
): Promise<{
  title: string;
  facts: string[];
  script: string;
}> {
  const trimmed = rawUrl.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error("Enlace no válido. Pega una URL completa con https://");
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Solo se admiten URLs http:// o https://");
  }

  // Wikipedia friendly JSON REST summary API
  const wikiMatch = parsedUrl.hostname.match(/^([a-z]{2,3})\.wikipedia\.org$/i);
  if (wikiMatch && parsedUrl.pathname.startsWith("/wiki/")) {
    const lang = wikiMatch[1].toLowerCase();
    const pageTitle = parsedUrl.pathname.replace(/^\/wiki\//, "");
    const summaryUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${pageTitle}`;
    const res = await fetch(summaryUrl, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const json = (await res.json()) as { title?: string; extract?: string };
      const title = json.title || decodeURIComponent(pageTitle).replace(/_/g, " ");
      const facts = extractTopFactsFromText(json.extract || title);
      const bodyFacts =
        facts.length > 0
          ? facts
          : [`${title} concentra datos clave que impactan directamente en su sector.`];
      const script = [
        `Estos datos reales de ${title} explican por qué todo el mundo habla de este tema.`,
        ...bodyFacts.slice(0, 4),
        `¿Ya conocías estos datos sobre ${title}? Déjalo en comentarios, porque todo empieza con`,
      ].join(" ");
      return { title, facts: bodyFacts, script };
    }
  }

  const res = await fetch(parsedUrl.toString(), {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,text/plain",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`No se pudo leer la URL (HTTP ${res.status}).`);
  }

  const html = await res.text();
  const titleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ||
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
    parsedUrl.hostname;
  const cleanTitle = decodeHtmlEntities(titleMatch).slice(0, 95);

  const articleChunk =
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)?.[1] ||
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ||
    html;

  const cleanedHtml = articleChunk
    .replace(/<(script|style|noscript|nav|header|footer|aside|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const cleanText = decodeHtmlEntities(cleanedHtml);
  const facts = extractTopFactsFromText(cleanText);

  if (facts.length === 0) {
    const generated = await buildViralScript(cleanTitle, styleId);
    return { title: cleanTitle, facts: [cleanTitle], script: generated };
  }

  const hookPrefix = styleId === "roblox-story" ? "Here is what happened in" : "Estos cuatro datos sobre";
  const loopTail =
    styleId === "roblox-story"
      ? "What part surprised you most? Comment below, because everything begins with"
      : "¿Cuál de estos datos te sorprende más? Opina en comentarios, porque todo empieza con";

  const script = [`${hookPrefix} ${cleanTitle}:`, ...facts.slice(0, 4), loopTail].join(" ");
  return { title: cleanTitle, facts, script };
}
