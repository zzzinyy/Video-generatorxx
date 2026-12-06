import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";
import { readEnvLocal, writeEnvLocal } from "./envStore";

const OUT_DIR = path.resolve(process.cwd(), "out");

function findMp4Box(
  buf: Buffer,
  targetType: string,
  start = 0,
  end = buf.length
): { start: number; end: number } | null {
  let offset = start;
  while (offset + 8 <= end) {
    const size32 = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    let headerSize = 8;
    let boxSize = size32;
    if (size32 === 1 && offset + 16 <= end) {
      boxSize = Number(buf.readBigUInt64BE(offset + 8));
      headerSize = 16;
    } else if (size32 === 0) {
      boxSize = end - offset;
    }
    if (boxSize < headerSize) break;
    const boxEnd = Math.min(end, offset + boxSize);
    if (type === targetType) {
      return { start: offset + headerSize, end: boxEnd };
    }
    offset = boxEnd;
  }
  return null;
}

export function inspectMp4Metadata(mp4Path: string): {
  width: number;
  height: number;
  durationSec: number;
} {
  const buf = fs.readFileSync(mp4Path);
  const moov = findMp4Box(buf, "moov", 0, buf.length);
  if (!moov) {
    return { width: 0, height: 0, durationSec: 0 };
  }

  let durationSec = 0;
  const mvhd = findMp4Box(buf, "mvhd", moov.start, moov.end);
  if (mvhd && mvhd.start + 20 <= mvhd.end) {
    const version = buf[mvhd.start];
    const timescale =
      version === 1
        ? buf.readUInt32BE(mvhd.start + 20)
        : buf.readUInt32BE(mvhd.start + 12);
    const durationUnits =
      version === 1 && mvhd.start + 32 <= mvhd.end
        ? Number(buf.readBigUInt64BE(mvhd.start + 24))
        : buf.readUInt32BE(mvhd.start + 16);
    if (timescale > 0) {
      durationSec = Number((durationUnits / timescale).toFixed(2));
    }
  }

  let width = 0;
  let height = 0;
  let cursor = moov.start;
  while (cursor + 8 <= moov.end) {
    const sz = buf.readUInt32BE(cursor);
    const typ = buf.toString("ascii", cursor + 4, cursor + 8);
    const boxEnd = sz === 0 ? moov.end : Math.min(moov.end, cursor + Math.max(8, sz));
    if (typ === "trak") {
      const tkhd = findMp4Box(buf, "tkhd", cursor + 8, boxEnd);
      if (tkhd) {
        const version = buf[tkhd.start];
        const dimOffset = version === 1 ? 88 : 76;
        if (tkhd.start + dimOffset + 8 <= tkhd.end) {
          const w = buf.readUInt32BE(tkhd.start + dimOffset) >> 16;
          const h = buf.readUInt32BE(tkhd.start + dimOffset + 4) >> 16;
          if (w > 0 && h > 0) {
            width = w;
            height = h;
          }
        }
      }
    }
    if (boxEnd <= cursor) break;
    cursor = boxEnd;
  }

  return { width, height, durationSec };
}

export function formatShortsMetadata(title: string, description: string): {
  shortTitle: string;
  shortDescription: string;
} {
  const cleanTitle = (title || "Video").replace(/\s+/g, " ").trim();
  const hasShortsAtEnd = /\s#shorts\b$/i.test(cleanTitle) && cleanTitle.length <= 100;
  const shortTitle = hasShortsAtEnd
    ? cleanTitle
    : `${cleanTitle.replace(/\s*#shorts\b/gi, "").replace(/\s+/g, " ").trim().slice(0, 92).trim()} #Shorts`;

  const rawDesc = (description || "").trim();
  const firstLine = rawDesc.split(/\r?\n/)[0] || "";
  const shortDescription = (
    /#shorts\b/i.test(firstLine)
      ? rawDesc
      : rawDesc
      ? `#Shorts\n${rawDesc}`
      : "#Shorts"
  ).slice(0, 4900);

  return { shortTitle, shortDescription };
}

