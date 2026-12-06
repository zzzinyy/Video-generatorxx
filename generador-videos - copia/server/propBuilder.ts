import {
  DEFAULT_PROPS_BY_STYLE,
  STYLE_CATALOG,
} from "../src/presets/defaultProps";
import {
  CartoonScene,
  CartoonSeriesConfig,
  CartoonSpeaker,
  ChatMessage,
  EducationalModelType,
  Explainer3DShape,
  FlatExplainerScene,
  FlatSceneLayout,
  FlatSummaryItem,
  StyleId,
  WhatHappensIfStage,
} from "../src/types/video";
import { planWhatHappensIf } from "./whatHappensIfPlanner";
import { planCartoonEpisode } from "./cartoonEpisodePlanner";
import {
  extractConciseTitle,
  smartTruncateAtWord,
  stripMarkdown,
} from "../src/utils/semanticIcons";
import {
  callAIDirector,
  hasAIKey,
  type AIDirectorResult,
} from "./aiDirector";
import {
  buildBreakdownScenesPlan,
  buildEducationalScenesPlan,
  buildExplainer3DScenesPlan,
  buildFlatExplainerScenesPlan,
  buildGraphScenesPlan,
  buildMapScenesPlan,
  buildMinimalisticScenesPlan,
  buildRobloxScenesPlan,
  buildStickScenesPlan,
  splitSentences,
} from "./sceneDirector";
import { translateToEnglish } from "./translator";

const CITY_DB: Array<{ name: string; coords: [number, number] }> = [
  { name: "Madrid", coords: [-3.7038, 40.4168] },
  { name: "Barcelona", coords: [2.1734, 41.3851] },
  { name: "París", coords: [2.3522, 48.8566] },
  { name: "Paris", coords: [2.3522, 48.8566] },
  { name: "Londres", coords: [-0.1276, 51.5072] },
  { name: "London", coords: [-0.1276, 51.5072] },
  { name: "Roma", coords: [12.4964, 41.9028] },
  { name: "Berlín", coords: [13.405, 52.52] },
  { name: "Lisboa", coords: [-9.1393, 38.7223] },
  { name: "Nueva York", coords: [-74.006, 40.7128] },
  { name: "New York", coords: [-74.006, 40.7128] },
  { name: "Tokio", coords: [139.6503, 35.6762] },
  { name: "Tokyo", coords: [139.6503, 35.6762] },
  { name: "Miami", coords: [-80.1918, 25.7617] },
  { name: "México", coords: [-99.1332, 19.4326] },
  { name: "Bogotá", coords: [-74.0721, 4.711] },
  { name: "Buenos Aires", coords: [-58.3816, -34.6037] },
  { name: "Sevilla", coords: [-5.9845, 37.3891] },
  { name: "Valencia", coords: [-0.3763, 39.4699] },
];

function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

