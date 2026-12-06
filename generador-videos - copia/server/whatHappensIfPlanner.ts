import { WhatHappensIfStage } from "../src/types/video";
import { callAITextPrompt, extractJsonObject, hasAIKey } from "./aiDirector";

export interface WhatHappensIfPlanResult {
  scenarioTitle: string;
  vitalLabel: string;
  stages: WhatHappensIfStage[];
  script: string;
  usedAI: boolean;
}

function clampDanger(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(20, Math.min(100, Math.round(n)));
}

function sanitizeStages(rawStages: unknown[], topic: string): WhatHappensIfStage[] {
  const defaults = [25, 42, 60, 78, 92, 99];
  return rawStages
    .slice(0, 6)
    .map((item, idx) => {
      const rec = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const narration = String(rec.narration || "").trim();
      const timeLabel = String(rec.timeLabel || `Fase ${idx + 1}`).trim().slice(0, 24);
      const dangerLevel = clampDanger(rec.dangerLevel, defaults[idx] ?? 70);
      const imagePrompt = String(
        rec.imagePrompt ||
          `First-person POV hyperrealistic vertical 9:16 photo, dramatic survival scene about ${topic}, stage ${timeLabel}, volumetric lighting, 8k, photorealistic`
      ).trim();

      return {
        id: `whi-stage-${idx + 1}`,
        narration: narration || `En este instante (${timeLabel}), tu cuerpo reacciona al límite.`,
        timeLabel,
        dangerLevel,
        imagePrompt,
        durationSec: 4.5,
        spokenWordCount: Math.max(4, narration.split(/\s+/).filter(Boolean).length),
      };
    })
    .filter((s) => s.narration.length > 0);
}

function buildFallbackStages(topic: string): WhatHappensIfPlanResult {
  const cleanTopic = topic.trim() || "un ascensor en caída libre";
  const stages: WhatHappensIfStage[] = [
    {
      id: "whi-stage-1",
      narration: `Si de golpe te enfrentas a ${cleanTopic}, los primeros segundos deciden tu reacción.`,
      timeLabel: "0.5s",
      dangerLevel: 32,
      imagePrompt: `First-person POV hyperrealistic vertical 9:16 photograph looking down inside ${cleanTopic}, tense initial moment, cinematic wide angle lens, dramatic fluorescent lighting, realistic textures, 8k`,
      durationSec: 4.2,
      spokenWordCount: 14,
    },
    {
      id: "whi-stage-2",
      narration: `Al cabo de cinco segundos, la adrenalina dispara tu pulso y el entorno cambia por completo.`,
      timeLabel: "5s",
      dangerLevel: 54,
      imagePrompt: `First-person POV vertical 9:16 shot inside ${cleanTopic}, hands bracing against metal wall, subtle motion blur, dramatic emergency amber lighting, hyperrealistic survival photography`,
      durationSec: 4.4,
      spokenWordCount: 16,
    },
    {
      id: "whi-stage-3",
      narration: `En treinta segundos, la presión y la falta de control multiplican el riesgo físico.`,
      timeLabel: "30s",
      dangerLevel: 74,
      imagePrompt: `First-person POV hyperrealistic vertical 9:16 close view during ${cleanTopic}, dust particles floating in flashlight beam, intense red warning reflection, cinematic survival realism`,
      durationSec: 4.5,
      spokenWordCount: 15,
    },
    {
      id: "whi-stage-4",
      narration: `Al llegar al minuto crítico, solo proteger cabeza y columna evita un impacto fatal.`,
      timeLabel: "Minuto 1",
      dangerLevel: 91,
      imagePrompt: `First-person POV hyperrealistic vertical 9:16 dramatic angle bracing low on floor during ${cleanTopic}, sparks and high tension atmosphere, crisp 35mm lens, photorealistic`,
      durationSec: 4.6,
      spokenWordCount: 15,
    },
    {
      id: "whi-stage-5",
      narration: `Tras el impacto final, el silencio vuelve y entiendes qué salvó tu vida en`,
      timeLabel: "Final",
      dangerLevel: 98,
      imagePrompt: `First-person POV hyperrealistic vertical 9:16 aftermath scene of ${cleanTopic}, beam of rescue light cutting through smoke, dramatic relief contrast, photorealistic 8k`,
      durationSec: 4.3,
      spokenWordCount: 15,
    },
  ];

  return {
    scenarioTitle: cleanTopic,
    vitalLabel: "NIVEL DE PELIGRO",
    stages,
    script: stages.map((s) => s.narration).join(" "),
    usedAI: false,
  };
}

export async function planWhatHappensIf(topic: string): Promise<WhatHappensIfPlanResult> {
  const cleanTopic = topic.trim() || "¿Qué pasaría si te quedas atrapado en un ascensor en caída libre?";

  if (hasAIKey()) {
    const prompt = `Eres un guionista experto en vídeos virales POV de supervivencia y ciencia ("What Happens If") en formato vertical 9:16.
Tema del usuario: "${cleanTopic}"

Divide esta situación en 5 a 6 etapas cronológicas intensas en segunda persona ("tú").
Devuelve ÚNICAMENTE un JSON válido (sin markdown ni texto extra) con esta estructura exacta:
{
  "scenarioTitle": "Título corto e impactante en español (máximo 7 palabras)",
  "vitalLabel": "NIVEL DE PELIGRO",
  "stages": [
    {
      "narration": "Frase directa en español en segunda persona (10-16 palabras), sin relleno ni clichés",
      "timeLabel": "0.5s",
      "dangerLevel": 35,
      "imagePrompt": "Hyperrealistic first-person POV vertical 9:16 prompt in English describing exactly what the viewer sees in front of them, dramatic lighting, camera angle, photorealistic 8k"
    }
  ]
}

Reglas:
1. 5 o 6 etapas cronológicas (ej. "0.5s", "30s", "Hora 1", "Hora 12", "Día 3").
2. dangerLevel es un número entero entre 20 y 100 que aumenta progresivamente según el peligro físico.
3. imagePrompt SIEMPRE en inglés, estilo POV hiperrealista vertical 9:16, muy descriptivo para generarlo en Perchance/Creen AI.
4. La última etapa termina en un gancho suave o loop infinito que conecte con el título inicial.`;

    const raw = await callAITextPrompt(prompt, 2600);
    if (raw) {
      const parsed = extractJsonObject(raw) as {
        scenarioTitle?: string;
        vitalLabel?: string;
        stages?: unknown[];
      } | null;

      if (parsed && Array.isArray(parsed.stages) && parsed.stages.length >= 3) {
        const stages = sanitizeStages(parsed.stages, cleanTopic);
        if (stages.length >= 3) {
          return {
            scenarioTitle: String(parsed.scenarioTitle || cleanTopic).trim(),
            vitalLabel: String(parsed.vitalLabel || "NIVEL DE PELIGRO").trim(),
            stages,
            script: stages.map((s) => s.narration).join(" "),
            usedAI: true,
          };
        }
      }
    }
  }

  return buildFallbackStages(cleanTopic);
}
