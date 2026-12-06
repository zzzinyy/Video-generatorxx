import React, { useEffect, useMemo, useRef, useState } from "react";
import { Player } from "@remotion/player";
import {
  Box,
  Check,
  CheckCircle2,
  Clapperboard,
  Clock,
  Copy,
  Download,
  Eye,
  Film,
  Flame,
  FlaskConical,
  Gamepad2,
  Layers,
  Loader2,
  MapPin,
  MessageCircle,
  Mic,
  Newspaper,
  Settings,
  Shield,
  Sparkles,
  TrendingUp,
  TvMinimalPlay,
  Upload,
  User,
  Wand2,
} from "lucide-react";
import { buildSocialCopyPackage } from "../src/utils/socialCopy";
import { analyzeScriptRetention } from "../src/utils/retentionAnalyzer";
import { DEFAULT_PROPS_BY_STYLE, STYLE_CATALOG } from "../src/presets/defaultProps";
import { MinimalisticGraphics } from "../src/compositions/MinimalisticGraphics";
import { GraphComposition } from "../src/compositions/GraphComposition";
import { BreakdownComposition } from "../src/compositions/BreakdownComposition";
import { MapRouteComposition } from "../src/compositions/MapRouteComposition";
import { StickFigureComposition } from "../src/compositions/StickFigureComposition";
import { Explainer3DComposition } from "../src/compositions/Explainer3DComposition";
import { RobloxStoryComposition } from "../src/compositions/RobloxStoryComposition";
import { Educational3DComposition } from "../src/compositions/Educational3DComposition";
import { FlatExplainerComposition } from "../src/compositions/FlatExplainerComposition";
import { ChatStoryComposition } from "../src/compositions/ChatStoryComposition";
import { WhatHappensIfComposition } from "../src/compositions/WhatHappensIf";
import { CartoonSeriesComposition } from "../src/compositions/CartoonSeries";
import { withViralCoverIntro } from "../src/components/ViralCoverIntro";
import {
  CartoonSeriesConfig,
  RobloxSubgenre,
  StyleId,
  WatermarkConfig,
  WhatHappensIfStage,
} from "../src/types/video";
import { TrendsAndUrlBar } from "./components/TrendsAndUrlBar";
import { RetentionMeter } from "./components/RetentionMeter";
import { BrandKitPanel, BrandKitProfile } from "./components/BrandKitPanel";
import { SafeZonesOverlay } from "./components/SafeZonesOverlay";
import { parseApiJsonResponse } from "./utils/api";
import {
  AutoPublishConfig,
  OutputFileItem,
  ScheduledJob,
  SocialAccountStatus,
  StudioTabsPanel,
} from "./components/StudioTabsPanel";

const COMPONENT_BY_STYLE: Record<StyleId, React.ComponentType<any>> = {
  "minimalistic-graphics": withViralCoverIntro(MinimalisticGraphics),
  graph: withViralCoverIntro(GraphComposition),
  breakdown: withViralCoverIntro(BreakdownComposition),
  "map-route": withViralCoverIntro(MapRouteComposition),
  "stick-figure": withViralCoverIntro(StickFigureComposition),
  "explainer-3d": withViralCoverIntro(Explainer3DComposition),
  "roblox-story": withViralCoverIntro(RobloxStoryComposition),
  "educational-3d": withViralCoverIntro(Educational3DComposition),
  "flat-explainer": withViralCoverIntro(FlatExplainerComposition),
  "chat-story": withViralCoverIntro(ChatStoryComposition),
  "what-happens-if": withViralCoverIntro(WhatHappensIfComposition),
  "cartoon-series": withViralCoverIntro(CartoonSeriesComposition),
};

const ICON_BY_STYLE: Record<StyleId, React.ComponentType<{ className?: string }>> = {
  "minimalistic-graphics": Sparkles,
  graph: TrendingUp,
  breakdown: Layers,
  "map-route": MapPin,
  "stick-figure": User,
  "explainer-3d": Box,
  "roblox-story": Gamepad2,
  "educational-3d": FlaskConical,
  "flat-explainer": Newspaper,
  "chat-story": MessageCircle,
  "what-happens-if": Flame,
  "cartoon-series": Clapperboard,
};

const DEFAULT_WATERMARK: WatermarkConfig = {
  enabled: false,
  type: "text",
  text: "@mi_canal",
  position: "center",
  opacity: 20,
  scale: 1,
  antiTheftMotion: false,
};

const YOUTUBE_PRIVACY_STORAGE_KEY = "motion_studio_youtube_privacy";

function getSavedYoutubePrivacy(): AutoPublishConfig["youtubePrivacy"] {
  try {
    const saved = window.localStorage.getItem(YOUTUBE_PRIVACY_STORAGE_KEY);
    if (saved === "public" || saved === "unlisted" || saved === "private") {
      return saved;
    }
  } catch {
    // ignore storage restriction
  }
  return "unlisted";
}