function createYoutubeOAuthClient(origin = "http://localhost:3000") {
  const creds = readEnvLocal();
  if (!creds.YOUTUBE_CLIENT_ID || !creds.YOUTUBE_CLIENT_SECRET) {
    throw new Error("Faltan YOUTUBE_CLIENT_ID o YOUTUBE_CLIENT_SECRET en Ajustes de Cuentas.");
  }
  const redirectUri = `${origin.replace(/\/$/, "")}/api/youtube/callback`;
  return new google.auth.OAuth2(
    creds.YOUTUBE_CLIENT_ID,
    creds.YOUTUBE_CLIENT_SECRET,
    redirectUri
  );
}

// === 1. YOUTUBE SHORTS (YouTube Data API v3 + OAuth2 via googleapis) ===
export function buildYoutubeAuthUrl(origin = "http://localhost:3000"): string {
  const oauth2Client = createYoutubeOAuthClient(origin);
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly",
    ],
  });
}

export async function exchangeYoutubeCode(code: string, origin = "http://localhost:3000") {
  const oauth2Client = createYoutubeOAuthClient(origin);
  const { tokens } = await oauth2Client.getToken(code);
  if (!tokens.access_token && !tokens.refresh_token) {
    throw new Error("Google OAuth no devolvió access_token ni refresh_token.");
  }

  const updates: Record<string, string> = {};
  if (tokens.access_token) {
    updates.YOUTUBE_ACCESS_TOKEN = tokens.access_token;
    process.env.YOUTUBE_ACCESS_TOKEN = tokens.access_token;
  }
  if (tokens.refresh_token) {
    updates.YOUTUBE_REFRESH_TOKEN = tokens.refresh_token;
    process.env.YOUTUBE_REFRESH_TOKEN = tokens.refresh_token;
  }
  if (tokens.expiry_date) {
    updates.YOUTUBE_TOKEN_EXPIRY = String(tokens.expiry_date);
    process.env.YOUTUBE_TOKEN_EXPIRY = String(tokens.expiry_date);
  }

  writeEnvLocal(updates);
  return { ok: true, hasRefreshToken: Boolean(tokens.refresh_token || readEnvLocal().YOUTUBE_REFRESH_TOKEN) };
}

