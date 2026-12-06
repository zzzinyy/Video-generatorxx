import { StyleId } from "../types/video";

export interface RetentionCheck {
  level: "good" | "warn" | "bad";
  message: string;
}

export interface RetentionReport {
  score: number;
  trafficLight: "green" | "amber" | "red";
  estimatedSec: number;
  wordCount: number;
  sentenceCount: number;
  checks: RetentionCheck[];
}

export function analyzeScriptRetention(script: string, styleId: StyleId): RetentionReport {
  const clean = script
    .replace(/\*\*/g, "")
    .replace(/[#`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) {
    return {
      score: 10,
      trafficLight: "red",
      estimatedSec: 0,
      wordCount: 0,
      sentenceCount: 0,
      checks: [
        { level: "bad", message: "Escribe un tema o guion para analizar la retención." },
      ],
    };
  }

  const words = clean.split(/\s+/).filter(Boolean);
  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const checks: RetentionCheck[] = [];
  let score = 55;

  // 1. First 2 seconds hook check
  const firstSentence = sentences[0] || "";
  const firstWords = firstSentence.split(/\s+/).filter(Boolean);
  const hasHookSignal =
    /[?¿!¡]/.test(firstSentence) ||
    /\b(estos|estas|mira|ojo|cuidado|secreto|verdad|millones|por qu[eé]|cu[aá]nto|cómo|como|wait|nobody|why|how|three|four)\b/i.test(
      firstSentence
    );

  if (firstWords.length >= 4 && firstWords.length <= 16 && hasHookSignal) {
    score += 18;
    checks.push({
      level: "good",
      message: "Gancho fuerte en los primeros 2 segundos.",
    });
  } else if (firstWords.length > 20) {
    score -= 10;
    checks.push({
      level: "warn",
      message: `Frase 1 larga (${firstWords.length} palabras): recórtala a 10-15 palabras para frenar el scroll.`,
    });
  } else {
    score += 5;
    checks.push({
      level: "warn",
      message: "Gancho inicial aceptable: añade una cifra o pregunta en los primeros 2 segundos.",
    });
  }

  // 2. Pacing check across each sentence
  const longSentences: number[] = [];
  sentences.forEach((s, idx) => {
    const wc = s.split(/\s+/).filter(Boolean).length;
    if (wc > 26) longSentences.push(idx + 1);
  });

  if (longSentences.length === 0 && sentences.length >= 4) {
    score += 12;
    checks.push({
      level: "good",
      message: `Ritmo ágil en ${sentences.length} frases cortas sin caídas de atención.`,
    });
  } else if (longSentences.length > 0) {
    score -= Math.min(18, longSentences.length * 6);
    checks.push({
      level: "warn",
      message: `Frase ${longSentences[0]} muy larga: acórtala para mantener ritmo.`,
    });
  } else {
    checks.push({
      level: "warn",
      message: "Guion corto: añade 4-5 puntos con ejemplos o cifras para llegar a 25-45s.",
    });
  }

  // 3. Comment CTA check
  const tailText = sentences.slice(-2).join(" ");
  if (/[?¿]/.test(tailText) || /comentarios|comments|comentários|opinas|opini[oó]n/i.test(tailText)) {
    score += 10;
    checks.push({
      level: "good",
      message: "Cierre con pregunta ideal para comentarios.",
    });
  } else {
    score -= 8;
    checks.push({
      level: "bad",
      message: "Falta pregunta directa al final para incentivar comentarios.",
    });
  }

  // 4. Infinite loop grammatical connector check
  const lastSentence = sentences[sentences.length - 1] || "";
  const firstToken = (firstWords[0] || "").toLowerCase().replace(/^[¿¡"'«»]+/, "");
  const hasLoopBridge =
    /(?:raz[oó]n\s+(?:de|por\s+la\s+que)|todo\s+empieza\s+con|explica\s+por\s+qu[eé]|explica\s+est[oa]s?|exact\s+reason\s+behind|all\s+starts\s+with|por\s+eso\s+hoy)\s*[,….]*$/i.test(
      lastSentence
    ) ||
    (firstToken.length >= 3 && lastSentence.toLowerCase().endsWith(firstToken));

  if (hasLoopBridge) {
    score += 10;
    checks.push({
      level: "good",
      message: "Loop Infinito activo: la última frase enlaza directo con el arranque.",
    });
  } else if (styleId !== "chat-story") {
    checks.push({
      level: "warn",
      message: "Tip: usa «Mejorar / Redactar Guion» para activar el Loop Infinito y subir retención.",
    });
  }

  const finalScore = Math.max(15, Math.min(100, score));
  const trafficLight: RetentionReport["trafficLight"] =
    finalScore >= 80 ? "green" : finalScore >= 55 ? "amber" : "red";
  const estimatedSec = Math.max(4, Math.round(words.length / 2.55));

  return {
    score: finalScore,
    trafficLight,
    estimatedSec,
    wordCount: words.length,
    sentenceCount: sentences.length,
    checks,
  };
}
