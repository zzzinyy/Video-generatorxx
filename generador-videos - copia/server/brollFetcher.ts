import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BROLL_DIR = path.resolve(process.cwd(), "public", "broll");

function extractQueryTerms(text: string): string {
  const stop = new Set([
    "sobre", "para", "como", "desde", "hasta", "entre", "contra", "hacia", "segun",
    "cuando", "donde", "porque", "aunque", "estos", "estas", "primero", "segundo",
    "tercero", "cuarto", "quinto", "resumen", "casi", "nadie", "datos", "reales",
    "explica", "verdad", "actualidad", "tema", "clave", "espan", "espana", "españa",
  ]);
  const tokens = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w.length >= 4 && !stop.has(w.toLowerCase()))
    .slice(0, 3);
  return tokens.join(" ") || "city skyline";
}

async function fetchWikimediaImageUrl(query: string): Promise<string | null> {
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=6` +
      `&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo&iiprop=url|mime&iiurlwidth=1080&format=json&origin=*`;
    const res = await fetch(url, {
      headers: { "User-Agent": "MotionStudioBroll/1.0" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          { imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }> }
        >;
      };
    };
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      if (info.mime && !/image\/(jpeg|png|webp)/i.test(info.mime)) continue;
      const picked = info.thumburl || info.url;
      if (picked) return picked;
    }
  } catch {
    // ignore network failure
  }
  return null;
}

/**
 * Searches free Wikimedia Commons images for key scenes and saves them into public/broll/
 * so Remotion renders cleanly offline from local staticFile paths.
 */
export async function attachAutoBrollToScenes(
  scenes: Array<Record<string, unknown>>
): Promise<Array<Record<string, unknown>>> {
  fs.mkdirSync(BROLL_DIR, { recursive: true });
  const enriched = scenes.map((s) => ({ ...s }));

  // Attach real B-Roll to 2 key mid-video content scenes without crowding intro/summary/poll/closing
  let attached = 0;
  for (let i = 1; i < enriched.length - 1; i++) {
    if (attached >= 2) break;
    const sc = enriched[i];
    const layout = String(sc.layout || "");
    if (
      layout === "sunburst-intro" ||
      layout === "summary-grid" ||
      layout === "poll-card" ||
      layout === "closing-card"
    ) {
      continue;
    }

    // Only apply B-Roll on alternating content scenes
    if (i % 2 !== 1 && attached > 0) continue;

    const textBasis = String(
      sc.captionLine || sc.text || sc.subline || sc.headline || sc.title || ""
    );
    const query = extractQueryTerms(textBasis);
    const slug = crypto.createHash("sha1").update(query).digest("hex").slice(0, 10);
    const filename = `broll_${slug}.jpg`;
    const localPath = path.join(BROLL_DIR, filename);

    if (fs.existsSync(localPath) && fs.statSync(localPath).size > 2000) {
      sc.brollImage = `broll/${filename}`;
      sc.brollLabel = `B-ROLL · ${query.toUpperCase()}`;
      attached++;
      continue;
    }

    const remoteUrl = await fetchWikimediaImageUrl(query);
    if (!remoteUrl) continue;

    try {
      const imgRes = await fetch(remoteUrl, {
        headers: { "User-Agent": "MotionStudioBroll/1.0" },
        signal: AbortSignal.timeout(6000),
      });
      if (!imgRes.ok) continue;
      const arr = Buffer.from(await imgRes.arrayBuffer());
      if (arr.length < 2000) continue;
      fs.writeFileSync(localPath, arr);
      sc.brollImage = `broll/${filename}`;
      sc.brollLabel = `B-ROLL · ${query.toUpperCase()}`;
      attached++;
    } catch {
      // ignore download error gracefully
    }
  }

  return enriched;
}
