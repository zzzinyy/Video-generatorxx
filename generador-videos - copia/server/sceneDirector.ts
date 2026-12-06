import {
  BreakdownLayer,
  BreakdownScene,
  BreakdownSceneMode,
  Educational3DProps,
  EducationalArrow,
  EducationalModelType,
  EducationalScene,
  Explainer3DCameraPreset,
  Explainer3DLayout,
  Explainer3DScene,
  Explainer3DShape,
  FlatExplainerScene,
  GraphPoint,
  GraphScene,
  GraphSceneVisual,
  MapScene,
  MapSceneMode,
  MinimalCameraScale,
  MinimalScene,
  MinimalSceneMode,
  RobloxAction,
  RobloxAvatarConfig,
  RobloxCameraShot,
  RobloxEnvironmentType,
  RobloxExpression,
  RobloxOutfitPattern,
  RobloxScene,
  RobloxSubgenre,
  StickCameraFraming,
  StickMood,
  StickPose,
  StickProp,
  StickScene,
  StickSceneTheme,
} from "../src/types/video";
import {
  analyzeSentenceSemantics,
  extractConciseTitle,
  isHardwareBreakdownTopic,
  smartTruncateAtWord,
} from "../src/utils/semanticIcons";
import { buildFlatExplainerRichPlan } from "./flatExplainerDirector";

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function clampSceneCount(targetDurationSec?: number, minScenes = 6, maxScenes = 15): number {
  if (!targetDurationSec || targetDurationSec <= 18) return minScenes;
  const computed = Math.round(targetDurationSec / 5.2);
  return Math.max(minScenes, Math.min(maxScenes, computed));
}

function estimateWordsForDuration(targetSeconds: number, wordsPerSecond = 2.45): number {
  return Math.max(18, Math.round(targetSeconds * wordsPerSecond));
}

/**
 * Splits a multi-clause prompt or single long sentence into natural clauses before falling back
 * to domain beats, preserving the user's actual subject across all scenes.
 */
function splitIntoNaturalClauses(text: string): string[] {
  const sentences = splitSentences(text);
  const clauses: string[] = [];
  for (const s of sentences) {
    if (s.split(/\s+/).length > 14 && /[,;:]/.test(s)) {
      const parts = s
        .split(/\s*[,;:]\s+/)
        .map((p) => p.trim())
        .filter((p) => p.split(/\s+/).length >= 3);
      if (parts.length >= 2) {
        clauses.push(...parts);
        continue;
      }
    }
    clauses.push(s);
  }
  return clauses;
}

export function buildNarrativeSegments(
  baseText: string,
  sceneCount: number,
  targetDurationSec: number | undefined,
  lang: "es" | "en",
  domainBeats: string[]
): { segments: string[]; fullScript: string } {
  const clauses = splitIntoNaturalClauses(baseText);
  const effectiveBase = clauses.length > 0 ? clauses : [baseText.trim() || domainBeats[0]];

  const rawSegments: string[] = [];
  for (let i = 0; i < sceneCount; i++) {
    if (i < effectiveBase.length) {
      rawSegments.push(effectiveBase[i]);
    } else {
      rawSegments.push(domainBeats[(i - effectiveBase.length) % domainBeats.length]);
    }
  }

  if (targetDurationSec && targetDurationSec > 8) {
    const targetWords = estimateWordsForDuration(targetDurationSec, lang === "en" ? 2.55 : 2.4);
    const currentWords = rawSegments.join(" ").split(/\s+/).filter(Boolean).length;

    if (currentWords < targetWords) {
      const extraEs = [
        "Observa cómo este factor transforma directamente el escenario principal.",
        "Al acercar el análisis se distinguen las causas reales detrás de este cambio.",
        "Cada dato confirma la conexión entre estas decisiones y su impacto diario.",
        "Por eso es clave entender primero la raíz del problema paso a paso.",
        "Cuando comparamos ambos escenarios la diferencia se vuelve evidente.",
        "Este punto marca el equilibrio entre riesgo, coste y resultado.",
      ];
      const extraEn = [
        "Every second brings them closer to the truth hidden in the dark.",
        "Footsteps echo louder as the camera closes in on their reaction.",
        "There is no turning back now, and every choice matters.",
        "Shadows stretch across the ground while tension builds.",
        "From above, the entire path ahead looks even more dangerous.",
        "Only quick thinking can save them before time runs out.",
      ];
      const pool = lang === "en" ? extraEn : extraEs;

      let safety = 0;
      let segIdx = 0;
      while (
        rawSegments.join(" ").split(/\s+/).filter(Boolean).length < targetWords &&
        safety < sceneCount * 4
      ) {
        const addition = pool[(safety + segIdx) % pool.length];
        if (!rawSegments[segIdx].includes(addition)) {
          rawSegments[segIdx] = `${rawSegments[segIdx].replace(/[.!?]+$/, "")}. ${addition}`;
        }
        segIdx = (segIdx + 1) % sceneCount;
        safety++;
      }
    }
  }

  const normalized = rawSegments.map((s) => {
    const trimmed = s.trim();
    return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
  });

  return {
    segments: normalized,
    fullScript: normalized.join(" "),
  };
}

function distributeSceneDurations(segments: string[], targetDurationSec?: number): number[] {
  const weights = segments.map((seg) => Math.max(4, seg.split(/\s+/).filter(Boolean).length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const totalSec = targetDurationSec ?? Math.max(12, Math.round(totalWeight * 0.44));
  return weights.map((w) => Number(Math.max(2.2, (w / totalWeight) * totalSec).toFixed(2)));
}

function pickHighlightKeyword(headline: string): string {
  const stopWords = new Set([
    "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "en", "por", "para",
    "con", "sin", "sobre", "entre", "que", "como", "cómo", "este", "esta", "esto", "más", "mas",
    "pero", "cuando", "donde", "todo", "cada", "solo", "muy", "sus", "son", "hay", "fue",
    "empieza", "muestra", "explica", "directamente", "actuales", "miramos", "cambia", "cambian",
    "primer", "segundo", "tercer", "punto", "factor", "bloque", "escena",
  ]);
  const words = headline
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w.toLowerCase()));
  if (words.length === 0) {
    const all = headline.split(/\s+/).filter(Boolean);
    return all[all.length - 1] || "Clave";
  }
  return words.sort((a, b) => b.length - a.length)[0];
}

// ============================================================================
// 1. EDUCATIONAL 3D DIRECTOR
// ============================================================================

interface EduStageTemplate {
  bannerRed: string;
  bannerYellow: string;
  stepBadge: string;
  cameraPreset: EducationalScene["cameraPreset"];
  visualStage: EducationalScene["visualStage"];
  cutawayAmount: number;
  statusBadge: EducationalScene["statusBadge"];
  gaugePctStart: number;
  gaugePctEnd: number;
  arrows: EducationalArrow[];
  calloutLabels: [string, string, string];
  beatEs: string;
}