export async function uploadVideoToYouTube(params: {
  mp4Filename: string;
  title: string;
  description: string;
  tags?: string[];
  privacyStatus?: "public" | "unlisted" | "private";
  publishAtIso?: string;
}): Promise<{
  id: string;
  url: string;
  warnings: string[];
  metadata: { width: number; height: number; durationSec: number };
}> {
  const mp4Path = path.join(OUT_DIR, path.basename(params.mp4Filename));
  if (!fs.existsSync(mp4Path)) {
    throw new Error(`No existe el archivo ${params.mp4Filename} en /out.`);
  }

  const mp4Meta = inspectMp4Metadata(mp4Path);
  if (mp4Meta.width > 0 && mp4Meta.height > 0 && (mp4Meta.width !== 1080 || mp4Meta.height !== 1920)) {
    throw new Error(
      `Resolución inválida (${mp4Meta.width}x${mp4Meta.height}). YouTube Shorts requiere exactamente 1080x1920 (9:16).`
    );
  }

  const warnings: string[] = [];
  if (mp4Meta.durationSec > 59) {
    const warn = `Aviso YouTube Shorts: el vídeo dura ${mp4Meta.durationSec}s (> 59s). YouTube puede reclasificarlo fuera del feed clásico de Shorts <=60s.`;
    warnings.push(warn);
    console.warn(`⚠️ ${warn}`);
  }

  const fileCreds = readEnvLocal();
  const clientId = fileCreds.YOUTUBE_CLIENT_ID || process.env.YOUTUBE_CLIENT_ID || "";
  const clientSecret = fileCreds.YOUTUBE_CLIENT_SECRET || process.env.YOUTUBE_CLIENT_SECRET || "";
  const refreshToken = fileCreds.YOUTUBE_REFRESH_TOKEN || process.env.YOUTUBE_REFRESH_TOKEN || "";
  const accessToken = fileCreds.YOUTUBE_ACCESS_TOKEN || process.env.YOUTUBE_ACCESS_TOKEN || "";

  if (!clientId || !clientSecret) {
    throw new Error("Faltan YOUTUBE_CLIENT_ID o YOUTUBE_CLIENT_SECRET en .env.local / Ajustes.");
  }
  if (!refreshToken && !accessToken) {
    throw new Error("Canal de YouTube no conectado todavía. Pulsa «Conectar Canal de YouTube».");
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    "http://localhost:3000/api/youtube/callback"
  );

  // Use refresh_token primarily so googleapis always obtains a fresh valid access token
  if (refreshToken) {
    oauth2Client.setCredentials({ refresh_token: refreshToken });
  } else {
    oauth2Client.setCredentials({ access_token: accessToken });
  }

  oauth2Client.on("tokens", (tokens) => {
    const updates: Record<string, string> = {};
    if (tokens.access_token) {
      updates.YOUTUBE_ACCESS_TOKEN = tokens.access_token;
      process.env.YOUTUBE_ACCESS_TOKEN = tokens.access_token;
    }
    if (tokens.refresh_token) {
      updates.YOUTUBE_REFRESH_TOKEN = tokens.refresh_token;
      process.env.YOUTUBE_REFRESH_TOKEN = tokens.refresh_token;
    }
    if (tokens.expiry_date) {
      updates.YOUTUBE_TOKEN_EXPIRY = String(tokens.expiry_date);
      process.env.YOUTUBE_TOKEN_EXPIRY = String(tokens.expiry_date);
    }
    if (Object.keys(updates).length > 0) {
      writeEnvLocal(updates);
    }
  });

  // Force fresh access token resolution before hitting YouTube API
  const freshToken = await oauth2Client.getAccessToken();
  if (!freshToken?.token) {
    throw new Error(
      "No se pudo obtener un token válido de Google OAuth. Vuelve a pulsar «Conectar Canal de YouTube»."
    );
  }

  const youtube = google.youtube({ version: "v3", auth: oauth2Client });
  const { shortTitle, shortDescription } = formatShortsMetadata(params.title, params.description);
  const tags = Array.from(
    new Set(["Shorts", ...(params.tags || ["Viral"]).map((t) => t.replace(/^#/, "").trim()).filter(Boolean)])
  ).slice(0, 15);
  const statusObj: {
    privacyStatus: "public" | "unlisted" | "private";
    selfDeclaredMadeForKids: boolean;
    publishAt?: string;
  } = {
    privacyStatus: params.publishAtIso ? "private" : params.privacyStatus || "unlisted",
    selfDeclaredMadeForKids: false,
  };
  if (params.publishAtIso) {
    statusObj.publishAt = params.publishAtIso;
  }

  let response;
  try {
    response = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title: shortTitle,
          description: shortDescription,
          tags,
          categoryId: "27",
        },
        status: statusObj,
      },
      media: {
        mimeType: "video/mp4",
        body: fs.createReadStream(mp4Path),
      },
    });
  } catch (err: any) {
    const status = err?.code || err?.response?.status;
    const apiReason = err?.response?.data?.error?.errors?.[0]?.reason;
    const apiMsg = err?.response?.data?.error?.message || err?.message || String(err);

    if (status === 401 || /unauthorized/i.test(String(apiMsg))) {
      try {
        const ch = await youtube.channels.list({ part: ["id"], mine: true });
        if (!ch.data?.items || ch.data.items.length === 0) {
          throw new Error(
            "Tu cuenta Google está conectada, pero no tiene un Canal de YouTube activo (0 canales). Crea tu canal en youtube.com/create_channel o reconecta eligiendo la cuenta que posee el canal."
          );
        }
      } catch (innerErr: any) {
        if (innerErr instanceof Error && innerErr.message.includes("0 canales")) {
          throw innerErr;
        }
      }
      throw new Error(
        `YouTube rechazó la autorización (${apiReason || "Unauthorized"}: ${apiMsg}). Pulsa «Conectar Canal de YouTube» en Ajustes para renovar permisos.`
      );
    }
    throw new Error(`Error subiendo a YouTube (${apiReason || status || "API"}): ${apiMsg}`);
  }

  const videoId = response.data?.id;
  if (!videoId) {
    throw new Error("YouTube Data API v3 no devolvió el ID del vídeo subido.");
  }

  return {
    id: videoId,
    url: `https://youtube.com/shorts/${videoId}`,
    warnings,
    metadata: mp4Meta,
  };
}

