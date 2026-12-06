import { StyleId } from "../src/types/video";
import { callAITextPrompt, extractJsonObject, hasAIKey } from "./aiDirector";
import {
  extractIdeaKeywords,
  readIdeasHistory,
  stripEmojis,
  writeIdeasHistory,
} from "./ideaStudio";

export const PROHIBITED_OPENINGS = [
  "La verdad sobre",
  "Estos datos concretos",
  "Este cálculo rápido",
  "Esto es lo que cambia",
  "En este vídeo",
  "¿Sabías que",
] as const;

export const HOOK_ARCHETYPES = [
  {
    id: "cifra_directa",
    label: "Cifra o euro directo",
    example: "940 euros al año se escapan sin ruido de tu cuenta por este fallo.",
  },
  {
    id: "pregunta_directa",
    label: "Pregunta directa al espectador",
    example: "¿Firmarías un contrato sabiendo que te cuesta 280 euros extra al mes?",
  },
  {
    id: "advertencia_urgente",
    label: "Advertencia urgente",
    example: "Frena antes de aceptar el próximo recibo si ves este cargo.",
  },
  {
    id: "contraste_rapido",
    label: "Contraste rápido",
    example: "Mientras nueve de cada diez pagan el recargo completo, otros lo anulan en dos minutos.",
  },
  {
    id: "caso_real",
    label: "Caso real",
    example: "Un conductor en Valencia recibió una multa de 200 euros por un detalle mínimo.",
  },
  {
    id: "plazo_cuenta_atras",
    label: "Plazo o cuenta atrás",
    example: "Tienes catorce días exactos tras firmar para recuperar ese importe íntegro.",
  },
] as const;

export interface ScriptAuditResult {
  script: string;
  title?: string;
  hookArchetype: string;
  verifiedUniqueHook: boolean;
  estimatedSeconds: number;
  rewritten: boolean;
  issuesFixed: string[];
}