const EDU_VOLCANO_STAGES: EduStageTemplate[] = [
  {
    bannerRed: "ESCENA 1 · EL VALLE",
    bannerYellow: "EL VOLCÁN DESDE FUERA",
    stepBadge: "PLANO GENERAL",
    cameraPreset: "exterior-wide",
    visualStage: "exterior",
    cutawayAmount: 0,
    statusBadge: "none",
    gaugePctStart: 0.1,
    gaugePctEnd: 0.22,
    arrows: [{ direction: "up", color: "red", label: "Calor interno", xPct: 50, yPct: 68 }],
    calloutLabels: ["Cono exterior", "Valle verde", "Base tectónica"],
    beatEs: "En mitad del valle, este volcán parece dormido bajo un cielo tranquilo.",
  },
  {
    bannerRed: "ESCENA 2 · CORTE INTERNO",
    bannerYellow: "EL MAGMA EMPIEZA A SUBIR",
    stepBadge: "CORTE TRANSVERSAL",
    cameraPreset: "cutaway-front",
    visualStage: "cutaway-rise",
    cutawayAmount: 0.82,
    statusBadge: "none",
    gaugePctStart: 0.22,
    gaugePctEnd: 0.52,
    arrows: [
      { direction: "up", color: "red", label: "Ascenso de magma", xPct: 36, yPct: 58 },
      { direction: "inward", color: "blue", label: "Compresión", xPct: 66, yPct: 64 },
    ],
    calloutLabels: ["Chimenea", "Conducto", "Cámara magma"],
    beatEs: "Al hacer un corte subterráneo, vemos el magma ardiente subiendo desde la cámara profunda.",
  },
  {
    bannerRed: "ESCENA 3 · PRESIÓN EXTREMA",
    bannerYellow: "LA ROCA SE AGRIETA",
    stepBadge: "PRIMER PLANO",
    cameraPreset: "closeup-detail",
    visualStage: "pressure-cracks",
    cutawayAmount: 0.88,
    statusBadge: "fail",
    gaugePctStart: 0.52,
    gaugePctEnd: 0.86,
    arrows: [
      { direction: "outward", color: "red", label: "Sobrepresión", xPct: 32, yPct: 52 },
      { direction: "up", color: "red", label: "Gases atrapados", xPct: 62, yPct: 45 },
    ],
    calloutLabels: ["Tapón de roca", "Grietas", "Gas a presión"],
    beatEs: "La presión lateral se dispara y abre grietas incandescentes en la corteza bloqueada.",
  },
  {
    bannerRed: "ESCENA 4 · ¡REBOBINAMOS!",
    bannerYellow: "ASÍ FALLÓ EL TAPÓN",
    stepBadge: "REBOBINADO",
    cameraPreset: "side-profile",
    visualStage: "rewind-fix",
    cutawayAmount: 0.72,
    statusBadge: "rewind",
    gaugePctStart: 0.86,
    gaugePctEnd: 0.45,
    arrows: [{ direction: "down", color: "blue", label: "Alivio fallido", xPct: 35, yPct: 44 }],
    calloutLabels: ["Fractura", "Tensión", "Punto crítico"],
    beatEs: "Rebobinamos un segundo: cuando la chimenea no libera gas, la fractura lateral es inevitable.",
  },
  {
    bannerRed: "ESCENA 5 · ¡ERUPCIÓN!",
    bannerYellow: "ROCAS Y CENIZA AL CIELO",
    stepBadge: "ÁNGULO DRAMÁTICO",
    cameraPreset: "low-dramatic",
    visualStage: "eruption-action",
    cutawayAmount: 0.48,
    statusBadge: "none",
    gaugePctStart: 0.78,
    gaugePctEnd: 1.0,
    arrows: [
      { direction: "up", color: "red", label: "Explosión", xPct: 48, yPct: 34 },
      { direction: "outward", color: "red", label: "Proyectiles", xPct: 66, yPct: 40 },
    ],
    calloutLabels: ["Nube piroclástica", "Bombas lava", "Cráter abierto"],
    beatEs: "Desde abajo, el cráter estalla lanzando rocas incandescentes y columnas densas de humo.",
  },
  {
    bannerRed: "ESCENA 6 · RÍO DE LAVA",
    bannerYellow: "EL TORRENTE AVANZA",
    stepBadge: "SEGUIMIENTO LATERAL",
    cameraPreset: "side-profile",
    visualStage: "flow-advance",
    cutawayAmount: 0.35,
    statusBadge: "none",
    gaugePctStart: 0.95,
    gaugePctEnd: 0.82,
    arrows: [{ direction: "right", color: "red", label: "Flujo 1100°C", xPct: 55, yPct: 68 }],
    calloutLabels: ["Frente de lava", "Ladera", "Roca fundida"],
    beatEs: "Un río brillante de lava desciende por la ladera arrasando todo a su paso.",
  },
  {
    bannerRed: "ESCENA 7 · RESULTADO FINAL",
    bannerYellow: "NUEVA CORTEZA VOLCÁNICA",
    stepBadge: "VISTA AÉREA",
    cameraPreset: "aerial-top",
    visualStage: "success-result",
    cutawayAmount: 0.18,
    statusBadge: "success",
    gaugePctStart: 0.65,
    gaugePctEnd: 0.25,
    arrows: [{ direction: "down", color: "blue", label: "Enfriamiento", xPct: 50, yPct: 52 }],
    calloutLabels: ["Basalto sólido", "Caldera nueva", "Suelo fértil"],
    beatEs: "Desde el aire vemos el resultado: la lava se enfría, forma roca nueva y renueva el paisaje.",
  },
];

const EDU_SUBMARINE_STAGES: EduStageTemplate[] = [
  {
    bannerRed: "ESCENA 1 · SUPERFICIE",
    bannerYellow: "INMERSIÓN DEL SUBMARINO",
    stepBadge: "PLANO GENERAL",
    cameraPreset: "exterior-wide",
    visualStage: "exterior",
    cutawayAmount: 0,
    statusBadge: "none",
    gaugePctStart: 0.05,
    gaugePctEnd: 0.2,
    arrows: [{ direction: "down", color: "blue", label: "Inmersión", xPct: 50, yPct: 66 }],
    calloutLabels: ["Casco exterior", "Torre de mando", "Hélice"],
    beatEs: "En la superficie, el submarino sella sus escotillas antes de descender al océano.",
  },
  {
    bannerRed: "ESCENA 2 · CORTE INTERIOR",
    bannerYellow: "TANQUES DE LASTRE EN ACCIÓN",
    stepBadge: "CORTE TRANSVERSAL",
    cameraPreset: "cutaway-front",
    visualStage: "cutaway-rise",
    cutawayAmount: 0.82,
    statusBadge: "none",
    gaugePctStart: 0.2,
    gaugePctEnd: 0.5,
    arrows: [
      { direction: "inward", color: "blue", label: "Entrada agua", xPct: 34, yPct: 58 },
      { direction: "down", color: "blue", label: "Peso negativo", xPct: 64, yPct: 62 },
    ],
    calloutLabels: ["Válvula aire", "Tanque lastre", "Quilla"],
    beatEs: "Al abrir el corte transversal, los tanques de lastre se llenan de agua para perder flotabilidad.",
  },
  {
    bannerRed: "ESCENA 3 · ¡PELIGRO ABISMAL!",
    bannerYellow: "LA PRESIÓN APLASTA EL CASCO",
    stepBadge: "FALLO CRÍTICO",
    cameraPreset: "closeup-detail",
    visualStage: "failure-alert",
    cutawayAmount: 0.86,
    statusBadge: "fail",
    gaugePctStart: 0.5,
    gaugePctEnd: 0.96,
    arrows: [
      { direction: "inward", color: "red", label: "Presión extrema", xPct: 30, yPct: 50 },
      { direction: "inward", color: "red", label: "Colapso", xPct: 68, yPct: 50 },
    ],
    calloutLabels: ["Fallo soldadura", "Casco débil", "Zona crítica"],
    beatEs: "Si bajamos demasiado rápido sin refuerzo, la presión externa deforma las paredes metálicas.",
  },
  {
    bannerRed: "ESCENA 4 · ¡REBOBINAMOS!",
    bannerYellow: "CORREGIMOS EL DISEÑO",
    stepBadge: "REBOBINADO",
    cameraPreset: "side-profile",
    visualStage: "rewind-fix",
    cutawayAmount: 0.7,
    statusBadge: "rewind",
    gaugePctStart: 0.96,
    gaugePctEnd: 0.4,
    arrows: [{ direction: "outward", color: "blue", label: "Refuerzo titanio", xPct: 48, yPct: 52 }],
    calloutLabels: ["Anillo titanio", "Doble pared", "Esfera presión"],
    beatEs: "Rebobinamos para corregir el error: añadimos anillos internos de titanio y doble casco cilíndrico.",
  },
  {
    bannerRed: "ESCENA 5 · PROPULSIÓN",
    bannerYellow: "REACTOR Y HÉLICE AL MÁXIMO",
    stepBadge: "PRIMER PLANO",
    cameraPreset: "low-dramatic",
    visualStage: "eruption-action",
    cutawayAmount: 0.55,
    statusBadge: "none",
    gaugePctStart: 0.4,
    gaugePctEnd: 0.78,
    arrows: [
      { direction: "right", color: "red", label: "Empuje axial", xPct: 38, yPct: 60 },
      { direction: "left", color: "blue", label: "Flujo hélice", xPct: 66, yPct: 58 },
    ],
    calloutLabels: ["Reactor central", "Eje motor", "Hélice silenciosa"],
    beatEs: "El reactor impulsa la hélice trasera sin generar ruido, permitiendo avanzar en la oscuridad.",
  },
  {
    bannerRed: "ESCENA 6 · FONDO MARINO",
    bannerYellow: "MISIÓN COMPLETADA CON ÉXITO",
    stepBadge: "VISTA AÉREA",
    cameraPreset: "aerial-top",
    visualStage: "success-result",
    cutawayAmount: 0.25,
    statusBadge: "success",
    gaugePctStart: 0.78,
    gaugePctEnd: 0.85,
    arrows: [{ direction: "up", color: "blue", label: "Estabilidad 100%", xPct: 50, yPct: 48 }],
    calloutLabels: ["Sonar activo", "Casco intacto", "Aire comprimido"],
    beatEs: "El submarino resiste la presión abisal intacto y completa la exploración sin una sola grieta.",
  },
];

