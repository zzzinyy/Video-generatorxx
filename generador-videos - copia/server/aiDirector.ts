import { FlatStickerKind } from "../src/types/video";
import { readEnvLocal } from "./envStore";

export interface AIDirectorCard {
  text: string;
  icon: FlatStickerKind;
}

export interface AIDirectorScene {
  text: string;
  icon: FlatStickerKind;
  cardText: string;
  numberStat?: string;
}

export interface AIDirectorResult {
  title: string;
  narration: string;
  scenes: AIDirectorScene[];
  summaryCards: AIDirectorCard[];
  closingQuestion: string;
}

const AVAILABLE_ICONS: FlatStickerKind[] = [
  "calendar",
  "spain-map",
  "hemicycle-seats",
  "document",
  "piggy-bank",
  "bar-chart",
  "pawn-citizen",
  "pawn-group",
  "gavel",
  "shield-check",
  "lightbulb-bolt",
  "magnifying-glass",
  "banknote",
  "coin",
  "house",
  "car",
  "factory",
  "hospital",
  "school-building",
  "ballot-box",
  "padlock",
  "wifi-signal",
];

function isValidIcon(kind: string): kind is FlatStickerKind {
  return AVAILABLE_ICONS.includes(kind as FlatStickerKind);
}

function cleanText(t: string): string {
  return String(t ?? "").replace(/\s+/g, " ").trim();
}

function maxWords(t: string, max: number): string {
  const words = cleanText(t).split(/\s+/).filter(Boolean);
  return words.slice(0, max).join(" ") || "Clave";
}

export type AIProvider = "gemini" | "groq";

export function getAIProviderKey(): { provider: AIProvider; key: string } | null {
  const env = readEnvLocal();
  const gemini = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  const groq = env.GROQ_API_KEY || process.env.GROQ_API_KEY;
  if (gemini) return { provider: "gemini", key: gemini };
  if (groq) return { provider: "groq", key: groq };
  return null;
}

export function hasAIKey(): boolean {
  return Boolean(getAIProviderKey());
}