// === 2. INSTAGRAM REELS / CAROUSEL (Instagram Graph API) ===
export async function publishToInstagram(params: {
  mp4Filename: string;
  caption: string;
  carouselPngUrls?: string[];
}): Promise<{ id: string; mode: "reels" | "carousel" }> {
  const creds = readEnvLocal();
  if (!creds.INSTAGRAM_BUSINESS_ID || !creds.INSTAGRAM_ACCESS_TOKEN) {
    throw new Error("Faltan INSTAGRAM_BUSINESS_ID o INSTAGRAM_ACCESS_TOKEN en Ajustes de Cuentas.");
  }

  const base = (creds.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  if (!base || /localhost|127\.0\.0\.1/i.test(base)) {
    throw new Error(
      "Instagram Graph API requiere una URL pública HTTPS (ej. túnel ngrok/Cloudflare) en «URL Pública Base» para descargar el MP4."
    );
  }

  const apiBase = `https://graph.facebook.com/v20.0/${creds.INSTAGRAM_BUSINESS_ID}`;

  if (params.carouselPngUrls && params.carouselPngUrls.length >= 2) {
    const childrenIds: string[] = [];
    for (const relUrl of params.carouselPngUrls.slice(0, 10)) {
      const imgUrl = relUrl.startsWith("http") ? relUrl : `${base}${relUrl}`;
      const childRes = await fetch(`${apiBase}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imgUrl,
          is_carousel_item: true,
          access_token: creds.INSTAGRAM_ACCESS_TOKEN,
        }),
      });
      const childData = (await childRes.json()) as { id?: string; error?: { message?: string } };
      if (!childRes.ok || !childData.id) {
        throw new Error(childData.error?.message || "Error creando item de carrusel Instagram.");
      }
      childrenIds.push(childData.id);
    }

    const parentRes = await fetch(`${apiBase}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        media_type: "CAROUSEL",
        children: childrenIds.join(","),
        caption: params.caption.slice(0, 2100),
        access_token: creds.INSTAGRAM_ACCESS_TOKEN,
      }),
    });
    const parentData = (await parentRes.json()) as { id?: string; error?: { message?: string } };
    if (!parentRes.ok || !parentData.id) {
      throw new Error(parentData.error?.message || "Error creando contenedor carrusel en Instagram.");
    }

    const pubRes = await fetch(`${apiBase}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: parentData.id,
        access_token: creds.INSTAGRAM_ACCESS_TOKEN,
      }),
    });
    const pubData = (await pubRes.json()) as { id?: string; error?: { message?: string } };
    if (!pubRes.ok || !pubData.id) {
      throw new Error(pubData.error?.message || "Error publicando carrusel en Instagram.");
    }
    return { id: pubData.id, mode: "carousel" };
  }

  const videoUrl = `${base}/out/${encodeURIComponent(path.basename(params.mp4Filename))}`;
  const createRes = await fetch(`${apiBase}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      media_type: "REELS",
      video_url: videoUrl,
      caption: params.caption.slice(0, 2100),
      share_to_feed: true,
      access_token: creds.INSTAGRAM_ACCESS_TOKEN,
    }),
  });
  const createData = (await createRes.json()) as { id?: string; error?: { message?: string } };
  if (!createRes.ok || !createData.id) {
    throw new Error(createData.error?.message || "Error creando contenedor Reel en Instagram.");
  }

  // Brief wait for Meta media container ingestion
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const stRes = await fetch(
      `https://graph.facebook.com/v20.0/${createData.id}?fields=status_code&access_token=${encodeURIComponent(
        creds.INSTAGRAM_ACCESS_TOKEN
      )}`
    );
    const stJson = (await stRes.json()) as { status_code?: string };
    if (stJson.status_code === "FINISHED") break;
    if (stJson.status_code === "ERROR") {
      throw new Error("Instagram rechazó el procesamiento del vídeo.");
    }
  }

  const pubRes = await fetch(`${apiBase}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      creation_id: createData.id,
      access_token: creds.INSTAGRAM_ACCESS_TOKEN,
    }),
  });
  const pubData = (await pubRes.json()) as { id?: string; error?: { message?: string } };
  if (!pubRes.ok || !pubData.id) {
    throw new Error(pubData.error?.message || "Error publicando Reel en Instagram.");
  }
  return { id: pubData.id, mode: "reels" };
}

// === 3. TIKTOK CONTENT POSTING API v2 ===
export function buildTiktokAuthUrl(origin = "http://localhost:3000"): string {
  const creds = readEnvLocal();
  if (!creds.TIKTOK_CLIENT_KEY || !creds.TIKTOK_CLIENT_SECRET) {
    throw new Error("Faltan TIKTOK_CLIENT_KEY o TIKTOK_CLIENT_SECRET en Ajustes de Cuentas.");
  }
  const redirectUri = `${origin.replace(/\/$/, "")}/api/tiktok/callback`;
  const params = new URLSearchParams({
    client_key: creds.TIKTOK_CLIENT_KEY,
    scope: "user.info.basic,video.upload,video.publish",
    response_type: "code",
    redirect_uri: redirectUri,
    state: "motionstudio",
  });
  return `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;
}