const EDU_GENERIC_TEMPLATES: Record<Exclude<EducationalModelType, "volcano" | "submarine">, EduStageTemplate[]> = {
  engine: [
    {
      bannerRed: "ESCENA 1 · BLOQUE MOTOR",
      bannerYellow: "ASÍ SE VE POR FUERA",
      stepBadge: "PLANO GENERAL",
      cameraPreset: "exterior-wide",
      visualStage: "exterior",
      cutawayAmount: 0,
      statusBadge: "none",
      gaugePctStart: 0.1,
      gaugePctEnd: 0.25,
      arrows: [{ direction: "inward", color: "blue", label: "Aire + Mezcla", xPct: 36, yPct: 48 }],
      calloutLabels: ["Culata", "Bloque", "Cárter"],
      beatEs: "Por fuera parece un bloque sólido de metal, pero dentro ocurren miles de explosiones por minuto.",
    },
    {
      bannerRed: "ESCENA 2 · ADMISIÓN",
      bannerYellow: "EL PISTÓN BAJA Y ASPIRA",
      stepBadge: "CORTE TRANSVERSAL",
      cameraPreset: "cutaway-front",
      visualStage: "cutaway-rise",
      cutawayAmount: 0.82,
      statusBadge: "none",
      gaugePctStart: 0.25,
      gaugePctEnd: 0.48,
      arrows: [{ direction: "down", color: "blue", label: "Mezcla fría", xPct: 50, yPct: 45 }],
      calloutLabels: ["Válvula", "Pistón", "Biela"],
      beatEs: "Al cortar el cilindro vemos el pistón descender succionando aire y combustible atomizado.",
    },
    {
      bannerRed: "ESCENA 3 · COMPRESIÓN",
      bannerYellow: "PRESIÓN ANTES DE LA CHISPA",
      stepBadge: "PRIMER PLANO",
      cameraPreset: "closeup-detail",
      visualStage: "pressure-cracks",
      cutawayAmount: 0.85,
      statusBadge: "none",
      gaugePctStart: 0.48,
      gaugePctEnd: 0.82,
      arrows: [{ direction: "up", color: "red", label: "Compresión 10:1", xPct: 45, yPct: 54 }],
      calloutLabels: ["Bujía", "Cámara", "Aros sello"],
      beatEs: "El pistón sube con fuerza comprimiendo la mezcla en un espacio mínimo.",
    },
    {
      bannerRed: "ESCENA 4 · FALLO DE TIMING",
      bannerYellow: "DETONACIÓN FUERA DE PUNTO",
      stepBadge: "FALLO MECÁNICO",
      cameraPreset: "side-profile",
      visualStage: "failure-alert",
      cutawayAmount: 0.78,
      statusBadge: "fail",
      gaugePctStart: 0.82,
      gaugePctEnd: 0.96,
      arrows: [{ direction: "outward", color: "red", label: "Picado biela", xPct: 52, yPct: 44 }],
      calloutLabels: ["Chispa tardía", "Golpe", "Pérdida"],
      beatEs: "Si la bujía dispara antes de tiempo, el golpe frena el pistón y daña la biela.",
    },
    {
      bannerRed: "ESCENA 5 · ¡REBOBINAMOS!",
      bannerYellow: "SINCRONIZACIÓN PERFECTA",
      stepBadge: "REBOBINADO",
      cameraPreset: "orbit-sweep",
      visualStage: "rewind-fix",
      cutawayAmount: 0.75,
      statusBadge: "rewind",
      gaugePctStart: 0.96,
      gaugePctEnd: 0.6,
      arrows: [{ direction: "down", color: "red", label: "Empuje limpio", xPct: 48, yPct: 52 }],
      calloutLabels: ["Punto muerto", "Chispa exacta", "Cigüeñal"],
      beatEs: "Rebobinamos y ajustamos el encendido exacto para transformar calor en rotación pura.",
    },
    {
      bannerRed: "ESCENA 6 · POTENCIA TOTAL",
      bannerYellow: "MOVIMIENTO CONTINUO",
      stepBadge: "VISTA AÉREA",
      cameraPreset: "aerial-top",
      visualStage: "success-result",
      cutawayAmount: 0.45,
      statusBadge: "success",
      gaugePctStart: 0.7,
      gaugePctEnd: 0.95,
      arrows: [{ direction: "right", color: "blue", label: "Escape limpio", xPct: 62, yPct: 48 }],
      calloutLabels: ["Par motor", "Cigüeñal", "Eficiencia"],
      beatEs: "Así cuatro tiempos sincronizados convierten cada gota de combustible en potencia estable.",
    },
  ],
  cell: [
    {
      bannerRed: "ESCENA 1 · MEMBRANA",
      bannerYellow: "LA FRONTERA CELULAR",
      stepBadge: "PLANO GENERAL",
      cameraPreset: "exterior-wide",
      visualStage: "exterior",
      cutawayAmount: 0,
      statusBadge: "none",
      gaugePctStart: 0.15,
      gaugePctEnd: 0.3,
      arrows: [{ direction: "inward", color: "blue", label: "Nutrientes", xPct: 35, yPct: 52 }],
      calloutLabels: ["Bicapa lipídica", "Receptores", "Citoplasma"],
      beatEs: "Cada célula está protegida por una membrana inteligente que decide qué entra y qué sale.",
    },
    {
      bannerRed: "ESCENA 2 · CORTE INTERNO",
      bannerYellow: "EL NÚCLEO Y SU ADN",
      stepBadge: "CORTE TRANSVERSAL",
      cameraPreset: "cutaway-front",
      visualStage: "cutaway-rise",
      cutawayAmount: 0.82,
      statusBadge: "none",
      gaugePctStart: 0.3,
      gaugePctEnd: 0.55,
      arrows: [{ direction: "outward", color: "red", label: "Instrucciones ARN", xPct: 50, yPct: 48 }],
      calloutLabels: ["Núcleo", "ADN", "Ribosomas"],
      beatEs: "Al abrirla por la mitad aparece el núcleo, donde se guardan las instrucciones genéticas.",
    },
    {
      bannerRed: "ESCENA 3 · MITOCONDRIA",
      bannerYellow: "FÁBRICA DE ENERGÍA ATP",
      stepBadge: "PRIMER PLANO",
      cameraPreset: "closeup-detail",
      visualStage: "eruption-action",
      cutawayAmount: 0.85,
      statusBadge: "none",
      gaugePctStart: 0.55,
      gaugePctEnd: 0.85,
      arrows: [{ direction: "up", color: "red", label: "Producción ATP", xPct: 60, yPct: 52 }],
      calloutLabels: ["Crestas", "ATP", "Oxígeno"],
      beatEs: "En primer plano, las mitocondrias convierten glucosa y oxígeno en moléculas de energía ATP.",
    },
    {
      bannerRed: "ESCENA 4 · DÉFICIT ENERGÉTICO",
      bannerYellow: "SIN OXÍGENO SE DETIENE",
      stepBadge: "ALERTA CELULAR",
      cameraPreset: "side-profile",
      visualStage: "failure-alert",
      cutawayAmount: 0.72,
      statusBadge: "fail",
      gaugePctStart: 0.85,
      gaugePctEnd: 0.2,
      arrows: [{ direction: "down", color: "blue", label: "Caída ATP", xPct: 45, yPct: 55 }],
      calloutLabels: ["Estrés", "Baja carga", "Bloqueo"],
      beatEs: "Si falta oxígeno o glucosa, la producción energética cae bruscamente en segundos.",
    },
    {
      bannerRed: "ESCENA 5 · ¡REBOBINAMOS!",
      bannerYellow: "RESTAURAMOS EL FLUJO",
      stepBadge: "REBOBINADO",
      cameraPreset: "orbit-sweep",
      visualStage: "rewind-fix",
      cutawayAmount: 0.76,
      statusBadge: "rewind",
      gaugePctStart: 0.2,
      gaugePctEnd: 0.75,
      arrows: [{ direction: "inward", color: "blue", label: "Oxígeno activo", xPct: 38, yPct: 50 }],
      calloutLabels: ["Transporte", "Enzimas", "Ciclo Krebs"],
      beatEs: "Rebobinamos y reactivamos el transporte celular para devolver la energía a cada orgánulo.",
    },
    {
      bannerRed: "ESCENA 6 · EQUILIBRIO",
      bannerYellow: "SISTEMA VIVO AL 100%",
      stepBadge: "VISTA AÉREA",
      cameraPreset: "aerial-top",
      visualStage: "success-result",
      cutawayAmount: 0.45,
      statusBadge: "success",
      gaugePctStart: 0.75,
      gaugePctEnd: 0.96,
      arrows: [{ direction: "outward", color: "red", label: "Proteínas listas", xPct: 52, yPct: 46 }],
      calloutLabels: ["Membrana", "Núcleo", "Mitocondria"],
      beatEs: "Desde arriba vemos una ciudad microscópica coordinada funcionando en perfecta armonía.",
    },
  ],
  "earth-core": [
    {
      bannerRed: "ESCENA 1 · EL PLANETA",
      bannerYellow: "LA CORTEZA TERRESTRE",
      stepBadge: "PLANO GENERAL",
      cameraPreset: "exterior-wide",
      visualStage: "exterior",
      cutawayAmount: 0,
      statusBadge: "none",
      gaugePctStart: 0.08,
      gaugePctEnd: 0.2,
      arrows: [{ direction: "down", color: "blue", label: "Descenso sísmico", xPct: 50, yPct: 60 }],
      calloutLabels: ["Océanos", "Continentes", "Corteza"],
      beatEs: "La superficie donde vivimos es apenas una cáscara finísima comparada con el interior terrestre.",
    },
    {
      bannerRed: "ESCENA 2 · CORTE PROFUNDO",
      bannerYellow: "LAS 4 CAPAS DE LA TIERRA",
      stepBadge: "CORTE TRANSVERSAL",
      cameraPreset: "cutaway-front",
      visualStage: "cutaway-rise",
      cutawayAmount: 0.82,
      statusBadge: "none",
      gaugePctStart: 0.2,
      gaugePctEnd: 0.52,
      arrows: [{ direction: "up", color: "red", label: "Convección manto", xPct: 42, yPct: 54 }],
      calloutLabels: ["Corteza", "Manto", "Núcleo"],
      beatEs: "Al cortar el planeta aparecen el manto viscoso y un núcleo metálico ardiente en el centro.",
    },
    {
      bannerRed: "ESCENA 3 · CALOR EXTREMO",
      bannerYellow: "MÁS CALIENTE QUE EL SOL",
      stepBadge: "PRIMER PLANO",
      cameraPreset: "closeup-detail",
      visualStage: "pressure-cracks",
      cutawayAmount: 0.88,
      statusBadge: "none",
      gaugePctStart: 0.52,
      gaugePctEnd: 0.9,
      arrows: [{ direction: "outward", color: "red", label: "5.500 °C", xPct: 50, yPct: 52 }],
      calloutLabels: ["Núcleo externo", "Hierro sólido", "Presión"],
      beatEs: "A más de cinco mil kilómetros de profundidad, la presión solidifica el hierro pese al calor extremo.",
    },
    {
      bannerRed: "ESCENA 4 · FALLA MAGNÉTICA",
      bannerYellow: "SIN NÚCLEO NO HAY ESCUDO",
      stepBadge: "ALERTA SOLAR",
      cameraPreset: "side-profile",
      visualStage: "failure-alert",
      cutawayAmount: 0.65,
      statusBadge: "fail",
      gaugePctStart: 0.9,
      gaugePctEnd: 0.35,
      arrows: [{ direction: "inward", color: "red", label: "Viento solar", xPct: 30, yPct: 45 }],
      calloutLabels: ["Sin dínamo", "Atmósfera", "Radiación"],
      beatEs: "Si ese núcleo dejara de girar, perderíamos el escudo magnético frente a las tormentas solares.",
    },
    {
      bannerRed: "ESCENA 5 · ¡REBOBINAMOS!",
      bannerYellow: "EFECTO DÍNAMO ACTIVO",
      stepBadge: "REBOBINADO",
      cameraPreset: "orbit-sweep",
      visualStage: "rewind-fix",
      cutawayAmount: 0.72,
      statusBadge: "rewind",
      gaugePctStart: 0.35,
      gaugePctEnd: 0.88,
      arrows: [{ direction: "outward", color: "blue", label: "Campo magnético", xPct: 62, yPct: 46 }],
      calloutLabels: ["Corrientes", "Rotación", "Magnetosfera"],
      beatEs: "Rebobinamos: el giro del hierro líquido crea corrientes eléctricas que generan nuestro campo protector.",
    },
    {
      bannerRed: "ESCENA 6 · ESCUDO GLOBAL",
      bannerYellow: "PROTEGIENDO LA VIDA",
      stepBadge: "VISTA AÉREA",
      cameraPreset: "aerial-top",
      visualStage: "success-result",
      cutawayAmount: 0.38,
      statusBadge: "success",
      gaugePctStart: 0.88,
      gaugePctEnd: 0.94,
      arrows: [{ direction: "outward", color: "blue", label: "Escudo activo", xPct: 50, yPct: 42 }],
      calloutLabels: ["Magnetosfera", "Manto activo", "Planeta vivo"],
      beatEs: "Desde el espacio vemos cómo el corazón ardiente del planeta protege cada gota de agua en la superficie.",
    },
  ],
};