function detectEducationalModel(text: string): {
  modelType: EducationalModelType;
  bannerRed: string;
  bannerYellow: string;
  gaugeLabel: string;
  gaugeUnit: string;
  minValue: number;
  maxValue: number;
  targetValue: number;
  callouts: Array<{ label: string; yOffset: number; color: string }>;
} {
  const lower = text.toLowerCase();
  if (/submar|ocea|mar|profund|buceo|agua/.test(lower)) {
    return {
      modelType: "submarine",
      bannerRed: "INGENIERÍA EXTREMA",
      bannerYellow: "ASÍ BAJA UN SUBMARINO",
      gaugeLabel: "PROFUNDIDAD",
      gaugeUnit: "m",
      minValue: 0,
      maxValue: 500,
      targetValue: 420,
      callouts: [
        { label: "Torre de mando", yOffset: 1.4, color: "#facc15" },
        { label: "Tanque de lastre", yOffset: 0.2, color: "#38bdf8" },
        { label: "Reactor central", yOffset: -1.0, color: "#ef4444" },
      ],
    };
  }
  if (/motor|pistón|piston|coche|auto|combusti|cilindro/.test(lower)) {
    return {
      modelType: "engine",
      bannerRed: "MECÁNICA 3D",
      bannerYellow: "POR DENTRO DE UN MOTOR",
      gaugeLabel: "POTENCIA",
      gaugeUnit: "%",
      minValue: 0,
      maxValue: 100,
      targetValue: 94,
      callouts: [
        { label: "Chispa térmica", yOffset: 1.4, color: "#ef4444" },
        { label: "Pistón móvil", yOffset: 0.2, color: "#38bdf8" },
        { label: "Biela central", yOffset: -1.0, color: "#facc15" },
      ],
    };
  }
  if (/célula|celula|biolog|adn|mitocondria|cuerpo/.test(lower)) {
    return {
      modelType: "cell",
      bannerRed: "BIOLOGÍA 3D",
      bannerYellow: "VIAJE A UNA CÉLULA",
      gaugeLabel: "ENERGÍA ATP",
      gaugeUnit: "%",
      minValue: 10,
      maxValue: 100,
      targetValue: 92,
      callouts: [
        { label: "Membrana", yOffset: 1.4, color: "#22c55e" },
        { label: "Núcleo ADN", yOffset: 0.2, color: "#a855f7" },
        { label: "Mitocondria", yOffset: -1.0, color: "#f97316" },
      ],
    };
  }
  if (/tierra|núcleo|nucleo|planeta|manto|corteza/.test(lower)) {
    return {
      modelType: "earth-core",
      bannerRed: "GEOFÍSICA 3D",
      bannerYellow: "EL NÚCLEO DE LA TIERRA",
      gaugeLabel: "TEMPERATURA",
      gaugeUnit: "°C",
      minValue: 500,
      maxValue: 6000,
      targetValue: 5500,
      callouts: [
        { label: "Corteza", yOffset: 1.4, color: "#38bdf8" },
        { label: "Manto", yOffset: 0.2, color: "#fb923c" },
        { label: "Núcleo interno", yOffset: -1.0, color: "#facc15" },
      ],
    };
  }
  return {
    modelType: "volcano",
    bannerRed: "CIENCIA EXTREMA",
    bannerYellow: "POR DENTRO DE UN VOLCÁN",
    gaugeLabel: "PRESIÓN",
    gaugeUnit: "bar",
    minValue: 100,
    maxValue: 1200,
    targetValue: 1120,
    callouts: [
      { label: "Cráter", yOffset: 1.5, color: "#facc15" },
      { label: "Chimenea", yOffset: 0.2, color: "#fb923c" },
      { label: "Cámara magma", yOffset: -1.1, color: "#ef4444" },
    ],
  };
}

export interface DurationOptions {
  durationMode?: "auto" | "manual";
  manualSeconds?: number;
  contactName?: string;
  avatarImage?: string;
  chatTheme?: "light" | "dark";
  customProps?: Record<string, unknown>;
  seriesConfig?: Partial<CartoonSeriesConfig>;
}