function normalizeForMatch(s: string): string {
  return stripEmojis(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^[¿¡"'«»\s]+/, "")
    .toLowerCase()
    .trim();
}

export function findBlacklistedOpening(text: string): string | null {
  const norm = normalizeForMatch(text);
  for (const phrase of PROHIBITED_OPENINGS) {
    const normPhrase = normalizeForMatch(phrase);
    if (norm.startsWith(normPhrase) || norm.includes(`. ${normPhrase}`)) {
      return phrase;
    }
  }
  return null;
}

export function estimateSpeechSeconds(script: string): number {
  const words = stripEmojis(script).split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  return Number((words / 2.55 + 1.5).toFixed(1));
}

function getOpeningSignature(script: string): string {
  const firstSentence = stripEmojis(script).split(/[.!?\n]/)[0] || script;
  return normalizeForMatch(firstSentence)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .join(" ");
}

function hasSimilarOpening(script: string, forbiddenOpeningsOrIdeas: string[]): boolean {
  const sig = getOpeningSignature(script);
  const firstSentence = stripEmojis(script).split(/[.!?\n]/)[0] || script;
  const sigTokens = new Set(extractIdeaKeywords(firstSentence));
  for (const prev of forbiddenOpeningsOrIdeas) {
    if (!prev) continue;
    const prevSig = getOpeningSignature(prev);
    if (sig && prevSig && (sig === prevSig || sig.slice(0, 18) === prevSig.slice(0, 18))) {
      return true;
    }
    const prevFirst = stripEmojis(prev).split(/[.!?\n]/)[0] || prev;
    let overlap = 0;
    for (const tok of extractIdeaKeywords(prevFirst)) {
      if (sigTokens.has(tok)) overlap++;
    }
    if (overlap >= 3) return true;
  }
  return false;
}

function trimScriptToMaxSeconds(script: string, maxSec = 58): string {
  const clean = stripEmojis(script).trim();
  if (estimateSpeechSeconds(clean) <= maxSec) return clean;

  // Preserve first hook sentence and last question/loop sentence; drop excess middle lines
  const lines = clean.includes("\n")
    ? clean.split(/\n+/).map((s) => s.trim()).filter(Boolean)
    : clean.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

  if (lines.length <= 2) {
    const words = clean.split(/\s+/).filter(Boolean).slice(0, 136);
    return words.join(" ");
  }

  const kept = [...lines];
  while (kept.length > 2 && estimateSpeechSeconds(kept.join(clean.includes("\n") ? "\n" : " ")) > maxSec) {
    kept.splice(kept.length - 2, 1);
  }
  const joined = kept.join(clean.includes("\n") ? "\n" : " ");
  if (estimateSpeechSeconds(joined) <= maxSec) return joined;
  return joined.split(/\s+/).filter(Boolean).slice(0, 136).join(" ");
}

const BLACKLIST_STRIP_RE =
  /(?:^|[.!?]\s+)(?:la\s+verdad\s+sobre|estos\s+datos\s+concretos(?:\s+sobre|\s+de)?|este\s+c[aá]lculo\s+r[aá]pido(?:\s+sobre|\s+de)?|esto\s+es\s+lo\s+que\s+cambia(?:\s+por\s+dentro)?|en\s+este\s+v[ií]deo|¿?sab[ií]as\s+que)\s*/gi;

function stripAllBlacklistedOpenings(text: string): string {
  return stripEmojis(text)
    .replace(BLACKLIST_STRIP_RE, (full) => (full.startsWith(".") || full.startsWith("!") || full.startsWith("?") ? ". " : ""))
    .replace(/^\.\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fallbackRewriteOpening(
  script: string,
  archetypeIdx: number,
  styleId: StyleId
): string {
  const clean = stripAllBlacklistedOpenings(script);
  const sentences = clean.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const body = sentences.length > 1 ? sentences.slice(1).join(" ") : "";
  const keywords = extractIdeaKeywords(clean);
  const subject = keywords.slice(0, 3).join(" ") || "este cambio";

  if (styleId === "roblox-story") {
    const sceneLines = clean
      .split(/\r?\n+/)
      .flatMap((line) => line.split(/(?<=[.!?])\s+/))
      .map((line) => line.trim())
      .filter(Boolean);
    const hook = `One hidden clue changed everything in ${subject}.`;
    return [hook, ...sceneLines.slice(1)].join("\n");
  }

  const hooks = [
    `Miles de euros están en juego cuando ocurre ${subject} sin aviso.`,
    `¿Sabes qué consecuencia real provoca ${subject} desde el primer día?`,
    `Revisa este detalle antes de dar por bueno ${subject} este mes.`,
    `Mientras la mayoría ignora ${subject}, unos pocos evitan pagar de más.`,
    `Un caso reciente puso en evidencia cuánto cuesta ignorar ${subject}.`,
    `Quedan apenas treinta días de margen legal antes de que cambie ${subject}.`,
  ];
  return [hooks[archetypeIdx % hooks.length], body].filter(Boolean).join(" ").trim();
}

export async function auditAndRewriteScript(params: {
  script: string;
  title?: string;
  topic?: string;
  styleId?: StyleId;
  avoidOpenings?: string[];
  forcedArchetypeIndex?: number;
}): Promise<ScriptAuditResult> {
  const {
    script: rawScript,
    title: rawTitle,
    topic = "",
    styleId = "flat-explainer",
    avoidOpenings = [],
    forcedArchetypeIndex,
  } = params;

  const history = readIdeasHistory();
  const nextArchIdx =
    typeof forcedArchetypeIndex === "number"
      ? forcedArchetypeIndex % HOOK_ARCHETYPES.length
      : (history.hookArchetypeIndex || 0) % HOOK_ARCHETYPES.length;
  const archetype = HOOK_ARCHETYPES[nextArchIdx];

  let script = stripEmojis(rawScript);
  let title = rawTitle ? stripEmojis(rawTitle) : undefined;
  const issuesFixed: string[] = [];

  const blacklistedInScript = findBlacklistedOpening(script);
  const blacklistedInTitle = title ? findBlacklistedOpening(title) : null;
  const estSeconds = estimateSpeechSeconds(script);
  const repetitiveOpening = hasSimilarOpening(script, [
    ...avoidOpenings,
    ...history.recentIdeas.slice(-15),
  ]);

  if (rawScript !== script) issuesFixed.push("emojis_eliminados");
  if (blacklistedInScript) issuesFixed.push(`cliche_eliminado:${blacklistedInScript}`);
  if (blacklistedInTitle) issuesFixed.push(`titulo_cliche:${blacklistedInTitle}`);
  if (repetitiveOpening) issuesFixed.push("apertura_repetida");
  if (estSeconds > 58) issuesFixed.push(`duracion_recortada:${estSeconds}s`);

  const needsRewrite =
    Boolean(blacklistedInScript) ||
    Boolean(blacklistedInTitle) ||
    repetitiveOpening ||
    estSeconds > 58 ||
    issuesFixed.length > 0;

  let rewritten = false;

  if (needsRewrite && hasAIKey() && styleId !== "chat-story") {
    const langInstruction =
      styleId === "roblox-story"
        ? "Redacta en inglés claro y directo para TikTok/Shorts."
        : "Redacta en español de España claro y directo para Edge-TTS.";

    const robloxSceneRule =
      styleId === "roblox-story"
        ? "Para Roblox, conserva entre 15 y 18 líneas de escena separadas por saltos de línea, con 5-9 palabras habladas por línea y un cliffhanger en la última."
        : "";
    const rewritePrompt = `Eres editor jefe anti-clichés para vídeos cortos virales (<= 58 segundos).
Revisa y REESCRIBE el siguiente guion${title ? ` y título` : ""} para cumplir TODAS estas reglas:

1. ARQUETIPO DE GANCHO OBLIGATORIO: "${archetype.label}" (Ejemplo orientativo de estilo: "${archetype.example}").
2. PROHIBIDO usar cualquiera de estas frases cliché en inicio o título: ${PROHIBITED_OPENINGS.map((p) => `"${p}"`).join(", ")}.
3. CERO EMOJIS en guion y título.
4. Duración máxima hablada <= 56 segundos (entre 95 y 135 palabras en total).
5. Evita empezar parecido a estos guiones recientes:
${avoidOpenings.slice(-8).map((o) => `- ${getOpeningSignature(o)}`).join("\n") || "- Ninguno"}
6. ${langInstruction}
7. ${robloxSceneRule}
${topic ? `TEMA: ${topic}` : ""}
GUION ORIGINAL:
"""
${script}
"""
${title ? `TÍTULO ORIGINAL: "${title}"` : ""}

Devuelve ÚNICAMENTE un JSON válido:
{ "script": "guion reescrito completo sin emojis", "title": "titulo corto 4-5 palabras sin emojis" }`;

    const raw = await callAITextPrompt(rewritePrompt, {
      maxTokens: 1200,
      temperature: 0.72,
      responseMimeType: "application/json",
    });
    const parsed = raw ? extractJsonObject(raw) : null;
    if (parsed?.script && String(parsed.script).trim().length > 40) {
      const candidateScript = stripEmojis(String(parsed.script));
      if (!findBlacklistedOpening(candidateScript)) {
        script = candidateScript;
        rewritten = true;
      }
      if (parsed.title) {
        const candidateTitle = stripEmojis(String(parsed.title));
        if (!findBlacklistedOpening(candidateTitle)) {
          title = candidateTitle;
        }
      }
    }
  }

  // Deterministic safety net guaranteeing zero blacklisted phrases, zero emojis, <= 58s
  if (findBlacklistedOpening(script) || hasSimilarOpening(script, avoidOpenings)) {
    script = stripAllBlacklistedOpenings(fallbackRewriteOpening(script, nextArchIdx, styleId));
    rewritten = true;
  } else {
    script = stripAllBlacklistedOpenings(script);
  }
  if (title && findBlacklistedOpening(title)) {
    title = stripAllBlacklistedOpenings(title);
  }

  script = trimScriptToMaxSeconds(script, 58);

  if (typeof forcedArchetypeIndex !== "number") {
    writeIdeasHistory({
      ...history,
      hookArchetypeIndex: (nextArchIdx + 1) % HOOK_ARCHETYPES.length,
    });
  }

  const finalSeconds = estimateSpeechSeconds(script);
  const cleanAfter = !findBlacklistedOpening(script) && finalSeconds <= 58;

  return {
    script,
    title,
    hookArchetype: archetype.label,
    verifiedUniqueHook: cleanAfter,
    estimatedSeconds: finalSeconds,
    rewritten: rewritten || issuesFixed.length > 0,
    issuesFixed,
  };
}

export async function auditBatchScripts(params: {
  entries: Array<{ idea: string; script: string }>;
  styleId: StyleId;
}): Promise<ScriptAuditResult[]> {
  const { entries, styleId } = params;
  const history = readIdeasHistory();
  const previousOpenings: string[] = [...history.recentIdeas.slice(-20)];
  const results: ScriptAuditResult[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const audited = await auditAndRewriteScript({
      script: entry.script,
      topic: entry.idea,
      styleId,
      avoidOpenings: previousOpenings,
      forcedArchetypeIndex: (Number(history.hookArchetypeIndex || 0) + i) % HOOK_ARCHETYPES.length,
    });
    previousOpenings.push(audited.script);
    results.push(audited);
  }

  writeIdeasHistory({
    ...history,
    hookArchetypeIndex:
      (Number(history.hookArchetypeIndex || 0) + entries.length) % HOOK_ARCHETYPES.length,
  });

  return results;
}