function getEducationalTemplates(modelType: EducationalModelType): EduStageTemplate[] {
  if (modelType === "volcano") return EDU_VOLCANO_STAGES;
  if (modelType === "submarine") return EDU_SUBMARINE_STAGES;
  return EDU_GENERIC_TEMPLATES[modelType];
}

export function buildEducationalScenesPlan(
  modelType: EducationalModelType,
  rawScript: string,
  gaugeConfig: Educational3DProps["gauge"],
  targetDurationSec?: number
): { scenes: EducationalScene[]; fullScript: string } {
  const templates = getEducationalTemplates(modelType);
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = templates.map((t) => t.beatEs);
  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const range = Math.max(1, gaugeConfig.maxValue - gaugeConfig.minValue);
  const valAt = (pct: number) => Math.round(gaugeConfig.minValue + range * pct);

  const cameraCycle: EducationalScene["cameraPreset"][] = [
    "exterior-wide",
    "cutaway-front",
    "closeup-detail",
    "side-profile",
    "low-dramatic",
    "aerial-top",
    "orbit-sweep",
  ];

  const scenes: EducationalScene[] = segments.map((caption, idx) => {
    const tpl = templates[idx % templates.length];
    const loopRound = Math.floor(idx / templates.length);
    const cameraPreset =
      loopRound === 0 ? tpl.cameraPreset : cameraCycle[(idx + loopRound * 2) % cameraCycle.length];

    return {
      id: `edu-scene-${idx + 1}`,
      durationSec: durations[idx],
      bannerTopRed: loopRound === 0 ? tpl.bannerRed : `FASE ${idx + 1} · ANÁLISIS 3D`,
      bannerTopYellow: tpl.bannerYellow,
      stepBadge: `ESCENA ${idx + 1}/${sceneCount} · ${tpl.stepBadge}`,
      cameraPreset,
      visualStage: tpl.visualStage,
      cutawayAmount: tpl.cutawayAmount,
      statusBadge: tpl.statusBadge,
      gaugeStartValue: valAt(tpl.gaugePctStart),
      gaugeEndValue: valAt(tpl.gaugePctEnd),
      arrows: tpl.arrows,
      callouts: [
        { label: tpl.calloutLabels[0], yOffset: 1.4, color: "#facc15" },
        { label: tpl.calloutLabels[1], yOffset: 0.2, color: "#38bdf8" },
        { label: tpl.calloutLabels[2], yOffset: -1.0, color: "#ef4444" },
      ],
      captionLine: caption,
    };
  });

  return { scenes, fullScript };
}

// ============================================================================
// 2. ROBLOX STORY DIRECTOR
// ============================================================================