export const App: React.FC = () => {
  // Estado de la marca de agua
  const [selectedStyle, setSelectedStyle] = useState<StyleId>("flat-explainer");
  const [robloxSubgenre, setRobloxSubgenre] = useState<RobloxSubgenre>("creepy_rules");
  const [prompt, setPrompt] = useState<string>(
    STYLE_CATALOG.find((s) => s.id === "flat-explainer")?.defaultPrompt ||
      STYLE_CATALOG[0].defaultPrompt
  );
  const [voice, setVoice] = useState<string>("es-ES-AlvaroNeural");
  const [propsByStyle, setPropsByStyle] = useState<Record<StyleId, Record<string, unknown>>>(
    () => structuredClone(DEFAULT_PROPS_BY_STYLE)
  );

  // Studio UI states
  const [showJson, setShowJson] = useState(false);
  const [showAIConfig, setShowAIConfig] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [useAutoBroll, setUseAutoBroll] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [groqApiKey, setGroqApiKey] = useState("");
  const [durationMode, setDurationMode] = useState<"auto" | "manual">("auto");
  const [manualSeconds, setManualSeconds] = useState<number>(45);
  const [lastPreparedKey, setLastPreparedKey] = useState<string>("");
  const [lastRenderedFile, setLastRenderedFile] = useState<string>("");

  // Brand Kit & Chat Story states
  const [brandKits, setBrandKits] = useState<BrandKitProfile[]>([]);
  const [activeKitId, setActiveKitId] = useState<string>("");
  const [watermarkConfig, setWatermarkConfig] = useState<WatermarkConfig>(DEFAULT_WATERMARK);
  const [accentColor, setAccentColor] = useState<string>("#E63926");
  const [chatContactName, setChatContactName] = useState<string>("Álex (Trabajo)");
  const [chatTheme, setChatTheme] = useState<"light" | "dark">("dark");
  const [chatAvatar, setChatAvatar] = useState<string>("");

  // Block 3 & 4 Planners
  const [isPlanningWhi, setIsPlanningWhi] = useState(false);
  const [isPlanningCartoon, setIsPlanningCartoon] = useState(false);
  const [isPlanningRoblox, setIsPlanningRoblox] = useState(false);
  const [cartoonConfig, setCartoonConfig] = useState<CartoonSeriesConfig>({
    handle: "@elmurodelfilial",
    protagonistName: "Axel",
    jerseyColor: "#84cc16",
    jerseyNumber: "13",
    dayBadge: "DÍA 1",
    progressLabel: "PRIMER EQUIPO",
    progressPercent: 22,
    yesterdayWinner: "Madrugar a las 6 con Manolo",
    premise: "subir al primer equipo en 45 días",
  });

  // Social, Outputs, Scheduler
  const [outputs, setOutputs] = useState<OutputFileItem[]>([]);
  const [socialStatus, setSocialStatus] = useState<SocialAccountStatus | null>(null);
  const [scheduledJobs, setScheduledJobs] = useState<ScheduledJob[]>([]);
  const [autoPublish, setAutoPublish] = useState<AutoPublishConfig>(() => ({
    youtube: false,
    instagram: false,
    tiktok: false,
    youtubePrivacy: getSavedYoutubePrivacy(),
    tiktokMode: "inbox",
  }));

  useEffect(() => {
    try {
      window.localStorage.setItem(YOUTUBE_PRIVACY_STORAGE_KEY, autoPublish.youtubePrivacy);
    } catch {
      // ignore storage restriction
    }
  }, [autoPublish.youtubePrivacy]);

  // Async action flags
  const [isGeneratingIdea, setIsGeneratingIdea] = useState(false);
  const [verifiedHookInfo, setVerifiedHookInfo] = useState<{
    verified: boolean;
    archetype: string;
    estimatedSec?: number;
  } | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [isUploadingYt, setIsUploadingYt] = useState(false);
  const [copiedOptionId, setCopiedOptionId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Selecciona un estilo y escribe tu idea o guion."
  );
  const [renderProgress, setRenderProgress] = useState<number>(0);

  const activeMeta = useMemo(
    () => STYLE_CATALOG.find((s) => s.id === selectedStyle) ?? STYLE_CATALOG[0],
    [selectedStyle]
  );

  const activeProps = useMemo<Record<string, unknown>>(
    () => ({
      ...propsByStyle[selectedStyle],
      ...(selectedStyle === "roblox-story" ? { subgenre: robloxSubgenre } : {}),
      watermark: watermarkConfig,
      highContrast,
      accentColor,
    }),
    [propsByStyle, selectedStyle, robloxSubgenre, watermarkConfig, highContrast, accentColor]
  );
  const activeComponent = COMPONENT_BY_STYLE[selectedStyle];
  const durationInSeconds = Math.max(3, Number(activeProps.durationInSeconds) || 8);
  const durationInFrames = Math.round(durationInSeconds * 30);

  const socialCopy = useMemo(
    () => buildSocialCopyPackage(activeProps, selectedStyle, prompt),
    [activeProps, selectedStyle, prompt]
  );

  const retentionReport = useMemo(
    () => analyzeScriptRetention(prompt, selectedStyle),
    [prompt, selectedStyle]
  );

  const copyToClipboard = async (copyKey: string, textToCopy: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const ta = document.createElement("textarea");
        ta.value = textToCopy;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedOptionId(copyKey);
      window.setTimeout(() => {
        setCopiedOptionId((curr) => (curr === copyKey ? null : curr));
      }, 1800);
    } catch {
      setStatusMessage("No se pudo copiar automáticamente al portapapeles.");
    }
  };

  const loadOutputs = async () => {
    try {
      const res = await fetch("/api/outputs");
      if (res.ok) {
        const data = (await res.json()) as { files: OutputFileItem[] };
        setOutputs(data.files);
        if (!lastRenderedFile && data.files.length > 0) {
          setLastRenderedFile(data.files[0].name);
        }
      }
    } catch {
      // ignore poll error
    }
  };

  const saveBrandKitsTimerRef = useRef<number | null>(null);

  const persistBrandKitsToDisk = async (kitsToSave: BrandKitProfile[], kitId: string) => {
    try {
      await fetch("/api/brand-kits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kits: kitsToSave, activeKitId: kitId }),
      });
    } catch {
      // ignore offline save glitch
    }
  };

  const scheduleBrandKitsSave = (kitsToSave: BrandKitProfile[], kitId: string) => {
    if (saveBrandKitsTimerRef.current !== null) {
      window.clearTimeout(saveBrandKitsTimerRef.current);
    }
    saveBrandKitsTimerRef.current = window.setTimeout(() => {
      persistBrandKitsToDisk(kitsToSave, kitId);
    }, 220);
  };

  const loadBrandKits = async () => {
    try {
      const res = await fetch("/api/brand-kits");
      if (res.ok) {
        const data = (await res.json()) as {
          kits?: BrandKitProfile[];
          activeKitId?: string;
        };
        const kits = data.kits || [];
        setBrandKits(kits);
        if (kits.length > 0) {
          const active =
            kits.find((k) => k.id === data.activeKitId) || kits[0];
          setActiveKitId(active.id);
          if (active.accentColor) setAccentColor(active.accentColor);
          if (active.voice) setVoice(active.voice);
          if (active.watermark) setWatermarkConfig(active.watermark);
        }
      }
    } catch {
      // ignore
    }
  };

  const loadSocialStatus = async () => {
    try {
      const res = await fetch("/api/social/status");
      if (res.ok) {
        const data = (await res.json()) as { status: SocialAccountStatus };
        setSocialStatus(data.status);
      }
    } catch {
      // ignore
    }
  };

  const loadSchedule = async () => {
    try {
      const res = await fetch("/api/scheduler");
      if (res.ok) {
        const data = (await res.json()) as { jobs: ScheduledJob[] };
        setScheduledJobs(data.jobs || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadOutputs();
    loadBrandKits();
    loadSocialStatus();
    loadSchedule();
  }, []);

  const handleSelectStyle = (styleId: StyleId) => {
    setSelectedStyle(styleId);
    const meta = STYLE_CATALOG.find((s) => s.id === styleId);
    if (meta) {
      setPrompt(meta.defaultPrompt);
      if (styleId === "roblox-story") {
        setManualSeconds((seconds) => Math.max(36, Math.min(58, seconds)));
        if (!voice.startsWith("en-")) setVoice("en-US-AndrewMultilingualNeural");
      } else if (voice.startsWith("en-")) {
        setVoice("es-ES-AlvaroNeural");
      }
    }
  };

  const handleSelectKit = (kit: BrandKitProfile) => {
    setActiveKitId(kit.id);
    setAccentColor(kit.accentColor);
    setVoice(kit.voice);
    setWatermarkConfig(kit.watermark);
    persistBrandKitsToDisk(brandKits, kit.id);
    setStatusMessage(`Brand Kit activado y guardado: ${kit.name}`);
  };

  const handleChangeWatermark = (nextWatermark: WatermarkConfig) => {
    setWatermarkConfig(nextWatermark);
    if (brandKits.length > 0) {
      const targetId = activeKitId || brandKits[0].id;
      const nextKits = brandKits.map((k) =>
        k.id === targetId ? { ...k, watermark: nextWatermark } : k
      );
      setBrandKits(nextKits);
      scheduleBrandKitsSave(nextKits, targetId);
    }
  };

  const handleChangeAccentColor = (nextColor: string) => {
    setAccentColor(nextColor);
    if (brandKits.length > 0) {
      const targetId = activeKitId || brandKits[0].id;
      const nextKits = brandKits.map((k) =>
        k.id === targetId ? { ...k, accentColor: nextColor } : k
      );
      setBrandKits(nextKits);
      scheduleBrandKitsSave(nextKits, targetId);
    }
  };

  const handleSaveNewKit = async (name: string) => {
    const newKit: BrandKitProfile = {
      id: `kit-${Date.now()}`,
      name,
      accentColor,
      voice,
      language: voice.startsWith("en-") ? "en" : voice.startsWith("pt-") ? "pt" : "es",
      watermark: watermarkConfig,
    };
    const next = [...brandKits, newKit];
    setBrandKits(next);
    setActiveKitId(newKit.id);
    await persistBrandKitsToDisk(next, newKit.id);
    setStatusMessage(`Brand Kit guardado en ./data/brand-kits.json: ${name}`);
  };

  const handleDeleteKit = async (id: string) => {
    const next = brandKits.filter((k) => k.id !== id);
    const nextActiveId = activeKitId === id ? next[0]?.id || "" : activeKitId;
    setBrandKits(next);
    if (activeKitId === id) {
      setActiveKitId(nextActiveId);
      if (next[0]) {
        setAccentColor(next[0].accentColor);
        setVoice(next[0].voice);
        setWatermarkConfig(next[0].watermark);
      }
    }
    await persistBrandKitsToDisk(next, nextActiveId);
  };

  const handleGenerateIdea = async () => {
    setIsGeneratingIdea(true);
    setVerifiedHookInfo(null);
    setStatusMessage(
      selectedStyle === "cartoon-series"
        ? "Leyendo continuidad de la serie y generando siguiente episodio..."
        : "Rotando categoría e historial anti-repetición con Gemini..."
    );
    try {
      const res = await fetch("/api/generate-idea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleId: selectedStyle,
          count: 1,
        }),
      });
      const data = await parseApiJsonResponse<{
        ok: boolean;
        idea?: string;
        categoriesUsed?: string[];
        usedAI?: boolean;
        seriesMemory?: {
          dayNumber?: number;
          progressPercent?: number;
          protagonistName?: string;
          yesterdayWinner?: string;
        };
      }>(res);
      const nextIdea = String(data.idea || "").trim();
      setPrompt(nextIdea);
      if (selectedStyle === "cartoon-series" && data.seriesMemory) {
        const mem = data.seriesMemory as {
          dayNumber?: number;
          progressPercent?: number;
          protagonistName?: string;
          yesterdayWinner?: string;
        };
        const nextDay = (Number(mem.dayNumber) || 1) + 1;
        setCartoonConfig((prev) => ({
          ...prev,
          dayBadge: `DÍA ${nextDay}`,
          progressPercent: Number(mem.progressPercent ?? prev.progressPercent),
          protagonistName: mem.protagonistName || prev.protagonistName,
          yesterdayWinner: mem.yesterdayWinner || prev.yesterdayWinner,
          premise: nextIdea || prev.premise,
        }));
      }
      const cat = Array.isArray(data.categoriesUsed) && data.categoriesUsed[0]
        ? ` · Categoría: ${data.categoriesUsed[0]}`
        : "";
      setStatusMessage(
        `Idea única generada${data.usedAI ? " con Gemini 2.5 Flash" : ""}${cat}.`
      );
    } catch (err) {
      setStatusMessage(
        `Error generando idea: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsGeneratingIdea(false);
    }
  };

  const handleEnhanceScript = async () => {
    setIsEnhancing(true);
    setStatusMessage(
      selectedStyle === "roblox-story"
        ? "Escribiendo 18 escenas en inglés con giro final..."
        : "Redactando y auditando guion contra clichés y repeticiones..."
    );
    try {
      const res = await fetch("/api/enhance-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleId: selectedStyle,
          prompt,
          ...(selectedStyle === "roblox-story" ? { subgenre: robloxSubgenre } : {}),
        }),
      });
      const data = await parseApiJsonResponse<{
        ok: boolean;
        script?: string;
        verifiedUniqueHook?: boolean;
        hookArchetype?: string;
        estimatedSeconds?: number;
      }>(res);
      setPrompt(String(data.script || ""));
      setVerifiedHookInfo(
        data.verifiedUniqueHook
          ? {
              verified: true,
              archetype: String(data.hookArchetype || "Gancho rotatorio"),
              estimatedSec: Number(data.estimatedSeconds) || undefined,
            }
          : null
      );
      setStatusMessage(
        `Guion auditado (${data.hookArchetype || "gancho único"}, ~${data.estimatedSeconds || 48}s${selectedStyle === "roblox-story" ? ", 18 escenas" : ""}). Pulsa «Generar Voz y Vista Previa».`
      );
    } catch (err) {
      setStatusMessage(
        `Error redactando guion: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsEnhancing(false);
    }
  };

  const handlePlanWhatHappensIf = async () => {
    setIsPlanningWhi(true);
    setStatusMessage("Planificando etapas cronológicas POV con Gemini...");
    try {
      const res = await fetch("/api/what-happens-if", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: prompt }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "No se pudo planificar etapas.");
      setPrompt(String(data.script || ""));
      setPropsByStyle((prev) => ({
        ...prev,
        "what-happens-if": {
          ...prev["what-happens-if"],
          title: data.scenarioTitle,
          scenarioTitle: data.scenarioTitle,
          vitalLabel: data.vitalLabel,
          stages: data.stages,
          script: data.script,
        },
      }));
      setStatusMessage(
        `✅ ${data.stages?.length || 5} etapas POV listas (${data.usedAI ? "Gemini IA" : "Modo Clásico"}). Sube tus fotos/clips o genera la voz.`
      );
    } catch (err) {
      setStatusMessage(
        `Error planificando etapas: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsPlanningWhi(false);
    }
  };

  const handleUploadStageMedia = async (stageIndex: number, file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      try {
        setStatusMessage(`Subiendo archivo para etapa ${stageIndex + 1}...`);
        const res = await fetch("/api/stage-media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Error subiendo media");
        setPropsByStyle((prev) => {
          const current = prev["what-happens-if"] as { stages?: WhatHappensIfStage[] };
          const stages = [...(current.stages || [])];
          if (stages[stageIndex]) {
            stages[stageIndex] = {
              ...stages[stageIndex],
              mediaUrl: data.mediaUrl,
              mediaType: data.mediaType,
            };
          }
          return {
            ...prev,
            "what-happens-if": {
              ...prev["what-happens-if"],
              stages,
            },
          };
        });
        setStatusMessage(`✅ Media cargada en etapa ${stageIndex + 1} (${data.mediaType}).`);
      } catch (err) {
        setStatusMessage(`Error media etapa: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePlanCartoonEpisode = async () => {
    setIsPlanningCartoon(true);
    setStatusMessage("Escribiendo episodio 2D con continuidad y votación A vs B...");
    try {
      const res = await fetch("/api/cartoon-episode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seriesConfig: {
            ...cartoonConfig,
            premise: prompt.trim() || cartoonConfig.premise,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error generando episodio");
      setPrompt(String(data.script || ""));
      setPropsByStyle((prev) => ({
        ...prev,
        "cartoon-series": {
          ...prev["cartoon-series"],
          title: `${data.dayBadge} · ${data.progressLabel}`,
          handle: data.handle,
          protagonistName: data.protagonistName,
          jerseyColor: data.jerseyColor,
          jerseyNumber: data.jerseyNumber,
          dayBadge: data.dayBadge,
          progressLabel: data.progressLabel,
          progressPercent: data.progressPercent,
          scenes: data.scenes,
          finalVote: data.finalVote,
          crowdShoutout: data.crowdShoutout,
          script: data.script,
        },
      }));
      setStatusMessage(
        `✅ Episodio de ${data.scenes?.length || 12} escenas listo (${data.usedAI ? "Gemini IA" : "Modo Clásico"}). Pulsa «Generar Voz y Vista Previa».`
      );
    } catch (err) {
      setStatusMessage(
        `Error en episodio Cartoon: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsPlanningCartoon(false);
    }
  };

  const handlePlanRobloxEpisode = async () => {
    setIsPlanningRoblox(true);
    setStatusMessage(
      `Planificando 15-18 escenas 3D de Roblox (${robloxSubgenre === "fantasy_powers" ? "Fantasía y Poderes" : "Terror y Reglas Extrañas"})...`
    );
    try {
      const res = await fetch("/api/roblox-episode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          subgenre: robloxSubgenre,
          targetDurationSec: durationMode === "manual" ? Math.min(58, Math.max(36, manualSeconds)) : 54,
        }),
      });
      const data = await parseApiJsonResponse<{
        ok: boolean;
        subgenre?: RobloxSubgenre;
        script?: string;
        scenes?: unknown[];
        showCounters?: boolean;
        durationInSeconds?: number;
      }>(res);
      setPrompt(String(data.script || ""));
      setPropsByStyle((prev) => ({
        ...prev,
        "roblox-story": {
          ...prev["roblox-story"],
          subgenre: data.subgenre || robloxSubgenre,
          scenes: data.scenes || [],
          showCounters: Boolean(data.showCounters),
          script: String(data.script || ""),
          durationInSeconds: Number(data.durationInSeconds) || 54,
        },
      }));
      setStatusMessage(
        `Historia 3D lista (${data.scenes?.length || 18} escenas, ${Number(data.durationInSeconds) || 54}s). Pulsa «Generar Voz y Vista Previa».`
      );
    } catch (err) {
      setStatusMessage(
        `Error en Roblox History: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsPlanningRoblox(false);
    }
  };

  const buildPreparePayload = () => ({
    styleId: selectedStyle,
    prompt,
    voice:
      selectedStyle === "roblox-story" && !voice.startsWith("en-")
        ? "en-US-AndrewMultilingualNeural"
        : voice,
    durationMode,
    manualSeconds: durationMode === "manual" ? manualSeconds : undefined,
    rate: "+8%",
    useAutoBroll,
    highContrast,
    watermark: watermarkConfig,
    contactName: chatContactName,
    avatarImage: chatAvatar || undefined,
    chatTheme,
    customProps:
      selectedStyle === "roblox-story"
        ? { ...propsByStyle[selectedStyle], subgenre: robloxSubgenre }
        : propsByStyle[selectedStyle],
    seriesConfig: cartoonConfig,
  });

  const handlePrepare = async () => {
    setIsPreparing(true);
    setStatusMessage(
      selectedStyle === "cartoon-series"
        ? "Sintetizando multi-voz por personaje con edge-tts..."
        : selectedStyle === "roblox-story"
        ? "Traduciendo historia al inglés y generando voz automática con edge-tts..."
        : "Generando voz en off neuronal con prosodia humana y sincronizando..."
    );

    try {
      const res = await fetch("/api/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPreparePayload()),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error al preparar el vídeo.");

      setPropsByStyle((prev) => ({
        ...prev,
        [selectedStyle]: data.props,
      }));
      setLastPreparedKey(
        `${selectedStyle}|${prompt}|${voice}|${robloxSubgenre}|${durationMode}|${
          durationMode === "manual" ? manualSeconds : "auto"
        }|${useAutoBroll}|${highContrast}`
      );
      setStatusMessage(
        `¡Voz lista (${data.voice})! ${data.wordCount} palabras · ${data.durationSec}s (100% audio + 1.5s finales). Ya puedes previsualizar o renderizar.`
      );
    } catch (err) {
      setStatusMessage(
        `Error: ${err instanceof Error ? err.message : "No se pudo generar el audio."}`
      );
    } finally {
      setIsPreparing(false);
    }
  };

  const handleSaveAIConfig = async () => {
    const updates: Record<string, string> = {};
    if (geminiApiKey.trim()) updates.geminiApiKey = geminiApiKey.trim();
    if (groqApiKey.trim()) updates.groqApiKey = groqApiKey.trim();
    if (Object.keys(updates).length === 0) return;
    try {
      const res = await fetch("/api/ai-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMessage(data.error || "Error guardando clave de IA.");
        return;
      }
      setGeminiApiKey("");
      setGroqApiKey("");
      setShowAIConfig(false);
      await loadSocialStatus();
      setStatusMessage("Clave de IA guardada en .env.local — Director IA activado.");
    } catch (err) {
      setStatusMessage(
        `Error guardando IA: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  const handleRenderMp4 = async () => {
    setIsRendering(true);
    setRenderProgress(0.05);
    setStatusMessage("Iniciando renderizado MP4 (1080x1920 @ 30fps) en /out...");

    const poller = window.setInterval(async () => {
      try {
        const stRes = await fetch("/api/render-status");
        if (stRes.ok) {
          const st = await stRes.json();
          if (st.inProgress) {
            setRenderProgress(st.progress || 0.1);
            setStatusMessage(st.message);
          }
        }
      } catch {
        // ignore poll glitch
      }
    }, 900);

    try {
      let propsToRender = activeProps;
      const currentKey = `${selectedStyle}|${prompt}|${voice}|${robloxSubgenre}|${durationMode}|${
        durationMode === "manual" ? manualSeconds : "auto"
      }|${useAutoBroll}|${highContrast}`;

      if (!propsToRender.audioFile || lastPreparedKey !== currentKey) {
        setStatusMessage("Generando voz en off y escenas antes de exportar el MP4...");
        const prepRes = await fetch("/api/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPreparePayload()),
        });
        const prepData = await prepRes.json();
        if (prepRes.ok && prepData.ok) {
          propsToRender = {
            ...prepData.props,
            watermark: watermarkConfig,
            highContrast,
            accentColor,
          };
          setLastPreparedKey(currentKey);
          setPropsByStyle((prev) => ({
            ...prev,
            [selectedStyle]: prepData.props,
          }));
        }
      }

      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleId: selectedStyle,
          compositionId: activeMeta.compositionId,
          props: propsToRender,
          prompt,
          autoPublish,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Falló el renderizado MP4.");

      setLastRenderedFile(data.filename);
      setRenderProgress(1);
      setStatusMessage(
        `✅ Exportado en /out: ${data.filename} (+ 3 portadas A/B .png y ${data.txtFilename})`
      );
      await loadOutputs();
    } catch (err) {
      setStatusMessage(
        `Error renderizando: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      window.clearInterval(poller);
      setIsRendering(false);
    }
  };

  const handleUploadCurrentToYouTube = async () => {
    const targetMp4 = lastRenderedFile || outputs[0]?.name;
    if (!targetMp4) {
      setStatusMessage("Renderiza un MP4 primero para poder subirlo a YouTube Shorts.");
      return;
    }
    setIsUploadingYt(true);
    setStatusMessage(`Subiendo ${targetMp4} a YouTube Shorts...`);
    try {
      const opt = socialCopy.options[0];
      const res = await fetch("/api/youtube/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mp4Filename: targetMp4,
          title: opt?.title || socialCopy.topic,
          description: `${opt?.combined || socialCopy.topic}\n\n${socialCopy.pinnedComment}`,
          tags: socialCopy.hashtags.map((h) => h.replace(/^#/, "")),
          privacyStatus: autoPublish.youtubePrivacy,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error subiendo a YouTube Shorts");
      const warnSuffix =
        Array.isArray(data.warnings) && data.warnings.length > 0
          ? ` ⚠️ ${data.warnings.join(" ")}`
          : "";
      setStatusMessage(`✅ Subido a YouTube Shorts: ${data.url}${warnSuffix}`);
    } catch (err) {
      setStatusMessage(
        `Error YouTube Shorts: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsUploadingYt(false);
    }
  };

  const whiStages = Array.isArray(propsByStyle["what-happens-if"]?.stages)
    ? (propsByStyle["what-happens-if"].stages as WhatHappensIfStage[])
    : [];

  return (
    <div
      className={`min-h-screen flex flex-col ${
        highContrast ? "bg-black text-white" : "bg-zinc-950 text-zinc-100"
      }`}
    >
      {/* Top Bar */}
      {/* Top Bar */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-400">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              Motion Studio 9:16
            </h1>
            <p className="text-xs text-zinc-400">
              1080×1920 · 30 fps · 12 Skills · Edge-TTS + Gemini IA + YouTube Shorts
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              className="accent-amber-400"
            />
            <span>Alto Contraste</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={useAutoBroll}
              onChange={(e) => setUseAutoBroll(e.target.checked)}
              className="accent-sky-400"
            />
            <span>Auto B-Roll</span>
          </label>
          <span className="text-xs px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300">
            Activo: <strong className="text-sky-400">{activeMeta.label}</strong>
          </span>
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="text-xs px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition cursor-pointer"
          >
            {showJson ? "Ocultar JSON" : "Ver Props JSON"}
          </button>
          <button
            type="button"
            onClick={() => setShowAIConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 transition cursor-pointer"
            title="Configurar IA Director (Gemini API)"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>IA Key</span>
          </button>
        </div>
      </header>

      {/* Main Studio Layout */}
      <main className="flex-1 max-w-[1480px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        {/* Left: Style Selector + Script Controls */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* 0. Tendencias de Hoy & URL Extractor */}
          <TrendsAndUrlBar
            selectedStyle={selectedStyle}
            onApplyScript={(nextScript, note) => {
              setPrompt(nextScript);
              setStatusMessage(note);
            }}
          />

          {/* 1. 12 Skills Grid */}
          {/* 1. 8 Styles Grid */}
          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                1. Selecciona un estilo ({STYLE_CATALOG.length} Skills)
              </h2>
              <span className="text-xs text-zinc-500">Clic para cambiar</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {STYLE_CATALOG.map((style) => {
                const Icon = ICON_BY_STYLE[style.id];
                const isActive = style.id === selectedStyle;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => handleSelectStyle(style.id)}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 ${isActive
                      ? "bg-sky-500/15 border-sky-400 shadow-lg shadow-sky-500/10"
                      : "bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon
                        className={`w-4 h-4 ${isActive ? "text-sky-400" : "text-zinc-400"}`}
                      />
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${style.language === "en"
                          ? "bg-amber-500/20 text-amber-300"
                          : isActive
                            ? "bg-sky-500/25 text-sky-300"
                            : "bg-zinc-800 text-zinc-400"
                          }`}
                      >
                        {style.badge}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white leading-tight mt-0.5">
                      {style.label}
                    </div>
                    <div className="text-[11px] text-zinc-400 line-clamp-2 leading-snug">
                      {style.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Prompt / Script / Voice / Skill Planners */}
          {/* 2. Prompt / Script + Voice */}
          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                2. Tema, datos o guion
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <Mic className="w-4 h-4 text-zinc-400" />
                <select
                  value={
                    selectedStyle === "roblox-story" && !voice.startsWith("en-")
                      ? "en-US-AndrewMultilingualNeural"
                      : voice
                  }
                  onChange={(e) => setVoice(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200"
                >
                  {selectedStyle !== "roblox-story" && (
                    <>
                      <option value="es-ES-AlvaroNeural">🇪🇸 Álvaro · Hombre</option>
                      <option value="es-ES-XimenaNeural">🇪🇸 Ximena · Mujer</option>
                      <option value="es-ES-ElviraNeural">🇪🇸 Elvira · Mujer</option>
                      <option value="es-MX-JorgeNeural">🇲🇽 Jorge · Latam</option>
                      <option value="es-MX-DaliaNeural">🇲🇽 Dalia · Latam</option>
                      <option value="pt-BR-AntonioNeural">🇧🇷 Antônio · PT</option>
                      <option value="pt-BR-FranciscaNeural">🇧🇷 Francisca · PT</option>
                    </>
                  )}
                  <option value="en-US-AndrewMultilingualNeural">🇺🇸 Andrew (EN)</option>
                  <option value="en-US-AvaMultilingualNeural">🇺🇸 Ava (EN Female)</option>
                  <option value="en-US-BrianNeural">🇺🇸 Brian (EN Deep)</option>
                </select>
              </div>
            </div>

            {/* Duration control */}
            {/* 2b. Control libre de duración */}
            <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
              {selectedStyle === "roblox-story" && (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                      Subgénero Roblox History
                    </span>
                    <button
                      type="button"
                      disabled={isPlanningRoblox || isPreparing || isRendering}
                      onClick={handlePlanRobloxEpisode}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-zinc-950 font-bold text-[11px] cursor-pointer"
                    >
                      {isPlanningRoblox ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {isPlanningRoblox ? "Planificando..." : "Planificar 15-18 Escenas 3D (Gemini)"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      ["fantasy_powers", "Fantasía y Poderes"],
                      ["creepy_rules", "Terror y Reglas Extrañas"],
                    ] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={robloxSubgenre === id}
                        onClick={() => setRobloxSubgenre(id)}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                          robloxSubgenre === id
                            ? "border-violet-400 bg-violet-500/15 text-violet-200"
                            : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  <Clock className="w-4 h-4 text-sky-400" />
                  <span>3. Control de duración</span>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={durationMode === "auto"}
                    onChange={(e) => setDurationMode(e.target.checked ? "auto" : "manual")}
                    className="w-4 h-4 accent-sky-500 cursor-pointer"
                  />
                  <span>
                    {selectedStyle === "roblox-story"
                      ? "Automático (Short de hasta 58s)"
                      : "Automático (100% audio + 1.5s)"}
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <span className="font-semibold">Segundos:</span>
                  <input
                    type="number"
                    min={selectedStyle === "roblox-story" ? 36 : 5}
                    max={selectedStyle === "roblox-story" ? 58 : 300}
                    value={manualSeconds}
                    onFocus={() => setDurationMode("manual")}
                    onChange={(e) => {
                      const raw = parseInt(e.target.value, 10);
                      const minSeconds = selectedStyle === "roblox-story" ? 36 : 5;
                      const maxSeconds = selectedStyle === "roblox-story" ? 58 : 300;
                      setManualSeconds(
                        Number.isNaN(raw)
                          ? selectedStyle === "roblox-story"
                            ? 36
                            : 30
                          : Math.max(minSeconds, Math.min(maxSeconds, raw))
                      );
                      setDurationMode("manual");
                    }}
                    className="w-20 rounded-lg px-2.5 py-1 text-xs font-mono bg-zinc-900 border border-zinc-700 text-white"
                  />
                </label>
                {(selectedStyle === "roblox-story" ? [36, 45, 54, 58] : [15, 30, 45, 60, 90]).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setManualSeconds(sec);
                      setDurationMode("manual");
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                      durationMode === "manual" && manualSeconds === sec
                        ? "bg-sky-500/20 border-sky-400 text-sky-300"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Script textarea + Generate Idea + Enhance */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    Idea corta, tema POV o guion completo
                  </span>
                  {verifiedHookInfo?.verified && (
                    <span
                      title={`Arquetipo: ${verifiedHookInfo.archetype}${
                        verifiedHookInfo.estimatedSec ? ` · ${verifiedHookInfo.estimatedSec}s` : ""
                      }`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold"
                    >
                      ✓ Gancho único verificado
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateIdea}
                    disabled={isGeneratingIdea || isEnhancing || isPreparing || isRendering}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 disabled:opacity-50 text-sky-200 font-semibold text-xs transition cursor-pointer shrink-0"
                  >
                    {isGeneratingIdea ? "Generando..." : "🎲 Generar Idea"}
                  </button>
                  <button
                    type="button"
                    onClick={handleEnhanceScript}
                    disabled={isEnhancing || isPreparing || isRendering}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 disabled:opacity-50 text-amber-200 font-semibold text-xs transition cursor-pointer shrink-0"
                  >
                    {isEnhancing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {isEnhancing ? "Redactando..." : "Mejorar / Redactar Guion"}
                  </button>
                </div>
              </div>
              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (verifiedHookInfo) setVerifiedHookInfo(null);
                }}
                rows={4}
                placeholder="Escribe aquí una idea de 1 línea o el guion del vídeo..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-sky-500 focus:outline-none rounded-xl p-4 text-sm text-zinc-100 placeholder:text-zinc-600 resize-y"
              />
              <RetentionMeter report={retentionReport} />
            </div>

            {/* BLOCK 3 UI: WHAT HAPPENS IF STAGE PLANNER & MEDIA UPLOAD */}
            {selectedStyle === "what-happens-if" && (
              <div className="bg-zinc-950 border border-rose-500/35 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
                    <Flame className="w-4 h-4" />
                    <span>Etapas POV & Prompts 9:16 (Gemini + Perchance/Creen AI)</span>
                  </div>
                  <button
                    type="button"
                    onClick={handlePlanWhatHappensIf}
                    disabled={isPlanningWhi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-zinc-950 font-bold text-xs cursor-pointer"
                  >
                    {isPlanningWhi ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Planificar Etapas POV (Gemini)
                  </button>
                </div>

                <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {whiStages.map((st, idx) => (
                    <div
                      key={st.id || idx}
                      className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          Etapa {idx + 1} · <span className="text-amber-300">{st.timeLabel}</span> ·
                          Peligro {st.dangerLevel}%
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(`whi-${idx}`, st.imagePrompt)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 font-semibold cursor-pointer"
                          >
                            {copiedOptionId === `whi-${idx}` ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            Copiar prompt
                          </button>
                          <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>{st.mediaUrl ? "Cambiar Foto/Clip" : "Subir Foto/MP4"}</span>
                            <input
                              type="file"
                              accept="image/*,video/mp4,video/webm"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadStageMedia(idx, f);
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                      <div className="text-zinc-300">{st.narration}</div>
                      <div className="text-[11px] font-mono text-zinc-400 bg-zinc-950 rounded p-2">
                        {st.imagePrompt}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BLOCK 4 UI: CARTOON SERIES CONTINUITY CONFIG & EPISODE PLANNER */}
            {selectedStyle === "cartoon-series" && (
              <div className="bg-zinc-950 border border-amber-500/35 rounded-xl p-4 flex flex-col gap-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-amber-300">
                    <Clapperboard className="w-4 h-4" />
                    <span>Continuidad Cartoon Series 2D (Multi-Voz)</span>
                  </div>
                  <button
                    type="button"
                    onClick={handlePlanCartoonEpisode}
                    disabled={isPlanningCartoon}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold cursor-pointer"
                  >
                    {isPlanningCartoon ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Generar Episodio 2D (Gemini)
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={cartoonConfig.handle || "@elmurodelfilial"}
                    onChange={(e) =>
                      setCartoonConfig((c) => ({ ...c, handle: e.target.value }))
                    }
                    placeholder="@handle"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="text"
                    value={cartoonConfig.protagonistName}
                    onChange={(e) =>
                      setCartoonConfig((c) => ({ ...c, protagonistName: e.target.value }))
                    }
                    placeholder="Protagonista"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="text"
                    value={cartoonConfig.dayBadge}
                    onChange={(e) => setCartoonConfig((c) => ({ ...c, dayBadge: e.target.value }))}
                    placeholder="DÍA 1"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={cartoonConfig.progressLabel}
                    onChange={(e) =>
                      setCartoonConfig((c) => ({ ...c, progressLabel: e.target.value }))
                    }
                    placeholder="Meta (PRIMER EQUIPO)"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100 sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={cartoonConfig.jerseyNumber}
                    onChange={(e) =>
                      setCartoonConfig((c) => ({ ...c, jerseyNumber: e.target.value }))
                    }
                    placeholder="Dorsal (13)"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={cartoonConfig.progressPercent}
                      onChange={(e) =>
                        setCartoonConfig((c) => ({
                          ...c,
                          progressPercent: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-16 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-zinc-100"
                    />
                    <span className="text-zinc-400">%</span>
                    <input
                      type="color"
                      value={cartoonConfig.jerseyColor}
                      onChange={(e) =>
                        setCartoonConfig((c) => ({ ...c, jerseyColor: e.target.value }))
                      }
                      className="w-8 h-7 rounded bg-zinc-900 border border-zinc-700 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={cartoonConfig.yesterdayWinner}
                    onChange={(e) =>
                      setCartoonConfig((c) => ({ ...c, yesterdayWinner: e.target.value }))
                    }
                    placeholder="Ganador votación de ayer..."
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="text"
                    value={cartoonConfig.premise}
                    onChange={(e) => setCartoonConfig((c) => ({ ...c, premise: e.target.value }))}
                    placeholder="Premisa de hoy..."
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                </div>
              </div>
            )}

            {/* Main Prepare + Render Buttons */}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handlePrepare}
                disabled={isPreparing || isRendering || isEnhancing}
                className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-zinc-950 font-bold text-sm transition cursor-pointer"
              >
                {isPreparing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                {isPreparing ? "Generando voz y escenas..." : "Generar Voz y Vista Previa"}
              </button>

              <button
                type="button"
                onClick={handleRenderMp4}
                disabled={isRendering || isPreparing || isEnhancing}
                className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-bold text-sm transition cursor-pointer"
              >
                {isRendering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {isRendering
                  ? `Renderizando ${Math.round(renderProgress * 100)}%`
                  : "Renderizar MP4"}
              </button>
            </div>

            {/* Status & Progress Bar */}
            <div className="bg-zinc-950 border border-zinc-800/90 rounded-xl px-4 py-3 text-xs text-zinc-300 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span>{statusMessage}</span>
                {activeProps.audioFile ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Audio sincronizado
                  </span>
                ) : null}
              </div>
              {isRendering && (
                <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${Math.max(5, Math.round(renderProgress * 100))}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* 4. Brand Kits & Watermark */}
          <BrandKitPanel
            brandKits={brandKits}
            activeKitId={activeKitId}
            onSelectKit={handleSelectKit}
            onSaveNewKit={handleSaveNewKit}
            onDeleteKit={handleDeleteKit}
            watermark={watermarkConfig}
            onChangeWatermark={handleChangeWatermark}
            accentColor={accentColor}
            onChangeAccentColor={handleChangeAccentColor}
            selectedStyle={selectedStyle}
            chatContactName={chatContactName}
            onChangeChatContactName={setChatContactName}
            chatTheme={chatTheme}
            onChangeChatTheme={setChatTheme}
            chatAvatar={chatAvatar}
            onUploadChatAvatar={setChatAvatar}
          />

          {/* Optional Props JSON View */}
          {showJson && (
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4">
              <div className="text-xs font-semibold text-zinc-400 mb-2">
                Props activas ({activeMeta.compositionId})
              </div>
              <pre className="text-[11px] bg-zinc-950 border border-zinc-800 rounded-xl p-3 overflow-auto max-h-60 text-sky-200">
                {JSON.stringify(activeProps, null, 2)}
              </pre>
            </div>
          )}
        </section>

          {/* Rendered Outputs in /out */}
        {/* Right Column: Real-Time Player + Safe Zones + Copy Blocks + Pinned Comment + YT Upload */}
        <section className="lg:col-span-5 flex flex-col items-center gap-4">
          <div className="w-full max-w-[410px] bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Vista previa · {durationInSeconds}s
              </span>
              <button
                type="button"
                onClick={() => setShowSafeZones((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  showSafeZones
                    ? "bg-rose-500/20 border-rose-400 text-rose-200"
                    : "bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-white"
                }`}
              >
                {showSafeZones ? <Eye className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
                Zonas Seguras (TikTok / Reels / Shorts)
              </button>
            </div>

            <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-zinc-800">
              <Player
                key={`${selectedStyle}-${String(activeProps.audioFile || "default")}-${durationInFrames}`}
                component={activeComponent}
                inputProps={activeProps}
                durationInFrames={durationInFrames}
                compositionWidth={1080}
                compositionHeight={1920}
                fps={30}
                numberOfSharedAudioTags={10}
                controls
                loop
                style={{
                  width: "100%",
                  height: "100%",
                }}
              />
              {showSafeZones && <SafeZonesOverlay />}
            </div>

            {/* Quick Upload to YouTube Shorts under player */}
            <div className="mt-3 flex items-center gap-2">
              <select
                aria-label="Privacidad de YouTube Shorts"
                value={autoPublish.youtubePrivacy}
                onChange={(e) =>
                  setAutoPublish((prev) => ({
                    ...prev,
                    youtubePrivacy: e.target.value as AutoPublishConfig["youtubePrivacy"],
                  }))
                }
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2.5 text-xs text-zinc-200 shrink-0"
              >
                <option value="unlisted">Oculto</option>
                <option value="public">Público</option>
                <option value="private">Privado</option>
              </select>
              <button
                type="button"
                onClick={handleUploadCurrentToYouTube}
                disabled={isUploadingYt || isRendering}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600/90 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs transition cursor-pointer"
              >
                {isUploadingYt ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <TvMinimalPlay className="w-4 h-4" />
                )}
                {isUploadingYt ? "Subiendo a YouTube Shorts..." : "Subir a YouTube Shorts"}
              </button>
            </div>
          </div>

          {/* 3 Ready-to-Copy Viral Titles + Hashtags under the Player */}
          {/* 3 Complete Copy Blocks + Pinned Comment under Player */}
          <div className="w-full max-w-[410px] bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 shadow-xl flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Títulos virales + Hashtags
              </span>
              <span
                className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-sky-300 truncate max-w-[180px]"
                title={socialCopy.topic}
              >
                {socialCopy.topic}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {socialCopy.options.map((opt) => {
                const key = `opt-${opt.id}`;
                const isCopied = copiedOptionId === key;
                return (
                  <div
                    key={opt.id}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-amber-300">
                        Opción {opt.id} · {opt.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(key, opt.combined)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer shrink-0 ${isCopied
                          ? "bg-emerald-500/20 border border-emerald-400/50 text-emerald-300"
                          : "bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200"
                          }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            ¡Copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copiar todo
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-xs text-zinc-200 whitespace-pre-wrap break-words font-sans leading-relaxed m-0">
                      <strong className="text-white font-semibold">{opt.title}</strong>
                      {"\n"}
                      <span className="text-sky-300/90 text-[11px]">{opt.hashtagsText}</span>
                    </pre>
                  </div>
                );
              })}

              {/* Strategic Pinned Comment */}
              <div className="bg-zinc-950 border border-emerald-500/35 rounded-xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-emerald-300">
                    💬 Comentario Fijado Estratégico
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard("pinned", socialCopy.pinnedComment)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer shrink-0 ${
                      copiedOptionId === "pinned"
                        ? "bg-emerald-500/20 border border-emerald-400/50 text-emerald-300"
                        : "bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200"
                    }`}
                  >
                    {copiedOptionId === "pinned" ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        ¡Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copiar todo
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-zinc-200 leading-relaxed m-0">
                  {socialCopy.pinnedComment}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Tabs: Visual Library /out, Batch Production, Autopublish & APIs, Scheduler */}
      <StudioTabsPanel
        outputs={outputs}
        onRefreshOutputs={loadOutputs}
        onLoadScriptIntoEditor={(script, styleId) => {
          if (styleId) setSelectedStyle(styleId);
          setPrompt(script);
          setStatusMessage("Guion cargado desde /out al editor.");
        }}
        selectedStyle={selectedStyle}
        voice={voice}
        useAutoBroll={useAutoBroll}
        highContrast={highContrast}
        watermark={watermarkConfig}
        autoPublish={autoPublish}
        onChangeAutoPublish={setAutoPublish}
        socialStatus={socialStatus}
        onRefreshSocialStatus={loadSocialStatus}
        scheduledJobs={scheduledJobs}
        onRefreshSchedule={loadSchedule}
        isBusy={isPreparing || isRendering || isEnhancing}
        onStatusUpdate={setStatusMessage}
        onCloneCurrentMultilang={async () => {
          setStatusMessage("Clonando versión EN y PT...");
        }}
      />

      {/* Modal: Configurar IA Director */}
      {/* Modal: Configurar IA Director (Gemini API) */}
      {showAIConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowAIConfig(false)}
        >
          <div
            className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-400" />
                Configurar IA Director (Gemini API)
              </h3>
              <button
                type="button"
                onClick={() => setShowAIConfig(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-400 mb-4">
              Pega tu clave gratuita de{" "}
              <a
                href="https://aistudio.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:underline"
              >
                Google AI Studio
              </a>
              . Se guarda solo en <code className="text-zinc-300">.env.local</code>.
            </p>

            <div className="space-y-3 mb-6">
              <div>
                <label className="block text-xs font-bold text-zinc-200 mb-1">
                  GEMINI_API_KEY
                </label>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-200 mb-1">
                  GROQ_API_KEY (opcional)
                </label>
                <input
                  type="password"
                  value={groqApiKey}
                  onChange={(e) => setGroqApiKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleSaveAIConfig}
                disabled={!geminiApiKey.trim() && !groqApiKey.trim()}
                className="flex-1 px-4 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-zinc-950 font-bold cursor-pointer"
              >
                Guardar Clave IA
              </button>
              <button
                type="button"
                onClick={() => setShowAIConfig(false)}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
