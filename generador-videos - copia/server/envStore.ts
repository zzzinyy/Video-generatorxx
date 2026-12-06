import fs from "node:fs";
import path from "node:path";
import { WatermarkConfig } from "../src/types/video";

const ROOT_DIR = process.cwd();
const ENV_LOCAL_PATH = path.resolve(ROOT_DIR, ".env.local");
const DATA_DIR = path.resolve(ROOT_DIR, "data");
const BRAND_KITS_PATH = path.resolve(DATA_DIR, "brand-kits.json");
const LEGACY_BRAND_KITS_PATH = path.resolve(ROOT_DIR, "brand-kits.json");

export interface SocialCredentials {
  YOUTUBE_CLIENT_ID: string;
  YOUTUBE_CLIENT_SECRET: string;
  YOUTUBE_ACCESS_TOKEN: string;
  YOUTUBE_REFRESH_TOKEN: string;
  YOUTUBE_TOKEN_EXPIRY: string;
  INSTAGRAM_BUSINESS_ID: string;
  INSTAGRAM_ACCESS_TOKEN: string;
  TIKTOK_CLIENT_KEY: string;
  TIKTOK_CLIENT_SECRET: string;
  TIKTOK_ACCESS_TOKEN: string;
  PUBLIC_BASE_URL: string;
  /** Clave gratuita de Google AI Studio (Gemini) */
  GEMINI_API_KEY: string;
  /** Clave gratuita de Groq (alternativa a Gemini) */
  GROQ_API_KEY: string;
}

const DEFAULT_CREDS: SocialCredentials = {
  YOUTUBE_CLIENT_ID: "",
  YOUTUBE_CLIENT_SECRET: "",
  YOUTUBE_ACCESS_TOKEN: "",
  YOUTUBE_REFRESH_TOKEN: "",
  YOUTUBE_TOKEN_EXPIRY: "",
  INSTAGRAM_BUSINESS_ID: "",
  INSTAGRAM_ACCESS_TOKEN: "",
  TIKTOK_CLIENT_KEY: "",
  TIKTOK_CLIENT_SECRET: "",
  TIKTOK_ACCESS_TOKEN: "",
  PUBLIC_BASE_URL: "",
  GEMINI_API_KEY: "",
  GROQ_API_KEY: "",
};

export function readEnvLocal(): SocialCredentials {
  const result: SocialCredentials = { ...DEFAULT_CREDS };
  for (const key of Object.keys(DEFAULT_CREDS) as Array<keyof SocialCredentials>) {
    if (process.env[key]) result[key] = String(process.env[key]);
  }
  if (!fs.existsSync(ENV_LOCAL_PATH)) return result;

  const content = fs.readFileSync(ENV_LOCAL_PATH, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim() as keyof SocialCredentials;
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key in result) {
      result[key] = val;
      if (val) {
        process.env[key] = val;
      }
    }
  }
  return result;
}

export function writeEnvLocal(updates: Partial<SocialCredentials>): SocialCredentials {
  const current = readEnvLocal();
  const merged: SocialCredentials = { ...current };
  for (const [k, v] of Object.entries(updates)) {
    if (typeof v === "string" && k in merged) {
      merged[k as keyof SocialCredentials] = v.trim();
      process.env[k] = v.trim();
    }
  }

  const lines = [
    "# Credenciales locales privadas de Autopublicación (NO subir a repositorios públicos)",
    ...(Object.keys(merged) as Array<keyof SocialCredentials>).map(
      (k) => `${k}="${merged[k].replace(/"/g, '\\"')}"`
    ),
    "",
  ];
  fs.writeFileSync(ENV_LOCAL_PATH, lines.join("\n"), "utf8");
  return merged;
}