function detectRobloxEnv(
  sentence: string,
  idx: number,
  subgenre: RobloxSubgenre
): RobloxEnvironmentType {
  const lower = sentence.toLowerCase();
  if (/crystal temple|temple|portal|guild|crystal|cristal/.test(lower)) {
    return subgenre === "fantasy_powers" ? "crystal_temple" : "dark_cave";
  }
  if (/mine|miner|quarry|cave|cavern|gem|crystal mine/.test(lower)) return "dark_cave";
  if (/hill|hillside|rule|clock tower|village|town square|rooftop/.test(lower)) {
    return subgenre === "creepy_rules" ? "hill_town" : "night-town";
  }
  if (/basement|cellar|attic|stairs|underground|sótano|sotano/.test(lower)) return "basement";
  if (/night-town|town|village|neighborhood|lantern|pueblo/.test(lower)) {
    return subgenre === "creepy_rules" ? "hill_town" : "night-town";
  }
  if (/forest|woods|moon|fog|dark|tree|camp|bosque/.test(lower)) return "night-forest";
  if (/school|class|locker|teacher|classroom|colegio/.test(lower)) return "school";
  if (/bank|vault|rob|steal|guard|money|cash|banco/.test(lower)) return "bank";
  if (/cafe|coffee|shop|bakery|café/.test(lower)) return "cafe";
  if (/house|home|room|bed|bedroom|kitchen|casa/.test(lower)) return "house";
  if (/city|street|car|police|downtown|ciudad|calle/.test(lower)) return "city";

  const cycle: RobloxEnvironmentType[] = [
    "school",
    "night-town",
    "night-forest",
    "basement",
    "city",
    "house",
    "bank",
    "cafe",
  ];
  return cycle[idx % cycle.length];
}

function detectRobloxAction(sentence: string, idx: number): RobloxAction {
  const lower = sentence.toLowerCase();
  if (/\b(float|levitat|awaken|power|rise|ascend)\w*/.test(lower)) return "floating_power";
  if (/\b(kneel|prayed|crouch)\w*/.test(lower)) return "kneeling";
  if (/\b(wave|waved|waving|greet)\w*/.test(lower)) return "waving";
  if (/\b(trembl|shiver)\w*/.test(lower)) return "trembling";
  if (/\b(run|running|sprint|chase|escape|fast|hurry|flee)\w*/.test(lower)) return "running";
  if (/\b(scare|scared|terrified|fear|monster|ghost|creep|creepy|giant)\w*/.test(lower)) {
    return "scared";
  }
  if (/\b(jump|leap|cheer|celebrate|win|won|made it|safe)\b/.test(lower)) return "jump";
  if (/\b(shock|surpris|suddenly|gasp|discovered|found|secret|scream)\w*/.test(lower)) {
    return "surprised";
  }
  if (/\b(look|turn|behind|heard|footsteps|whisper|shadow)\w*/.test(lower)) return "turnHead";
  if (/\b(walk|enter|went|arrive|step|sneak)\w*/.test(lower)) return "walk";
  return idx % 2 === 0 ? "talk" : "walk";
}

function detectRobloxExpression(
  sentence: string,
  action: RobloxAction,
  idx = 0,
  totalScenes = 18,
  hasMonster = false
): RobloxExpression {
  const lower = sentence.toLowerCase();
  const isCalmIntro =
    idx === 0 &&
    !/\b(scare|scared|fear|dark|rule|warn|collapse|trap|monster|alone|quietest)\b/.test(lower);
  const isEvilTwist =
    idx >= totalScenes - 1 &&
    (/\b(smile|grin)\w*/.test(lower) || /opened its eyes/.test(lower));

  if (isEvilTwist) return "smile";
  if (/glowing eyes|eyes? (glow|lit)|awaken|energy eyes/.test(lower)) return "glowing_eyes";
  if (/\b(cry|crying|sob|tears|wept)\b/.test(lower)) return "crying";
  if (
    /\b(terrified|horrified|panic|scream|yell|shout|flee|hide|hiding|escape|monster|giant|finger|shadow|whisper|behind|trap|footprint|tapped)\w*/.test(
      lower
    ) ||
    hasMonster ||
    action === "running" ||
    action === "scared"
  ) {
    return "terrified";
  }
  if (
    /\b(worried|uneasy|nervous|doubt|scare|afraid|fear|creepy|ghost|dark|trembl|knock|tap|rule|missing|torn|lock|empty|bolt|gate|pulling)\w*/.test(
      lower
    )
  ) {
    return "worried";
  }
  if (/\b(shock|surpris|secret|suddenly|whoa)\w*/.test(lower) || action === "surprised") {
    return "shocked";
  }
  if (/\b(angry|mad|fight|police|thief|steal|catch)\b/.test(lower)) return "angry";
  if (/\b(sad|lost|alone|sorry|fail)\b/.test(lower)) return "sad";
  if (isCalmIntro) return "smile";
  if (action === "floating_power") return "glowing_eyes";
  if (action === "jump" && !hasMonster) return "happy";
  return "worried";
}

function detectRobloxHeldItem(
  sentence: string,
  idx: number,
  subgenre: RobloxSubgenre,
  shot: RobloxCameraShot,
  isDark: boolean
): NonNullable<RobloxAvatarConfig["heldItem"]> {
  const lower = sentence.toLowerCase();
  if (subgenre === "fantasy_powers") {
    if (idx < 5 || /mine|quarry|stone|rock|dig|pick/.test(lower)) return "pickaxe";
    if (/key|seal|lock|gate/.test(lower)) return "golden_key";
    if (/glove|hand/.test(lower)) return "white_glove";
    return "glowing_crystal";
  }

  if (/page|rule|note|paper|address|door|book|torn/.test(lower)) return "torn_page";
  if (/key|lock|basement|closet/.test(lower)) return "golden_key";
  if (/glove|finger|hand|wave/.test(lower)) return "white_glove";
  if (/crystal|gem|shard/.test(lower)) return "glowing_crystal";
  if (/flashlight|torch|dark|night|shadow|bed|floor|hall/.test(lower) || isDark) {
    return shot === "prop_focus" && idx === 2 ? "torn_page" : "flashlight";
  }
  if (shot === "prop_focus") {
    const cycle: Array<NonNullable<RobloxAvatarConfig["heldItem"]>> = [
      "torn_page",
      "flashlight",
      "golden_key",
    ];
    return cycle[idx % cycle.length];
  }
  return idx % 3 === 1 ? "flashlight" : "none";
}