function buildDirectorPrompt(text: string): string {
  const iconList = AVAILABLE_ICONS.join(", ");
  return `Eres un director de vídeos explicativos verticales 9:16 para redes sociales en español.
Analiza el siguiente guion y devuelve ÚNICAMENTE un objeto JSON válido (sin markdown, sin texto antes ni después) con esta estructura exacta:

{
  "title": "titulo limpio del tema, maximo 6 palabras",
  "narration": "guion narrado natural, listo para edge-tts (siglas y fechas normalizadas, ej. 29N -> veintinueve ene, PSOE -> Psoe), sin frases genericas de relleno",
  "scenes": [
    { "text": "frase de la escena", "icon": "calendar", "cardText": "texto corto de tarjeta maximo 3 palabras con sentido completo", "numberStat": "29%" }
  ],
  "summaryCards": [
    { "text": "conclusion 1 maximo 3 palabras", "icon": "calendar" },
    { "text": "conclusion 2 maximo 3 palabras", "icon": "piggy-bank" },
    { "text": "conclusion 3 maximo 3 palabras", "icon": "hemicycle-seats" },
    { "text": "conclusion 4 maximo 3 palabras", "icon": "gavel" }
  ],
  "closingQuestion": "pregunta final coherente con el tema exacto del video"
}

Reglas estrictas e innegociables:
1. title: maximo 6 palabras, sin comillas innecesarias.
2. narration: guion hablado completo y natural, con datos reales especificos sobre el tema y cierre en loop infinito que conecte con el arranque. Prohibidas frases genericas de relleno. Normaliza siglas y fechas para que edge-tts las lea sin pausas raras (ej. 29N -> veintinueve ene, PSOE -> Psoe).
3. scenes: UNA entrada por cada frase significativa del guion. Cada icono DEBE elegirse de esta lista exacta y NO se permite ninguno otro: ${iconList}. Nunca uses "wifi-signal" para fechas o estadisticas.
4. cardText: maximo 3 palabras, con sentido gramatical completo (ejemplos: "Debate a 4", "Fecha: 26-N", "Impacto economico", "Propuestas clave"). Nunca recortes palabras que queden sin sentido.
5. numberStat: solo rellena si la frase contiene una cifra cuantitativa real (%, EUR, millones). Nunca si es parte de una fecha. Omitir el campo si no aplica.
6. summaryCards: EXACTAMENTE 4 entradas, cada una maximo 3 palabras y sentido completo, icono distinto y coherente entre si.
7. closingQuestion: UNA pregunta final coherente con el tema exacto del video.

Guion a analizar:
"""
${cleanText(text)}
"""
`;
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const stripped = String(raw ?? "")
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();
    if (!stripped) return null;

    try {
      const direct = JSON.parse(stripped);
      if (direct && typeof direct === "object" && !Array.isArray(direct)) {
        return direct as Record<string, unknown>;
      }
    } catch {
      // Fall back to slicing outermost JSON object braces
    }

    const firstBrace = stripped.indexOf("{");
    const lastBrace = stripped.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace <= firstBrace) return null;
    const candidate = stripped.slice(firstBrace, lastBrace + 1);
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function parseDirectorJSON(raw: string): AIDirectorResult | null {
  try {
    const parsed = extractJsonObject(raw) as Record<string, any> | null;
    if (!parsed) return null;
    if (typeof parsed.title !== "string") return null;
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) return null;
    if (!Array.isArray(parsed.summaryCards)) return null;

    const scenes: AIDirectorScene[] = parsed.scenes
      .slice(0, 12)
      .map((s: any) => ({
        text: maxWords(s.text, 40),
        icon: isValidIcon(s.icon) ? s.icon : "document",
        cardText: maxWords(s.cardText, 3),
        numberStat: s.numberStat && /%|EUR|millones|millona/i.test(String(s.numberStat))
          ? String(s.numberStat).replace(/[^0-9%,EUR. ]/g, "").slice(0, 12)
          : undefined,
      }))
      .filter((s: AIDirectorScene) => s.text);

    if (scenes.length === 0) return null;

    const summaryCards: AIDirectorCard[] = [];
    const usedIcons = new Set<FlatStickerKind>();
    for (const c of parsed.summaryCards) {
      if (summaryCards.length >= 4) break;
      let icon = isValidIcon(c.icon) ? c.icon : "document";
      if (usedIcons.has(icon)) {
        const alt = AVAILABLE_ICONS.find((k) => !usedIcons.has(k));
        if (!alt) continue;
        icon = alt;
      }
      usedIcons.add(icon);
      summaryCards.push({ text: maxWords(c.text, 3), icon });
    }
    while (summaryCards.length < 4) {
      const alt = AVAILABLE_ICONS.find((k) => !usedIcons.has(k)) || "shield-check";
      usedIcons.add(alt);
      summaryCards.push({ text: "Clave del asunto", icon: alt });
    }

    return {
      title: maxWords(parsed.title, 6),
      narration: typeof parsed.narration === "string" && parsed.narration.trim()
        ? parsed.narration.trim()
        : maxWords(parsed.title, 6),
      scenes,
      summaryCards: summaryCards.slice(0, 4),
      closingQuestion: maxWords(parsed.closingQuestion ?? "¿Qué opinas de esto?", 12),
    };
  } catch {
    return null;
  }
}

export interface AITextPromptOptions {
  maxTokens?: number;
  temperature?: number;
  responseMimeType?: string;
}

export async function callAITextPrompt(
  prompt: string,
  maxTokensOrOpts: number | AITextPromptOptions = 3200
): Promise<string | null> {
  const maxTokens =
    typeof maxTokensOrOpts === "number" ? maxTokensOrOpts : (maxTokensOrOpts.maxTokens ?? 3200);
  const temperature =
    typeof maxTokensOrOpts === "number" ? 0.35 : (maxTokensOrOpts.temperature ?? 0.35);
  const responseMimeType =
    typeof maxTokensOrOpts === "number" ? undefined : maxTokensOrOpts.responseMimeType;
  const cfg = getAIProviderKey();
  if (!cfg) return null;
  try {
    if (cfg.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${cfg.key}`;
      const generationConfig: Record<string, unknown> = {
        temperature,
        maxOutputTokens: maxTokens,
      };
      if (responseMimeType) {
        generationConfig.responseMimeType = responseMimeType;
      }
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(18000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
    }
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.key}`,
      },
      signal: AbortSignal.timeout(18000),
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        temperature,
        max_tokens: maxTokens,
        ...(responseMimeType === "application/json"
          ? { response_format: { type: "json_object" } }
          : {}),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

export async function callAIDirector(text: string): Promise<AIDirectorResult | null> {
  const prompt = buildDirectorPrompt(text);
  const raw = await callAITextPrompt(prompt, 2500);
  if (!raw) return null;
  return parseDirectorJSON(raw);
}