export function getSanitizedAccountStatus() {
  const c = readEnvLocal();
  const mask = (v: string) => (v.length > 6 ? `${v.slice(0, 4)}••••${v.slice(-3)}` : v ? "••••" : "");
  return {
    youtube: {
      hasClient: Boolean(c.YOUTUBE_CLIENT_ID && c.YOUTUBE_CLIENT_SECRET),
      connected: Boolean(c.YOUTUBE_REFRESH_TOKEN || c.YOUTUBE_ACCESS_TOKEN),
      clientIdMasked: mask(c.YOUTUBE_CLIENT_ID),
    },
    instagram: {
      connected: Boolean(c.INSTAGRAM_BUSINESS_ID && c.INSTAGRAM_ACCESS_TOKEN),
      businessIdMasked: mask(c.INSTAGRAM_BUSINESS_ID),
    },
    tiktok: {
      hasClient: Boolean(c.TIKTOK_CLIENT_KEY && c.TIKTOK_CLIENT_SECRET),
      connected: Boolean(c.TIKTOK_ACCESS_TOKEN),
      clientKeyMasked: mask(c.TIKTOK_CLIENT_KEY),
    },
    publicBaseUrl: c.PUBLIC_BASE_URL || "http://localhost:3000",
    ai: {
      hasGemini: Boolean(c.GEMINI_API_KEY),
      hasGroq: Boolean(c.GROQ_API_KEY),
      provider: c.GEMINI_API_KEY ? "gemini" : c.GROQ_API_KEY ? "groq" : null,
      keyMasked: c.GEMINI_API_KEY
        ? `${c.GEMINI_API_KEY.slice(0, 4)}••••${c.GEMINI_API_KEY.slice(-3)}`
        : c.GROQ_API_KEY
        ? `${c.GROQ_API_KEY.slice(0, 4)}••••${c.GROQ_API_KEY.slice(-3)}`
        : "",
    },
  };
}

export interface BrandKitProfile {
  id: string;
  name: string;
  accentColor: string;
  voice: string;
  language: "es" | "en" | "pt";
  watermark: WatermarkConfig;
}

export interface BrandKitsStore {
  activeKitId: string;
  kits: BrandKitProfile[];
}

const DEFAULT_BRAND_KITS: BrandKitProfile[] = [
  {
    id: "kit-default-es",
    name: "Canal Principal ES",
    accentColor: "#E63926",
    voice: "es-ES-AlvaroNeural",
    language: "es",
    watermark: {
      enabled: false,
      type: "text",
      text: "@mi_canal",
      position: "center",
      opacity: 20,
      scale: 1,
      antiTheftMotion: false,
    },
  },
];

export function readBrandKitsStore(): BrandKitsStore {
  const sourcePath = fs.existsSync(BRAND_KITS_PATH)
    ? BRAND_KITS_PATH
    : fs.existsSync(LEGACY_BRAND_KITS_PATH)
    ? LEGACY_BRAND_KITS_PATH
    : null;

  if (!sourcePath) {
    return {
      activeKitId: DEFAULT_BRAND_KITS[0].id,
      kits: structuredClone(DEFAULT_BRAND_KITS),
    };
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(sourcePath, "utf8")) as unknown;
    if (Array.isArray(parsed)) {
      const kits = parsed.length > 0 ? (parsed as BrandKitProfile[]) : structuredClone(DEFAULT_BRAND_KITS);
      return { activeKitId: kits[0].id, kits };
    }
    if (parsed && typeof parsed === "object") {
      const rec = parsed as { activeKitId?: string; kits?: BrandKitProfile[] };
      const kits =
        Array.isArray(rec.kits) && rec.kits.length > 0
          ? rec.kits
          : structuredClone(DEFAULT_BRAND_KITS);
      const activeKitId =
        typeof rec.activeKitId === "string" && kits.some((k) => k.id === rec.activeKitId)
          ? rec.activeKitId
          : kits[0].id;
      return { activeKitId, kits };
    }
  } catch {
    // ignore corrupt JSON and use defaults
  }

  return {
    activeKitId: DEFAULT_BRAND_KITS[0].id,
    kits: structuredClone(DEFAULT_BRAND_KITS),
  };
}

export function writeBrandKitsStore(
  kits: BrandKitProfile[],
  activeKitId?: string
): BrandKitsStore {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const safeKits = kits.length > 0 ? kits : structuredClone(DEFAULT_BRAND_KITS);
  const resolvedActiveId =
    activeKitId && safeKits.some((k) => k.id === activeKitId)
      ? activeKitId
      : safeKits[0].id;
  const payload: BrandKitsStore = {
    activeKitId: resolvedActiveId,
    kits: safeKits,
  };
  fs.writeFileSync(BRAND_KITS_PATH, JSON.stringify(payload, null, 2), "utf8");
  return payload;
}

export function readBrandKits(): BrandKitProfile[] {
  return readBrandKitsStore().kits;
}

export function writeBrandKits(kits: BrandKitProfile[]): BrandKitProfile[] {
  return writeBrandKitsStore(kits).kits;
}