export function buildRobloxScenesPlan(
  englishScript: string,
  rawPrompt: string,
  targetDurationSec?: number,
  subgenre: RobloxSubgenre = "creepy_rules"
): { scenes: RobloxScene[]; showCounters: boolean; fullEnglishNarration: string } {
  const combined = `${rawPrompt} ${englishScript}`.toLowerCase();
  const hasCounterPlot =
    /\$|\bmoney\b|\bdinero\b|\bcash\b|\bcoins\b|\bmonedas\b|\blevel\b|\bnivel\b|\btimer\b|\bcountdown\b|\bscore\b|\bpuntos\b|\bseconds left\b/.test(
      combined
    );

  const sceneCount = 18;
  const targetSeconds = Math.max(36, Math.min(58, Math.round(targetDurationSec ?? 54)));
  const englishBeats =
    subgenre === "fantasy_powers"
      ? [
          "The quietest miner was sent into the quarry alone.",
          "A crystal woke beneath the collapsed stone.",
          "The guild leader ordered everyone away from the glow.",
          "An ember appeared in the miner's palm.",
          "Ice traced a path across the cave floor.",
          "A blue bolt split the sealed entrance.",
          "The mountain answered with a second heartbeat.",
          "Four crystals spun above the temple gate.",
          "The portal opened, but showed no stars.",
          "A voice from inside knew the miner's name.",
          "The new power lifted the hero from the floor.",
          "The miners who laughed now asked for help.",
          "The portal began pulling every crystal inward.",
          "A second silhouette appeared on the far side.",
          "The hero reached out as the lights went dark.",
          "The silhouette raised its hand first.",
          "The portal closed around the hero's shadow.",
          "Then the shadow opened its eyes.",
        ]
      : [
          "The town posted a new rule on every door.",
          "Never answer when the clock strikes nine.",
          "The baker heard three knocks from inside the wall.",
          "A pale finger appeared above the rooftops.",
          "The mayor insisted the hill was empty.",
          "Two white lights blinked through the fog.",
          "Every street led back to the old clock.",
          "A footprint faced the hero's bedroom window.",
          "The rulebook had one page torn out.",
          "The missing page listed the hero's address.",
          "A long shadow crossed the town square.",
          "The giant moved only when the bell rang.",
          "The neighbors all shut their windows at once.",
          "Something tapped from beneath the floorboards.",
          "At sunrise, the hill stood completely empty.",
          "A fresh rule appeared beside the front door.",
          "It said never look behind you after dark.",
          "Then someone whispered the hero's name.",
        ];

  const { segments, fullScript } = buildNarrativeSegments(
    englishScript,
    sceneCount,
    undefined,
    "en",
    englishBeats
  );
  const durations = distributeSceneDurations(segments, targetSeconds);

  // Strictly rotate all 6 mandatory 3D camera angles; hero_medium_front is capped at 3/18 (16.7% <= 40%)
  const shots: RobloxCameraShot[] = [
    "wide_establishing",
    "hero_medium_front",
    "prop_focus",
    "character_back_looking_up",
    "wide_establishing",
    "monster_closeup",
    "prop_focus",
    "over_monster_shoulder",
    "hero_medium_front",
    "character_back_looking_up",
    "prop_focus",
    "over_monster_shoulder",
    "monster_closeup",
    "wide_establishing",
    "character_back_looking_up",
    "monster_closeup",
    "hero_medium_front",
    "over_monster_shoulder",
  ];

  // Fixed protagonist wardrobe for 100% visual consistency across all scenes
  const heroProfile =
    subgenre === "creepy_rules"
      ? {
          skinColor: "#fef3c7",
          shirtColor: "#dc2626",
          pantsColor: "#1e293b",
          hairColor: "#ef4444",
          hairStyle: "spiky" as const,
          outfitPattern: "striped_sweater" as const,
          accessory: "white_gloves" as const,
          whiteGloves: true,
        }
      : {
          skinColor: "#fcd34d",
          shirtColor: "#2563eb",
          pantsColor: "#1e293b",
          hairColor: "#451a03",
          hairStyle: "spiky" as const,
          outfitPattern: "jacket" as const,
          accessory: "miner_helmet" as const,
          whiteGloves: false,
        };

  const scenes: RobloxScene[] = segments.map((line, idx) => {
    const action = detectRobloxAction(line, idx);
    const shot: RobloxCameraShot = shots[idx % shots.length];
    const hasSecondChar =
      shot !== "monster_closeup" &&
      shot !== "character_back_looking_up" &&
      (idx === 0 ||
        idx % 2 === 1 ||
        /friend|stranger|police|guard|teacher|someone|they|maya|shadow|footsteps/.test(
          line.toLowerCase()
        ));

    const needsMonsterAngle =
      shot === "over_monster_shoulder" || shot === "monster_closeup";
    const entityPresence: RobloxScene["entityPresence"] =
      subgenre === "creepy_rules"
        ? idx >= 14
          ? "giant_reveal_eyes"
          : idx === 3 || idx === 9 || idx === 12
          ? "edge_giant_hands"
          : idx === 5 || idx === 7 || idx === 11 || needsMonsterAngle
          ? "hill_waver_entity"
          : "none"
        : idx === 15 || idx === 17
        ? "giant_reveal_eyes"
        : idx === 7 || idx === 8 || idx === 12 || idx === 16 || needsMonsterAngle
        ? "crystal_portal"
        : "none";

    const detectedEnvironment = detectRobloxEnv(line, idx, subgenre);
    const env =
      entityPresence === "crystal_portal"
        ? "crystal_temple"
        : subgenre === "creepy_rules" &&
          (entityPresence === "hill_waver_entity" ||
            entityPresence === "edge_giant_hands" ||
            entityPresence === "giant_reveal_eyes")
        ? "hill_town"
        : detectedEnvironment;
    const isDark =
      env === "night-forest" ||
      env === "night-town" ||
      env === "basement" ||
      env === "hill_town" ||
      env === "dark_cave" ||
      env === "crystal_temple";
    const elementColor =
      subgenre === "fantasy_powers"
        ? ["#f97316", "#38bdf8", "#a855f7", "#22d3ee"][idx % 4]
        : "#cbd5e1";

    const expr = detectRobloxExpression(
      line,
      action,
      idx,
      sceneCount,
      entityPresence !== "none"
    );
    const heldItem = detectRobloxHeldItem(line, idx, subgenre, shot, isDark);

    const alexPos: [number, number, number] =
      shot === "character_back_looking_up"
        ? [0, 0, 0.35]
        : hasSecondChar
        ? [-0.95, 0, 0.45]
        : [0, 0, 0.45];

    const alex: RobloxAvatarConfig = {
      id: "alex",
      name: "Alex",
      skinColor: heroProfile.skinColor,
      shirtColor: heroProfile.shirtColor,
      pantsColor: heroProfile.pantsColor,
      hairColor: heroProfile.hairColor,
      hairStyle: heroProfile.hairStyle,
      outfitPattern: heroProfile.outfitPattern,
      heldItem,
      heldProp:
        heldItem === "glowing_crystal"
          ? "crystal"
          : heldItem === "golden_key"
          ? "key"
          : heldItem === "flashlight" || heldItem === "pickaxe"
          ? heldItem
          : "none",
      accessory: heroProfile.accessory,
      whiteGloves: heroProfile.whiteGloves,
      ...(subgenre === "fantasy_powers" && idx >= 9 ? { auraColor: elementColor } : {}),
      expression: expr,
      position: alexPos,
      rotationY:
        shot === "character_back_looking_up"
          ? Math.PI
          : hasSecondChar
          ? 0.32
          : idx % 2 === 0
          ? 0.1
          : -0.1,
      action:
        shot === "character_back_looking_up"
          ? entityPresence !== "none"
            ? "trembling"
            : "turnHead"
          : subgenre === "creepy_rules" && idx <= 1 && action !== "running"
          ? "waving"
          : action,
      ...(hasCounterPlot ? { overheadCounter: `$${(idx + 1) * 250}` } : {}),
    };

    const secondIsThreat = /footsteps|shadow|stranger|dark|scare|scream|trap/.test(
      line.toLowerCase()
    );
    const maya: RobloxAvatarConfig = {
      id: secondIsThreat ? "stranger" : "maya",
      name:
        env === "bank"
          ? "Guard"
          : secondIsThreat
          ? "Shadow"
          : subgenre === "creepy_rules"
          ? "Grandpa"
          : "Maya",
      skinColor: secondIsThreat ? "#cbd5e1" : "#f5d0a9",
      shirtColor: secondIsThreat
        ? "#1e1b4b"
        : env === "bank"
        ? "#0f172a"
        : subgenre === "creepy_rules"
        ? "#facc15"
        : "#ec4899",
      pantsColor: "#0f172a",
      hairColor: subgenre === "creepy_rules" && !secondIsThreat ? "#e5e7eb" : "#18181b",
      hairStyle: secondIsThreat ? "messy" : env === "bank" ? "short" : "bob",
      outfitPattern: secondIsThreat ? "jacket" : "hoodie",
      heldItem: secondIsThreat ? "golden_key" : "none",
      heldProp: secondIsThreat ? "key" : "none",
      accessory:
        subgenre === "creepy_rules" && !secondIsThreat
          ? "glasses"
          : env === "bank" || secondIsThreat
          ? "cap"
          : "glasses",
      whiteGloves: subgenre === "creepy_rules" && !secondIsThreat,
      expression: secondIsThreat
        ? "glowing_eyes"
        : expr === "terrified"
        ? "terrified"
        : subgenre === "creepy_rules"
        ? "worried"
        : idx === 0
        ? "smile"
        : "worried",
      position: [1.15, 0, secondIsThreat ? -0.9 : 0.1],
      rotationY: -0.45,
      action: secondIsThreat
        ? "walk"
        : subgenre === "creepy_rules" && idx <= 2
        ? "waving"
        : action === "running"
        ? "surprised"
        : "talk",
      ...(hasCounterPlot ? { overheadCounter: `LVL ${idx + 2}` } : {}),
    };

    return {
      id: `roblox-scene-${idx + 1}`,
      durationSec: durations[idx],
      environment: env,
      cameraShot: shot,
      focusCharacterId: "alex",
      captionLine: line,
      sceneLabel: `${idx + 1}/18 · ${env.toUpperCase()}`,
      entityPresence,
      elementColor,
      avatars: hasSecondChar ? [alex, maya] : [alex],
    };
  });

  return {
    scenes,
    showCounters: hasCounterPlot,
    fullEnglishNarration: fullScript,
  };
}