export async function buildPropsForStyle(
  styleId: StyleId,
  rawPrompt: string,
  preferredVoice?: string,
  durationOpts: DurationOptions = {}
): Promise<{
  compositionId: string;
  props: Record<string, unknown>;
  speechText: string;
  voice: string;
  targetDurationSec?: number;
  chatLines?: Array<{ speaker: "me" | "other"; text: string }>;
  cartoonLines?: Array<{ speaker: CartoonSpeaker; text: string }>;
}> {
  const meta = STYLE_CATALOG.find((s) => s.id === styleId) ?? STYLE_CATALOG[0];
  const prompt = stripMarkdown(rawPrompt).trim() || meta.defaultPrompt;
  const baseDefaults = structuredClone(DEFAULT_PROPS_BY_STYLE[styleId]);

  const targetDuration =
    durationOpts.durationMode === "manual" && durationOpts.manualSeconds
      ? Math.max(4, Math.round(durationOpts.manualSeconds))
      : undefined;

  if (styleId === "roblox-story") {
    const subgenre =
      durationOpts.customProps?.subgenre === "fantasy_powers"
        ? "fantasy_powers"
        : "creepy_rules";
    const shortTargetDuration = Math.max(36, Math.min(58, targetDuration ?? 54));
    const englishScript = await translateToEnglish(prompt);
    const { scenes, showCounters, fullEnglishNarration } = buildRobloxScenesPlan(
      englishScript,
      prompt,
      shortTargetDuration,
      subgenre
    );
    const props = {
      ...baseDefaults,
      title: "Roblox 3D Story",
      script: fullEnglishNarration,
      subgenre,
      showCounters,
      scenes,
      words: [],
      durationInSeconds: shortTargetDuration,
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullEnglishNarration,
      voice: preferredVoice?.startsWith("en-") ? preferredVoice : "en-US-AndrewNeural",
      targetDurationSec: shortTargetDuration,
    };
  }

  const voice = preferredVoice || "es-ES-AlvaroNeural";

  if (styleId === "what-happens-if") {
    const existingStages = Array.isArray(durationOpts.customProps?.stages)
      ? (durationOpts.customProps?.stages as WhatHappensIfStage[])
      : null;

    let scenarioTitle = String(durationOpts.customProps?.scenarioTitle || "");
    let vitalLabel = String(durationOpts.customProps?.vitalLabel || "NIVEL DE PELIGRO");
    let stages: WhatHappensIfStage[];

    if (existingStages && existingStages.length >= 2) {
      stages = existingStages.map((s, idx) => ({
        ...s,
        id: s.id || `whi-stage-${idx + 1}`,
        durationSec: s.durationSec || 4.2,
        spokenWordCount: Math.max(4, String(s.narration || "").split(/\s+/).filter(Boolean).length),
      }));
      scenarioTitle = scenarioTitle || smartTruncateAtWord(prompt, 48);
    } else {
      const planned = await planWhatHappensIf(prompt);
      scenarioTitle = planned.scenarioTitle;
      vitalLabel = planned.vitalLabel;
      stages = planned.stages;
    }

    const fullSpeech = stages.map((s) => s.narration).join(" ");
    const totalSec =
      targetDuration ?? Math.max(12, Math.round(stages.reduce((a, s) => a + (s.durationSec || 4), 0)));
    const props = {
      ...baseDefaults,
      title: scenarioTitle || prompt,
      scenarioTitle: scenarioTitle || prompt,
      vitalLabel,
      script: fullSpeech,
      stages,
      words: [],
      durationInSeconds: totalSec,
    };

    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullSpeech,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  if (styleId === "cartoon-series") {
    const custom = durationOpts.customProps || {};
    const existingScenes = Array.isArray(custom.scenes)
      ? (custom.scenes as CartoonScene[])
      : null;

    let episodeProps: Record<string, unknown>;
    let scenes: CartoonScene[];

    if (existingScenes && existingScenes.length >= 3) {
      scenes = existingScenes.map((s, idx) => ({
        ...s,
        id: s.id || `cartoon-scene-${idx + 1}`,
        spokenWordCount: Math.max(3, String(s.narration || "").split(/\s+/).filter(Boolean).length),
      }));
      episodeProps = {
        ...baseDefaults,
        ...custom,
        scenes,
      };
    } else {
      const cfg: CartoonSeriesConfig = {
        handle: durationOpts.seriesConfig?.handle || "@elmurodelfilial",
        protagonistName: durationOpts.seriesConfig?.protagonistName || "Axel",
        jerseyColor: durationOpts.seriesConfig?.jerseyColor || "#84cc16",
        jerseyNumber: durationOpts.seriesConfig?.jerseyNumber || "13",
        dayBadge: durationOpts.seriesConfig?.dayBadge || "DÍA 1",
        progressLabel: durationOpts.seriesConfig?.progressLabel || "PRIMER EQUIPO",
        progressPercent: Number(durationOpts.seriesConfig?.progressPercent ?? 22),
        yesterdayWinner: durationOpts.seriesConfig?.yesterdayWinner || "Madrugar a las 6 con Manolo",
        premise: durationOpts.seriesConfig?.premise || prompt,
      };
      const planned = await planCartoonEpisode(cfg);
      scenes = planned.scenes;
      episodeProps = {
        ...baseDefaults,
        title: `${planned.dayBadge} · ${planned.progressLabel}`,
        handle: planned.handle,
        protagonistName: planned.protagonistName,
        jerseyColor: planned.jerseyColor,
        jerseyNumber: planned.jerseyNumber,
        dayBadge: planned.dayBadge,
        progressLabel: planned.progressLabel,
        progressPercent: planned.progressPercent,
        scenes: planned.scenes,
        finalVote: planned.finalVote,
        crowdShoutout: planned.crowdShoutout,
      };
    }

    const fullSpeech = scenes.map((s) => s.narration).join(" ");
    const cartoonLines = scenes.map((s) => ({
      speaker: s.speaker,
      text: s.narration,
    }));
    const props = {
      ...episodeProps,
      script: fullSpeech,
      words: [],
      durationInSeconds: targetDuration ?? Math.max(16, Math.round(scenes.length * 2.8 + 2)),
    };

    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullSpeech,
      voice: "multi-voice-cartoon",
      targetDurationSec: targetDuration,
      cartoonLines,
    };
  }

  if (styleId === "chat-story") {
    const rawLines = rawPrompt
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    const expanded =
      rawLines.length >= 2
        ? rawLines
        : splitSentences(prompt).slice(0, 8);

    const parsedLines: Array<{ speaker: "me" | "other"; text: string }> = expanded.map((line, idx) => {
      const meMatch = line.match(/^(?:t[uú]|yo|me)\s*:\s*(.+)$/i);
      const otherMatch = line.match(/^(?:contacto|otro|other|[aá]lex|persona\s*\d?)\s*:\s*(.+)$/i);
      if (meMatch) return { speaker: "me", text: stripMarkdown(meMatch[1]) };
      if (otherMatch) return { speaker: "other", text: stripMarkdown(otherMatch[1]) };
      return {
        speaker: idx % 2 === 0 ? "other" : "me",
        text: stripMarkdown(line),
      };
    });

    let cursor = 0.35;
    const messages: ChatMessage[] = parsedLines.map((item, idx) => {
      const estSec = Math.max(2.0, Number((item.text.split(/\s+/).length / 2.6 + 0.65).toFixed(2)));
      const startSec = Number(cursor.toFixed(2));
      const endSec = Number((startSec + estSec).toFixed(2));
      cursor = endSec + 0.45;
      return {
        id: `chat-msg-${idx + 1}`,
        sender: item.speaker,
        text: item.text,
        timeLabel: `20:${String(10 + idx).padStart(2, "0")}`,
        startSec,
        endSec,
        showTypingBefore: item.speaker === "other" && idx > 0,
        readReceipt: true,
      };
    });

    const firstClean = parsedLines[0]?.text || "Chat Viral";
    const chatTitle = extractConciseTitle(smartTruncateAtWord(firstClean, 44), "Chat Viral");
    const totalSec = targetDuration ?? Math.max(12, Math.ceil(cursor + 1.0));
    const props = {
      ...baseDefaults,
      title: chatTitle,
      script: parsedLines.map((l) => l.text).join(" "),
      contactName: durationOpts.contactName?.trim() || "Álex (Contacto)",
      contactStatus: "en línea",
      avatarImage: durationOpts.avatarImage || undefined,
      themeMode: durationOpts.chatTheme || "dark",
      messages,
      durationInSeconds: totalSec,
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: parsedLines.map((l) => l.text).join(" "),
      voice,
      targetDurationSec: targetDuration,
      chatLines: parsedLines,
    };
  }

  const sentences = splitSentences(prompt);
  const firstSentence = sentences[0] ?? prompt;
  const shortTitle = extractConciseTitle(
    smartTruncateAtWord(firstSentence, 56),
    firstSentence
  );

  if (styleId === "flat-explainer") {
    const speechTarget = targetDuration ? Math.max(5, Math.round(targetDuration - 2.5)) : undefined;
    let scenes: FlatExplainerScene[];
    let fullScript: string;
    let title: string;
    if (hasAIKey()) {
      try {
        const ai = await callAIDirector(prompt);
        if (ai) {
          title = ai.title;
          fullScript = ai.narration || [...ai.scenes.map((s) => s.text), ai.closingQuestion].join(". ");
          scenes = buildScenesFromAIPlan(ai, speechTarget);
          const props = {
            ...baseDefaults,
            title,
            script: fullScript,
            scenes,
            durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
          };
          return {
            compositionId: meta.compositionId,
            props,
            speechText: fullScript,
            voice,
            targetDurationSec: speechTarget,
          };
        }
      } catch {
        // Fallback silencioso al planificador clásico
      }
    }
    const { scenes: classicScenes, fullScript: classicScript } = buildFlatExplainerScenesPlan(
      prompt,
      shortTitle,
      speechTarget
    );
    scenes = classicScenes;
    fullScript = classicScript;
    title = shortTitle;
    const props = {
      ...baseDefaults,
      title,
      script: fullScript,
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: speechTarget,
    };
  }

  if (styleId === "minimalistic-graphics") {
    const { scenes, fullScript } = buildMinimalisticScenesPlan(
      prompt,
      shortTitle,
      targetDuration
    );
    const pts = scenes.slice(0, 3).map((s) => s.headline);
    const props = {
      ...baseDefaults,
      title: shortTitle,
      script: fullScript,
      keyPoints: pts.length >= 2 ? pts : ["Claridad", "Ritmo", "Enfoque"],
      visualMode: /punto|círculo|orb/i.test(fullScript)
        ? "dots"
        : /órbita|espacio|sistema/i.test(fullScript)
        ? "orbit"
        : "bars",
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  if (styleId === "graph") {
    const numMatch = prompt.match(/\b(\d{2,5})\b/);
    const targetVal = numMatch ? Number(numMatch[1]) : 340;
    const isBars = /barra|compar/i.test(prompt);
    const metricSuffix =
      prompt.includes("%") || /por ciento/i.test(prompt) ? "%" : "+";
    const points = [
      { label: "2021", value: Math.round(targetVal * 0.12) },
      { label: "2022", value: Math.round(targetVal * 0.28) },
      { label: "2023", value: Math.round(targetVal * 0.52) },
      { label: "2024", value: Math.round(targetVal * 0.78) },
      { label: "2025", value: targetVal },
    ];
    const { scenes, fullScript } = buildGraphScenesPlan(
      prompt,
      shortTitle,
      targetVal,
      metricSuffix,
      points,
      targetDuration
    );
    const props = {
      ...baseDefaults,
      title: shortTitle,
      script: fullScript,
      chartType: isBars ? "bars" : "line",
      targetValue: targetVal,
      metricSuffix,
      points,
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  if (styleId === "breakdown") {
    const { scenes, layers, isConceptual, fullScript } = buildBreakdownScenesPlan(
      prompt,
      shortTitle,
      [],
      targetDuration
    );
    const props = {
      ...baseDefaults,
      title: shortTitle,
      objectTitle: isConceptual ? "ANÁLISIS EN BLOQUES" : "DESPIECE TÉCNICO",
      script: fullScript,
      layers,
      isConceptual,
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  if (styleId === "map-route") {
    const foundCities = CITY_DB.filter((c) =>
      prompt.toLowerCase().includes(c.name.toLowerCase())
    );
    const fromCity = foundCities[0] ?? {
      name: "Madrid",
      coords: [-3.7038, 40.4168] as [number, number],
    };
    const toCity =
      foundCities.find((c) => c.name !== fromCity.name) ?? {
        name: "París",
        coords: [2.3522, 48.8566] as [number, number],
      };
    const km = haversineKm(fromCity.coords, toCity.coords);
    const hours = Math.max(1, Math.floor(km / 750));
    const mins = Math.round((km / 750 - Math.floor(km / 750)) * 60);
    const distanceLabel = `${km.toLocaleString("es-ES")} km`;
    const etaLabel = `${hours}h ${String(mins).padStart(2, "0")}m`;

    const { scenes, fullScript } = buildMapScenesPlan(
      prompt,
      fromCity.name,
      fromCity.coords,
      toCity.name,
      toCity.coords,
      distanceLabel,
      etaLabel,
      targetDuration
    );

    const props = {
      ...baseDefaults,
      title: `${fromCity.name} → ${toCity.name}`,
      script: fullScript,
      fromName: fromCity.name,
      toName: toCity.name,
      fromCoords: fromCity.coords,
      toCoords: toCity.coords,
      distanceLabel,
      etaLabel,
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  if (styleId === "stick-figure") {
    const { scenes, fullScript } = buildStickScenesPlan(prompt, targetDuration);
    const beats = scenes.slice(0, 6).map((sc) => ({
      text: sc.text,
      mood: sc.mood,
      prop:
        sc.prop === "clock" || sc.prop === "checklist" || sc.prop === "trophy"
          ? ("idea" as const)
          : sc.prop,
    }));
    const props = {
      ...baseDefaults,
      title: shortTitle,
      script: fullScript,
      sceneTheme: /noche|oscur/i.test(fullScript)
        ? "night"
        : /plano|técnic/i.test(fullScript)
        ? "blueprint"
        : /sol|mañana/i.test(fullScript)
        ? "sunrise"
        : "studio",
      beats,
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  if (styleId === "explainer-3d") {
    const defaultShapes = (baseDefaults.shapes as Explainer3DShape[]) ?? [];
    const { scenes, shapes, fullScript } = buildExplainer3DScenesPlan(
      prompt,
      shortTitle,
      defaultShapes,
      targetDuration
    );
    const props = {
      ...baseDefaults,
      title: shortTitle,
      script: fullScript,
      shapes,
      scenes,
      durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
    };
    return {
      compositionId: meta.compositionId,
      props,
      speechText: fullScript,
      voice,
      targetDurationSec: targetDuration,
    };
  }

  // educational-3d
  const edu = detectEducationalModel(prompt);
  const gauge = {
    label: edu.gaugeLabel,
    unit: edu.gaugeUnit,
    minValue: edu.minValue,
    maxValue: edu.maxValue,
    targetValue: edu.targetValue,
    color: "#ef4444",
  };
  const { scenes, fullScript } = buildEducationalScenesPlan(
    edu.modelType,
    prompt,
    gauge,
    targetDuration
  );
  const props = {
    ...baseDefaults,
    title: shortTitle,
    bannerTopRed: edu.bannerRed,
    bannerTopYellow: edu.bannerYellow,
    script: fullScript,
    modelType: edu.modelType,
    gauge,
    callouts: edu.callouts,
    scenes,
    durationInSeconds: targetDuration ?? Math.round(scenes.reduce((a, s) => a + s.durationSec, 0)),
  };
  return {
    compositionId: meta.compositionId,
    props,
    speechText: fullScript,
    voice,
    targetDurationSec: targetDuration,
  };
}

/**
 * Convierte el plan del Director IA en escenas FlatExplainerScene listas para renderizar.
 * Incluye una escena final "En resumen:" con las 4 tarjetas de conclusión.
 */
function buildScenesFromAIPlan(
  ai: AIDirectorResult,
  speechTarget?: number
): FlatExplainerScene[] {
  const scenes: FlatExplainerScene[] = [];
  const layouts: FlatSceneLayout[] = [
    "diagonal-flow",
    "horizontal-compare",
    "hero-counter-top",
    "feature-card-list",
  ];
  const perScene = Math.max(
    1,
    Math.round((speechTarget || 18) / Math.max(1, ai.scenes.length))
  );
  const scales: FlatExplainerScene["cameraScale"][] = [
    "wide",
    "closeup",
    "pop-tilt",
  ];

  ai.scenes.forEach((s, i) => {
    scenes.push({
      id: `ai-scene-${i + 1}`,
      durationSec: perScene,
      stepNumber: Math.min(
        5,
        Math.floor((i * 5) / Math.max(1, ai.scenes.length)) + 1
      ),
      totalSteps: 5,
      headline: s.text,
      highlightedKeyword: extractConciseTitle(s.text, "Clave"),
      stickerIcon: s.icon,
      stickerBadge: s.numberStat ? s.numberStat : s.cardText.toUpperCase(),
      captionLine: s.text,
      cameraScale: scales[i % scales.length],
      layout: layouts[i % layouts.length],
      showStepCircles: i > 0,
      objects: [
        {
          kind: s.icon,
          label: s.cardText.toUpperCase(),
          slot: "center",
          motion: "float",
        },
      ],
      spokenWordCount: s.text.split(/\s+/).filter(Boolean).length,
    });
  });

  // Escena final "En resumen:" con las 4 tarjetas de conclusión
  scenes.push({
    id: "ai-scene-summary",
    durationSec: 3,
    stepNumber: 5,
    totalSteps: 5,
    headline: "En resumen:",
    highlightedKeyword: "resumen:",
    stickerIcon: "shield-check",
    stickerBadge: "RESUMEN",
    captionLine: "",
    cameraScale: "closeup",
    layout: "summary-grid",
    showStepCircles: false,
    summaryItems: ai.summaryCards.map((c) => ({ icon: c.icon, text: c.text })),
    spokenWordCount: 0,
  });

  return scenes;
}