export async function exchangeTiktokCode(code: string, origin = "http://localhost:3000") {
  const creds = readEnvLocal();
  const redirectUri = `${origin.replace(/\/$/, "")}/api/tiktok/callback`;
  const res = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_key: creds.TIKTOK_CLIENT_KEY,
      client_secret: creds.TIKTOK_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }).toString(),
  });
  const json = (await res.json()) as { access_token?: string; error_description?: string };
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || "No se pudo conectar TikTok OAuth2.");
  }
  writeEnvLocal({ TIKTOK_ACCESS_TOKEN: json.access_token });
  return { ok: true };
}

export async function uploadVideoToTikTok(params: {
  mp4Filename: string;
  title: string;
  mode?: "direct" | "inbox";
}): Promise<{ publishId: string; mode: "direct" | "inbox" }> {
  const creds = readEnvLocal();
  if (!creds.TIKTOK_ACCESS_TOKEN) {
    throw new Error("Cuenta de TikTok no conectada. Configura Client Key/Secret y pulsa Conectar.");
  }
  const mp4Path = path.join(OUT_DIR, path.basename(params.mp4Filename));
  if (!fs.existsSync(mp4Path)) {
    throw new Error(`No existe el archivo ${params.mp4Filename} en /out.`);
  }

  const buffer = fs.readFileSync(mp4Path);
  const mode = params.mode || "inbox";
  const endpoint =
    mode === "direct"
      ? "https://open.tiktokapis.com/v2/post/publish/video/init/"
      : "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/";

  const body =
    mode === "direct"
      ? {
          post_info: {
            title: params.title.slice(0, 150),
            privacy_level: "SELF_ONLY",
            video_cover_timestamp_ms: 0,
          },
          source_info: {
            source: "FILE_UPLOAD",
            video_size: buffer.length,
            chunk_size: buffer.length,
            total_chunk_count: 1,
          },
        }
      : {
          source_info: {
            source: "FILE_UPLOAD",
            video_size: buffer.length,
            chunk_size: buffer.length,
            total_chunk_count: 1,
          },
        };

  const initRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.TIKTOK_ACCESS_TOKEN}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(body),
  });
  const initJson = (await initRes.json()) as {
    data?: { publish_id?: string; upload_url?: string };
    error?: { message?: string };
  };
  if (!initRes.ok || !initJson.data?.upload_url || !initJson.data?.publish_id) {
    throw new Error(initJson.error?.message || "TikTok rechazó la inicialización de subida.");
  }

  const putRes = await fetch(initJson.data.upload_url, {
    method: "PUT",
    headers: {
      "Content-Range": `bytes 0-${buffer.length - 1}/${buffer.length}`,
      "Content-Type": "video/mp4",
    },
    body: buffer,
  });
  if (!putRes.ok) {
    throw new Error(`Error transfiriendo vídeo a TikTok (${putRes.status}).`);
  }

  return { publishId: initJson.data.publish_id, mode };
}