// ============================================================================
// 3. SEMANTICALLY COHERENT DIRECTORS FOR THE REMAINING STYLES + FLAT-EXPLAINER
// ============================================================================

export function buildMinimalisticScenesPlan(
  rawScript: string,
  shortTitle: string,
  targetDurationSec?: number
): { scenes: MinimalScene[]; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = [
    "Cada decisión clave deja una huella medible en el resultado final.",
    "Cuando ordenas las prioridades, la presión diaria se reduce al mínimo.",
    "Los datos demuestran que la constancia supera cualquier impulso aislado.",
    "Entender la causa real evita repetir los mismos errores una y otra vez.",
    "Un sistema claro transforma la complejidad en pasos simples y accionables.",
    "Al final, el equilibrio entre claridad y acción marca toda la diferencia.",
  ];
  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const modes: MinimalSceneMode[] = [
    "typographic-impact",
    "bars",
    "counter-ring",
    "orbit",
    "split-compare",
    "timeline-step",
    "dots",
    "wave-line",
    "grid-pulse",
    "closing-statement",
  ];
  const scales: MinimalCameraScale[] = ["wide", "closeup", "zoom-out", "split", "aerial"];

  const scenes: MinimalScene[] = segments.map((line, idx) => {
    const sem = analyzeSentenceSemantics(line, idx);
    const headline = idx === 0 ? shortTitle : extractConciseTitle(line, sem.shortLabel);
    const numMatch = line.match(/\b(\d{1,4}%?)\b/);
    return {
      id: `min-scene-${idx + 1}`,
      durationSec: durations[idx],
      kicker: `${sem.shortLabel.toUpperCase()} · 0${idx + 1}`.slice(-18),
      headline,
      subline: smartTruncateAtWord(line, 110),
      visualMode: modes[idx % modes.length],
      cameraScale: scales[idx % scales.length],
      accentValue: numMatch ? numMatch[1] : `0${idx + 1}`,
      semanticIcon: sem.icon,
      items: [sem.shortLabel, extractConciseTitle(line, "Clave"), "Enfoque"],
    };
  });

  return { scenes, fullScript };
}

export function buildGraphScenesPlan(
  rawScript: string,
  shortTitle: string,
  targetVal: number,
  metricSuffix: string,
  points: GraphPoint[],
  targetDurationSec?: number
): { scenes: GraphScene[]; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = [
    "Los datos iniciales muestran el punto de partida exacto de la tendencia.",
    "En la segunda etapa comienza una variación constante periodo tras periodo.",
    "Al comparar las barras se distingue con claridad dónde ocurre el salto.",
    "En primer plano observamos el punto crítico que acelera la curva.",
    "La proporción acumulada refleja el peso real de este fenómeno.",
    "El balance final confirma la magnitud del cambio en cifras concretas.",
  ];
  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const visuals: GraphSceneVisual[] = [
    "kpi-hero",
    "line-growth",
    "bars-compare",
    "spike-zoom",
    "donut-share",
    "milestone-grid",
    "delta-split",
  ];
  const scales: GraphScene["cameraScale"][] = ["wide", "pan-right", "closeup", "aerial"];

  const scenes: GraphScene[] = segments.map((line, idx) => {
    const sem = analyzeSentenceSemantics(line, idx);
    const fracStart = idx / sceneCount;
    const fracEnd = (idx + 1) / sceneCount;
    return {
      id: `graph-scene-${idx + 1}`,
      durationSec: durations[idx],
      visualType: visuals[idx % visuals.length],
      cameraScale: scales[idx % scales.length],
      headline: idx === 0 ? shortTitle : smartTruncateAtWord(line, 68),
      metricLabel: `${sem.shortLabel.toUpperCase()} · FASE 0${idx + 1}`,
      startValue: Math.round(targetVal * fracStart),
      endValue: Math.round(targetVal * fracEnd),
      metricPrefix: "+",
      metricSuffix,
      points,
      highlightIndex: idx % points.length,
      deltaLabel: `+${Math.max(12, Math.round(fracEnd * 100))}%`,
      accentColor: sem.accentColor,
      semanticIcon: sem.icon,
    };
  });

  return { scenes, fullScript };
}

export function buildBreakdownScenesPlan(
  rawScript: string,
  shortTitle: string,
  _fallbackLayers: BreakdownLayer[],
  targetDurationSec?: number
): { scenes: BreakdownScene[]; layers: BreakdownLayer[]; isConceptual: boolean; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const isHardware = isHardwareBreakdownTopic(rawScript);
  const isConceptual = !isHardware;

  const beats = isHardware
    ? [
        "La capa externa protege el conjunto y ofrece la interfaz principal.",
        "En el interior, el núcleo de procesamiento coordina cada operación.",
        "La base energética sostiene la autonomía y disipa el calor.",
        "Todas las piezas se comunican mediante buses de alta velocidad.",
        "Desde arriba comprobamos la precisión milimétrica del ensamblaje.",
        "El resultado final combina potencia, ligereza y durabilidad.",
      ]
    : [
        "El primer pilar explica el origen directo del problema actual.",
        "El segundo factor muestra cómo impactan las normas en la vida diaria.",
        "El tercer bloque analiza las consecuencias económicas a corto plazo.",
        "La conexión entre estos elementos revela por qué cambia el equilibrio.",
        "Desde una vista global vemos qué medidas corrigen la tendencia.",
        "Al unir todas las piezas entendemos el escenario completo con claridad.",
      ];

  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  // Build semantic, non-truncated layers literally from the first 3-4 segments of the user's topic!
  const semanticLayers: BreakdownLayer[] = segments.slice(0, 3).map((seg, i) => {
    const sem = analyzeSentenceSemantics(seg, i);
    return {
      number: `0${i + 1}`,
      name: extractConciseTitle(seg, sem.shortLabel),
      detail: smartTruncateAtWord(seg, 92),
      color: sem.accentColor,
      icon: sem.icon,
    };
  });

  const modes: BreakdownSceneMode[] = [
    "assembled",
    "exploded-overview",
    "focus-layer",
    "focus-layer",
    "focus-layer",
    "internal-flow",
    "blueprint-aerial",
    "reassembled",
  ];
  const angles: BreakdownScene["cameraAngle"][] = [
    "iso-wide",
    "side-cutaway",
    "closeup-layer",
    "top-aerial",
  ];

  const scenes: BreakdownScene[] = segments.map((line, idx) => {
    const sem = analyzeSentenceSemantics(line, idx);
    const mode = modes[idx % modes.length];
    const focusIdx = mode === "focus-layer" ? idx % semanticLayers.length : undefined;

    // Ensure every scene card set reflects the live scene's semantic icon & non-cut text
    const sceneLayers = semanticLayers.map((l, lIdx) =>
      lIdx === (focusIdx ?? idx % semanticLayers.length)
        ? {
            ...l,
            name: extractConciseTitle(line, sem.shortLabel),
            detail: smartTruncateAtWord(line, 92),
            color: sem.accentColor,
            icon: sem.icon,
          }
        : l
    );

    return {
      id: `bd-scene-${idx + 1}`,
      durationSec: durations[idx],
      mode,
      cameraAngle: angles[idx % angles.length],
      title:
        focusIdx !== undefined
          ? sceneLayers[focusIdx].name
          : idx === 0
          ? shortTitle
          : extractConciseTitle(line, sem.shortLabel),
      kicker: `${isConceptual ? "BLOQUE TEMÁTICO" : "DESPIECE TÉCNICO"} · ${idx + 1}/${sceneCount}`,
      focusLayerIndex: focusIdx,
      layers: sceneLayers,
      flowNote: smartTruncateAtWord(line, 110),
      isConceptual,
    };
  });

  return { scenes, layers: semanticLayers, isConceptual, fullScript };
}

export function buildMapScenesPlan(
  rawScript: string,
  fromName: string,
  fromCoords: [number, number],
  toName: string,
  toCoords: [number, number],
  distanceLabel: string,
  etaLabel: string,
  targetDurationSec?: number
): { scenes: MapScene[]; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = [
    `Trazamos el panorama completo desde ${fromName} hasta ${toName}.`,
    `Acercamos la cámara sobre ${fromName}, el punto de salida del trayecto.`,
    "El recorrido despega siguiendo la trayectoria geodésica más eficiente.",
    "En pleno vuelo de crucero sobrevolamos fronteras a vista aérea.",
    `Comienza el descenso inclinado en 3D aproximándonos a ${toName}.`,
    `Llegamos en primer plano al destino final en ${toName} tras ${distanceLabel}.`,
  ];
  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const midLng = (fromCoords[0] + toCoords[0]) / 2;
  const midLat = (fromCoords[1] + toCoords[1]) / 2;
  const span = Math.max(Math.abs(fromCoords[0] - toCoords[0]), Math.abs(fromCoords[1] - toCoords[1]));
  const baseZoom = span > 90 ? 1.7 : span > 45 ? 2.5 : span > 20 ? 3.4 : span > 8 ? 4.4 : 5.2;

  const modes: MapSceneMode[] = [
    "global-overview",
    "origin-closeup",
    "departure-climb",
    "midroute-aerial",
    "waypoint-flyover",
    "descent-approach",
    "destination-closeup",
    "route-summary",
  ];

  const scenes: MapScene[] = segments.map((line, idx) => {
    const mode = modes[idx % modes.length];
    const t0 = idx / sceneCount;
    const t1 = (idx + 1) / sceneCount;
    const lerpCoord = (t: number): [number, number] => [
      fromCoords[0] + (toCoords[0] - fromCoords[0]) * t,
      fromCoords[1] + (toCoords[1] - fromCoords[1]) * t,
    ];

    let centerCoords: [number, number] = [midLng, midLat];
    let zoom = baseZoom;
    let pitch = 45;
    const bearing = -15 + idx * 9;

    if (mode === "origin-closeup") {
      centerCoords = fromCoords;
      zoom = baseZoom + 1.6;
      pitch = 62;
    } else if (mode === "destination-closeup") {
      centerCoords = toCoords;
      zoom = baseZoom + 1.6;
      pitch = 60;
    } else if (mode === "midroute-aerial" || mode === "waypoint-flyover") {
      centerCoords = lerpCoord((t0 + t1) / 2);
      zoom = baseZoom + 0.6;
      pitch = 30;
    } else if (mode === "route-summary") {
      centerCoords = [midLng, midLat];
      zoom = baseZoom - 0.2;
      pitch = 52;
    } else {
      centerCoords = lerpCoord((t0 + t1) / 2);
      zoom = baseZoom + 0.8;
      pitch = 56;
    }

    return {
      id: `map-scene-${idx + 1}`,
      durationSec: durations[idx],
      mode,
      badge: `TRAMO ${idx + 1}/${sceneCount}`,
      headline: smartTruncateAtWord(line, 90),
      centerCoords,
      zoom,
      pitch,
      bearing,
      routeProgressStart: t0,
      routeProgressEnd: t1,
      statLabel: mode === "destination-closeup" ? "LLEGADA" : "DISTANCIA",
      statValue: mode === "route-summary" ? `${distanceLabel} · ${etaLabel}` : distanceLabel,
    };
  });

  return { scenes, fullScript };
}

export function buildStickScenesPlan(
  rawScript: string,
  targetDurationSec?: number
): { scenes: StickScene[]; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = [
    "Todo comienza observando el problema frente a frente.",
    "Pronto aparecen los obstáculos que ponen a prueba el plan.",
    "Pero al entender la regla clave se despeja el camino.",
    "Cada paso medido genera impulso y resultados visibles.",
    "Al acelerar la ejecución todo encaja con naturalidad.",
    "Al final celebramos la solución aplicada con éxito.",
  ];
  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const themes: StickSceneTheme[] = ["studio", "office", "night", "blueprint", "sunrise", "city"];
  const framings: StickCameraFraming[] = ["wide", "closeup", "medium", "low-angle", "split"];
  const poses: StickPose[] = [
    "standing",
    "sitting-desk",
    "walking",
    "pointing",
    "running",
    "jumping",
    "celebrating",
  ];
  const moods: StickMood[] = ["thinking", "angry", "surprised", "determined", "happy"];
  const props: StickProp[] = ["clock", "warning", "idea", "chart", "rocket", "trophy"];

  const scenes: StickScene[] = segments.map((line, idx) => {
    const sem = analyzeSentenceSemantics(line, idx);
    return {
      id: `stick-scene-${idx + 1}`,
      durationSec: durations[idx],
      text: smartTruncateAtWord(line, 95),
      badge: `${sem.shortLabel.toUpperCase()} · ${idx + 1}/${sceneCount}`,
      theme: themes[idx % themes.length],
      cameraFraming: framings[idx % framings.length],
      pose: poses[idx % poses.length],
      mood: moods[idx % moods.length],
      prop: props[idx % props.length],
      semanticIcon: sem.icon,
    };
  });

  return { scenes, fullScript };
}

export function buildExplainer3DScenesPlan(
  rawScript: string,
  shortTitle: string,
  _fallbackShapes: Explainer3DShape[],
  targetDurationSec?: number
): { scenes: Explainer3DScene[]; shapes: Explainer3DShape[]; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = [
    "Observamos primero el panorama completo de los elementos en juego.",
    "Cada factor aporta una fuerza distinta dentro del sistema.",
    "En primer plano analizamos el punto central que decide el resultado.",
    "Desde una vista aérea se ve cómo interactúan todas las partes.",
    "Las capas se ordenan para mostrar la relación causa-efecto.",
    "Finalmente todo converge en una conclusión clara y medible.",
  ];
  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const shapeKinds: Explainer3DShape["kind"][] = [
    "icosahedron",
    "torus",
    "octahedron",
    "cylinder",
    "box",
  ];

  // Build topic-matched 3D shapes from the user's real sentences!
  const topicShapes: Explainer3DShape[] = segments.slice(0, 3).map((seg, i) => {
    const sem = analyzeSentenceSemantics(seg, i);
    return {
      kind: shapeKinds[i % shapeKinds.length],
      label: extractConciseTitle(seg, sem.shortLabel),
      color: sem.accentColor,
    };
  });

  const layouts: Explainer3DLayout[] = [
    "orbit-system",
    "pipeline-flow",
    "hero-closeup",
    "aerial-radar",
    "stacked-layers",
    "network-cluster",
    "convergence",
  ];
  const cams: Explainer3DCameraPreset[] = [
    "wide-orbit",
    "side-tracking",
    "closeup-hero",
    "aerial-top",
    "low-angle",
    "push-in",
  ];

  const scenes: Explainer3DScene[] = segments.map((line, idx) => {
    const sem = analyzeSentenceSemantics(line, idx);
    const activeShapes = topicShapes.map((sh, sIdx) =>
      sIdx === idx % topicShapes.length
        ? {
            ...sh,
            label: extractConciseTitle(line, sem.shortLabel),
            color: sem.accentColor,
          }
        : sh
    );

    return {
      id: `exp3d-scene-${idx + 1}`,
      durationSec: durations[idx],
      kicker: sem.shortLabel.toUpperCase(),
      headline: idx === 0 ? shortTitle : smartTruncateAtWord(line, 68),
      layout: layouts[idx % layouts.length],
      cameraPreset: cams[idx % cams.length],
      focusIndex: idx % activeShapes.length,
      shapes: activeShapes,
      semanticIcon: sem.icon,
    };
  });

  return { scenes, shapes: topicShapes, fullScript };
}

// ============================================================================
// 4. FLAT EXPLAINER DIRECTOR ("EN PLATA" 9TH SKILL)
// ============================================================================

export function buildFlatExplainerScenesPlan(
  rawScript: string,
  shortTitle: string,
  targetDurationSec?: number
): { scenes: FlatExplainerScene[]; fullScript: string } {
  const sceneCount = clampSceneCount(targetDurationSec, 6, 15);
  const beats = [
    "El punto clave empieza cuando analizamos los datos reales sobre la mesa.",
    "Las leyes actuales cambian directamente las reglas del juego para las familias.",
    "En toda España el impacto económico se nota primero en los precios.",
    "El trabajo, la vivienda y los impuestos definen el presupuesto diario.",
    "La solución práctica consiste en equilibrar ahorro, seguridad y costes.",
    "Entender cada medida concreta evita errores y protege tu bolsillo.",
  ];

  const { segments, fullScript } = buildNarrativeSegments(
    rawScript,
    sceneCount,
    targetDurationSec,
    "es",
    beats
  );
  const durations = distributeSceneDurations(segments, targetDurationSec);

  const scenes = buildFlatExplainerRichPlan(segments, durations, shortTitle);

  return { scenes, fullScript };
}
