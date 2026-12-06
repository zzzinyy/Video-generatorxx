import React, { useState } from "react";
import {
  CalendarClock,
  Check,
  Copy,
  Download,
  Globe2,
  Images,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Settings,
  Trash2,
  TvMinimalPlay,
} from "lucide-react";
import { STYLE_CATALOG } from "../../src/presets/defaultProps";
import { StyleId, WatermarkConfig } from "../../src/types/video";
import { parseApiJsonResponse } from "../utils/api";

export interface OutputFileItem {
  name: string;
  url: string;
  pngUrl?: string;
  txtUrl?: string;
  coverVariants?: string[];
  carouselSlides?: string[];
  styleId?: StyleId;
  script?: string;
  topic?: string;
  primaryTitle?: string;
  primaryCaption?: string;
  socialOptions?: Array<{ id?: number; label?: string; title: string; hashtagsText?: string; combined: string }>;
  pinnedComment?: string;
  hashtags?: string[];
  sizeMb: number;
  createdAt: string;
}

export interface SocialAccountStatus {
  youtube: { hasClient: boolean; connected: boolean; clientIdMasked: string };
  instagram: { connected: boolean; businessIdMasked: string };
  tiktok: { hasClient: boolean; connected: boolean; clientKeyMasked: string };
  publicBaseUrl: string;
}

export interface AutoPublishConfig {
  youtube: boolean;
  instagram: boolean;
  tiktok: boolean;
  youtubePrivacy: "public" | "unlisted" | "private";
  tiktokMode: "direct" | "inbox";
}

export interface ScheduledJob {
  id: string;
  mp4Filename: string;
  title: string;
  platforms: Array<"youtube" | "instagram" | "tiktok">;
  scheduledAtIso: string;
  status: string;
  lastMessage?: string;
}

interface StudioTabsPanelProps {
  outputs: OutputFileItem[];
  onRefreshOutputs: () => Promise<void>;
  onLoadScriptIntoEditor: (script: string, styleId?: StyleId) => void;
  selectedStyle: StyleId;
  voice: string;
  useAutoBroll: boolean;
  highContrast: boolean;
  watermark: WatermarkConfig;
  autoPublish: AutoPublishConfig;
  onChangeAutoPublish: (next: AutoPublishConfig) => void;
  socialStatus: SocialAccountStatus | null;
  onRefreshSocialStatus: () => Promise<void>;
  scheduledJobs: ScheduledJob[];
  onRefreshSchedule: () => Promise<void>;
  isBusy: boolean;
  onStatusUpdate: (msg: string) => void;
  onCloneCurrentMultilang: () => Promise<void>;
}

const PEAK_TIMES = ["14:30", "19:00", "21:30"];

export const StudioTabsPanel: React.FC<StudioTabsPanelProps> = ({
  outputs,
  onRefreshOutputs,
  onLoadScriptIntoEditor,
  selectedStyle,
  voice,
  useAutoBroll,
  highContrast,
  watermark,
  autoPublish,
  onChangeAutoPublish,
  socialStatus,
  onRefreshSocialStatus,
  scheduledJobs,
  onRefreshSchedule,
  isBusy,
  onStatusUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<"library" | "batch" | "social" | "scheduler">("library");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [batchIdeasText, setBatchIdeasText] = useState(
    "Subida de impuestos a los coches eléctricos\nNuevas cuotas de autónomos en España\nCómo ahorrar en la factura de la luz"
  );
  const [batchStyle, setBatchStyle] = useState<StyleId>(selectedStyle);
  const [batchExportCarousel, setBatchExportCarousel] = useState(false);
  const [batchRunning, setBatchRunning] = useState(false);
  const [isFillingBatch, setIsFillingBatch] = useState(false);
  const [batchVerifiedHook, setBatchVerifiedHook] = useState(false);
  const [batchProgressMsg, setBatchProgressMsg] = useState("");
  const [batchProgressPct, setBatchProgressPct] = useState(0);

  // API Settings state saved into .env.local
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [ytClientId, setYtClientId] = useState("");
  const [ytClientSecret, setYtClientSecret] = useState("");
  const [igBusinessId, setIgBusinessId] = useState("");
  const [igAccessToken, setIgAccessToken] = useState("");
  const [ttClientKey, setTtClientKey] = useState("");
  const [ttClientSecret, setTtClientSecret] = useState("");
  const [publicBaseUrl, setPublicBaseUrl] = useState("");

  // IA settings (Director Inteligente por IA)
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [groqApiKey, setGroqApiKey] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);

  // Scheduler form state
  const [schedFile, setSchedFile] = useState("");
  const [schedDate, setSchedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [schedTime, setSchedTime] = useState("19:00");
  const [schedPlatforms, setSchedPlatforms] = useState<Array<"youtube" | "instagram" | "tiktok">>(["youtube"]);

  // Cloning / Publishing spinner per file
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((c) => (c === key ? null : c)), 1800);
    } catch {
      onStatusUpdate("No se pudo copiar al portapapeles.");
    }
  };

  const handleFillBatchIdeas = async () => {
    setIsFillingBatch(true);
    setBatchVerifiedHook(false);
    onStatusUpdate("Generando 5 ideas distintas rotando 5 categorías con Gemini 2.5 Flash...");
    try {
      const res = await fetch("/api/generate-idea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 5, styleId: batchStyle }),
      });
      const data = await parseApiJsonResponse<{
        ok: boolean;
        ideas?: string[];
        usedAI?: boolean;
      }>(res);
      if (!Array.isArray(data.ideas) || data.ideas.length === 0) {
        throw new Error("El servidor no devolvió ideas válidas.");
      }
      setBatchIdeasText(data.ideas.join("\n"));
      setBatchVerifiedHook(true);
      onStatusUpdate(
        `Lote rellenado con 5 ideas únicas (${data.usedAI ? "Gemini 2.5 Flash" : "Modo curado"}).`
      );
    } catch (err) {
      onStatusUpdate(`Error rellenando lote: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsFillingBatch(false);
    }
  };

  const handleRunBatch = async () => {
    const ideas = batchIdeasText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (ideas.length === 0) return;
    setBatchRunning(true);
    setBatchProgressPct(5);
    setBatchProgressMsg(`Procesando vídeo 1 de ${ideas.length}...`);
    onStatusUpdate(`Iniciando Producción en Lote (${ideas.length} vídeos)...`);

    const poller = window.setInterval(async () => {
      try {
        const stRes = await fetch("/api/render-status");
        if (stRes.ok) {
          const st = await stRes.json();
          if (st.inProgress) {
            setBatchProgressPct(Math.round((Number(st.progress) || 0.05) * 100));
            if (st.message) {
              setBatchProgressMsg(st.message);
              onStatusUpdate(st.message);
            }
          }
        }
      } catch {
        // ignore poll glitch
      }
    }, 900);

    try {
      const res = await fetch("/api/batch-render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideas,
          styleId: batchStyle,
          voice,
          useAutoBroll,
          highContrast,
          watermark,
          exportCarousel: batchExportCarousel,
          autoPublish,
        }),
      });
      const data = await parseApiJsonResponse<{ ok: boolean; count?: number }>(res);
      setBatchProgressPct(100);
      setBatchVerifiedHook(true);
      setBatchProgressMsg(`Lote terminado: ${data.count} vídeos renderizados en /out.`);
      onStatusUpdate(`✅ Lote terminado: ${data.count} vídeos renderizados en /out.`);
      await onRefreshOutputs();
      setActiveTab("library");
    } catch (err) {
      onStatusUpdate(`Error en lote: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      window.clearInterval(poller);
      setBatchRunning(false);
    }
  };

  const handleSaveCreds = async () => {
    const payload: Record<string, string> = {};
    if (ytClientId.trim()) payload.YOUTUBE_CLIENT_ID = ytClientId.trim();
    if (ytClientSecret.trim()) payload.YOUTUBE_CLIENT_SECRET = ytClientSecret.trim();
    if (igBusinessId.trim()) payload.INSTAGRAM_BUSINESS_ID = igBusinessId.trim();
    if (igAccessToken.trim()) payload.INSTAGRAM_ACCESS_TOKEN = igAccessToken.trim();
    if (ttClientKey.trim()) payload.TIKTOK_CLIENT_KEY = ttClientKey.trim();
    if (ttClientSecret.trim()) payload.TIKTOK_CLIENT_SECRET = ttClientSecret.trim();
    if (publicBaseUrl.trim()) payload.PUBLIC_BASE_URL = publicBaseUrl.trim();

    try {
      const res = await fetch("/api/social/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error guardando credenciales.");
      await onRefreshSocialStatus();
      onStatusUpdate("🔐 Credenciales guardadas de forma segura en .env.local");
    } catch (err) {
      onStatusUpdate(`Error guardando APIs: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleSaveAIConfig = async () => {
    const updates: Record<string, string> = {};
    if (geminiApiKey.trim()) updates.geminiApiKey = geminiApiKey.trim();
    if (groqApiKey.trim()) updates.groqApiKey = groqApiKey.trim();
    if (Object.keys(updates).length === 0) {
      onStatusUpdate("No se proporcionó ninguna clave de IA.");
      return;
    }
    try {
      const res = await fetch("/api/ai-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error guardando clave de IA.");
      await onRefreshSocialStatus();
      setGeminiApiKey("");
      setGroqApiKey("");
      onStatusUpdate("🔑 Clave de IA guardada en .env.local — Director Inteligente activado.");
    } catch (err) {
      onStatusUpdate(`Error guardando IA: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleOAuthConnect = async (network: "youtube" | "tiktok") => {
    try {
      const res = await fetch(`/api/${network}/auth-url`);
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `Error iniciando OAuth de ${network}`);
      window.open(data.url, "_blank", "noopener,noreferrer");
      onStatusUpdate(`Abierta ventana de autorización para ${network.toUpperCase()}.`);
    } catch (err) {
      onStatusUpdate(`OAuth ${network}: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handlePublishItem = async (
    file: OutputFileItem,
    network: "youtube" | "instagram" | "tiktok"
  ) => {
    setBusyActionKey(`${file.name}-${network}`);
    onStatusUpdate(`Publicando ${file.name} en ${network.toUpperCase()}...`);
    try {
      const title = file.primaryTitle || file.topic || file.name.replace(/\.mp4$/i, "");
      const caption = file.primaryCaption || `${title}\n${(file.hashtags || ["#Shorts"]).join(" ")}`;
      const body =
        network === "youtube"
          ? {
              mp4Filename: file.name,
              title,
              description: `${caption}\n\n${file.pinnedComment || ""}`,
              tags: (file.hashtags || []).map((h) => h.replace(/^#/, "")),
              privacyStatus: autoPublish.youtubePrivacy,
            }
          : network === "instagram"
          ? {
              mp4Filename: file.name,
              caption,
              carouselPngUrls: file.carouselSlides,
            }
          : {
              mp4Filename: file.name,
              title,
              mode: autoPublish.tiktokMode,
            };

      const endpoint = network === "youtube" ? "/api/youtube/upload" : `/api/publish/${network}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `Error publicando en ${network}`);
      const warnSuffix =
        Array.isArray(data.warnings) && data.warnings.length > 0
          ? ` ⚠️ ${data.warnings.join(" ")}`
          : "";
      onStatusUpdate(
        `✅ Publicado en ${network.toUpperCase()}: ${data.url || data.id || data.publishId}${warnSuffix}`
      );
    } catch (err) {
      onStatusUpdate(`Error ${network}: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusyActionKey(null);
    }
  };

  const handleCloneFile = async (file: OutputFileItem) => {
    setBusyActionKey(`${file.name}-clone`);
    onStatusUpdate(`🌍 Clonando ${file.name} al Inglés y Portugués...`);
    try {
      const res = await fetch("/api/clone-multilang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mp4Filename: file.name }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error clonando vídeo.");
      onStatusUpdate(`✅ Versiones internacionales EN y PT creadas en /out`);
      await onRefreshOutputs();
    } catch (err) {
      onStatusUpdate(`Error clonando: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusyActionKey(null);
    }
  };

  const handleEnqueueSchedule = async () => {
    const targetName = schedFile || outputs[0]?.name;
    if (!targetName || schedPlatforms.length === 0) return;
    const item = outputs.find((o) => o.name === targetName);
    const scheduledAtIso = new Date(`${schedDate}T${schedTime}:00`).toISOString();
    try {
      const res = await fetch("/api/scheduler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mp4Filename: targetName,
          title: item?.primaryTitle || item?.topic || targetName,
          description: item?.primaryCaption || "",
          tags: (item?.hashtags || []).map((h) => h.replace(/^#/, "")),
          platforms: schedPlatforms,
          scheduledAtIso,
          youtubePrivacy: autoPublish.youtubePrivacy,
          tiktokMode: autoPublish.tiktokMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error programando publicación.");
      await onRefreshSchedule();
      onStatusUpdate(`📅 Programado ${targetName} para ${schedDate} a las ${schedTime}`);
    } catch (err) {
      onStatusUpdate(`Error calendario: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <section className="max-w-[1480px] w-full mx-auto px-6 pb-10">
      <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-5">
        {/* Tabs Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "library", label: `Biblioteca Visual /out (${outputs.length})`, icon: Images },
              { id: "batch", label: "Producción en Lote (Batch)", icon: Layers },
              { id: "social", label: "Publicación Automática & APIs", icon: Send },
              { id: "scheduler", label: `Calendario / Cola (${scheduledJobs.length})`, icon: CalendarClock },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-sky-500 text-zinc-950"
                      : "bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRefreshOutputs}
            className="text-xs text-sky-400 hover:underline cursor-pointer"
          >
            Actualizar galería
          </button>
        </div>

        {/* TAB 1: VISUAL LIBRARY OF /out */}
        {activeTab === "library" && (
          <div>
            {outputs.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">
                Todavía no hay vídeos renderizados en <code>/out</code>. Pulsa «Renderizar MP4» para crear tu primer vídeo con sus 3 portadas A/B y textos listos para publicar.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {outputs.map((file) => (
                  <div
                    key={file.name}
                    className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex gap-3">
                      {file.pngUrl ? (
                        <img
                          src={file.pngUrl}
                          alt={file.name}
                          className="w-20 h-36 object-cover rounded-xl border border-zinc-700 shrink-0 bg-zinc-900"
                        />
                      ) : (
                        <div className="w-20 h-36 rounded-xl border border-zinc-800 bg-zinc-900 flex items-center justify-center shrink-0">
                          <Play className="w-6 h-6 text-zinc-600" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-bold text-white truncate" title={file.name}>
                            {file.primaryTitle || file.name}
                          </div>
                          <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                            {file.name} · {file.sizeMb} MB
                          </div>
                          {file.styleId && (
                            <span className="inline-block mt-1.5 text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30 font-semibold">
                              {file.styleId}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <a
                            href={file.url}
                            download={file.name}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px]"
                          >
                            <Download className="w-3 h-3" /> MP4
                          </a>
                          {file.txtUrl && (
                            <a
                              href={file.txtUrl}
                              download={file.name.replace(/\.mp4$/i, ".txt")}
                              className="px-2 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-semibold text-[11px]"
                            >
                              TXT
                            </a>
                          )}
                          {(file.coverVariants && file.coverVariants.length > 0
                            ? file.coverVariants
                            : file.pngUrl
                            ? [file.pngUrl]
                            : []
                          ).map((covUrl, idx) => (
                            <a
                              key={covUrl}
                              href={covUrl}
                              target="_blank"
                              rel="noreferrer"
                              download
                              className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold text-[11px]"
                            >
                              PNG {["A", "B", "C"][idx] || idx + 1}
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>

                    {file.carouselSlides && file.carouselSlides.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-300 bg-zinc-900/70 rounded-lg px-2.5 py-1.5">
                        <span className="font-semibold text-amber-300">Carrusel ({file.carouselSlides.length}):</span>
                        {file.carouselSlides.map((sUrl, sIdx) => (
                          <a
                            key={sUrl}
                            href={sUrl}
                            download
                            className="underline text-sky-300 hover:text-sky-200"
                          >
                            #{sIdx + 1}
                          </a>
                        ))}
                      </div>
                    )}

                    {(file.socialOptions?.length || file.pinnedComment) && (
                      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-2.5 flex flex-col gap-1.5 text-[11px]">
                        {(file.socialOptions || []).slice(0, 3).map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center justify-between gap-2">
                            <span className="text-zinc-300 truncate" title={opt.combined}>
                              <strong className="text-amber-300">Op.{opt.id ?? oIdx + 1}:</strong> {opt.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyText(`opt-${file.name}-${oIdx}`, opt.combined)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 font-semibold shrink-0 cursor-pointer"
                            >
                              {copiedId === `opt-${file.name}-${oIdx}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              Copiar todo
                            </button>
                          </div>
                        ))}
                        {file.pinnedComment && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/70">
                            <span className="text-zinc-400 truncate" title={file.pinnedComment}>
                              <strong className="text-emerald-300">💬 Fijado:</strong> {file.pinnedComment}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyText(`pin-${file.name}`, file.pinnedComment!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 font-semibold shrink-0 cursor-pointer"
                            >
                              {copiedId === `pin-${file.name}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              Copiar todo
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-800/80">
                      {file.script && (
                        <button
                          type="button"
                          onClick={() => onLoadScriptIntoEditor(file.script!, file.styleId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Cargar guion
                        </button>
                      )}
                      {(file.primaryCaption || file.primaryTitle) && (
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `cap-${file.name}`,
                              file.primaryCaption || file.primaryTitle || file.name
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold cursor-pointer"
                        >
                          {copiedId === `cap-${file.name}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Copiar todo
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy || busyActionKey !== null}
                        onClick={() => handleCloneFile(file)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-[11px] font-semibold cursor-pointer"
                      >
                        {busyActionKey === `${file.name}-clone` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Globe2 className="w-3 h-3" />
                        )}
                        Clonar EN + PT
                      </button>

                      {/* Direct Publish Buttons */}
                      <button
                        type="button"
                        disabled={busyActionKey !== null}
                        onClick={() => handlePublishItem(file, "youtube")}
                        className="px-2.5 py-1 rounded-lg bg-red-600/25 hover:bg-red-600/40 border border-red-500/40 text-red-200 text-[11px] font-bold cursor-pointer"
                      >
                        {busyActionKey === `${file.name}-youtube` ? "Subiendo..." : "Subir a YouTube Shorts"}
                      </button>
                      <button
                        type="button"
                        disabled={busyActionKey !== null}
                        onClick={() => handlePublishItem(file, "instagram")}
                        className="px-2 py-1 rounded-lg bg-pink-600/25 hover:bg-pink-600/40 border border-pink-500/40 text-pink-200 text-[11px] font-bold cursor-pointer"
                      >
                        {busyActionKey === `${file.name}-instagram` ? "..." : "IG"}
                      </button>
                      <button
                        type="button"
                        disabled={busyActionKey !== null}
                        onClick={() => handlePublishItem(file, "tiktok")}
                        className="px-2 py-1 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer"
                      >
                        {busyActionKey === `${file.name}-tiktok` ? "..." : "TikTok"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BATCH PRODUCTION */}
        {activeTab === "batch" && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-300">
                Escribe entre <strong>5 y 10 ideas</strong> (una por línea). El servidor redactará cada guion con Loop Infinito, generará su voz y los renderizará secuencialmente en <code>/out</code>.
              </p>
              <div className="flex items-center gap-3">
                <select
                  value={batchStyle}
                  onChange={(e) => setBatchStyle(e.target.value as StyleId)}
                  className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
                >
                  {STYLE_CATALOG.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={batchExportCarousel}
                    onChange={(e) => setBatchExportCarousel(e.target.checked)}
                    className="accent-sky-500"
                  />
                  <span>Incluir Carrusel PNG</span>
                </label>
              </div>
            </div>

            <textarea
              value={batchIdeasText}
              onChange={(e) => setBatchIdeasText(e.target.value)}
              rows={6}
              placeholder="Idea 1&#10;Idea 2&#10;Idea 3..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-100 font-mono"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isFillingBatch || batchRunning || isBusy}
                onClick={handleFillBatchIdeas}
                className="w-fit inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 disabled:opacity-50 text-amber-200 font-bold text-xs cursor-pointer"
              >
                {isFillingBatch ? "Generando 5 ideas..." : "⚡ Rellenar Lote con 5 Ideas"}
              </button>
              <button
                type="button"
                disabled={batchRunning || isBusy}
                onClick={handleRunBatch}
                className="w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-bold text-xs cursor-pointer"
              >
                {batchRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
                {batchRunning ? "Procesando lote..." : "Generar y Renderizar Todos"}
              </button>
              {batchVerifiedHook && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold">
                  ✓ Gancho único verificado
                </span>
              )}
              {batchRunning && (
                <div className="flex-1 min-w-[240px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px] text-emerald-300 font-semibold">
                    <span>{batchProgressMsg || "Procesando lote..."}</span>
                    <span>{batchProgressPct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-300"
                      style={{ width: `${Math.max(5, batchProgressPct)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: AUTO-PUBLISHING & ACCOUNT SETTINGS (.env.local) */}
        {activeTab === "social" && (
          <div className="flex flex-col gap-4">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Auto-Publicar al terminar el Render (Single o Lote)
                </span>
                <button
                  type="button"
                  onClick={() => setShowApiSettings((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  {showApiSettings ? "Ocultar Ajustes de Cuentas / APIs" : "Ajustes de Cuentas / APIs (.env.local)"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAIModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-zinc-950 text-xs font-bold cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  ⚙️ Configurar IA (Gemini API)
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2 font-bold text-red-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPublish.youtube}
                      onChange={(e) => onChangeAutoPublish({ ...autoPublish, youtube: e.target.checked })}
                      className="accent-red-500"
                    />
                    <TvMinimalPlay className="w-4 h-4" /> Auto-subir a YouTube Shorts al terminar cada render
                    <span
                      className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        socialStatus?.youtube.connected
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50"
                          : "text-zinc-400 font-normal"
                      }`}
                    >
                      {socialStatus?.youtube.connected ? "● Canal Conectado" : "Sin conectar"}
                    </span>
                  </label>
                  <select
                    value={autoPublish.youtubePrivacy}
                    onChange={(e) =>
                      onChangeAutoPublish({
                        ...autoPublish,
                        youtubePrivacy: e.target.value as AutoPublishConfig["youtubePrivacy"],
                      })
                    }
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-200"
                  >
                    <option value="unlisted">Privacidad: Oculto (Unlisted)</option>
                    <option value="public">Privacidad: Público</option>
                    <option value="private">Privacidad: Privado</option>
                  </select>
                </div>

                <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2 font-bold text-pink-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPublish.instagram}
                      onChange={(e) => onChangeAutoPublish({ ...autoPublish, instagram: e.target.checked })}
                      className="accent-pink-500"
                    />
                    <span>Instagram Reels / Carrusel</span>
                    <span className="ml-auto text-[10px] font-normal text-zinc-400">
                      {socialStatus?.instagram.connected ? "✅ Token OK" : "Falta Token"}
                    </span>
                  </label>
                  <span className="text-[11px] text-zinc-400">
                    Publica Reels MP4 o carrusel PNG vía Graph API.
                  </span>
                </div>

                <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2 font-bold text-cyan-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPublish.tiktok}
                      onChange={(e) => onChangeAutoPublish({ ...autoPublish, tiktok: e.target.checked })}
                      className="accent-cyan-500"
                    />
                    <span>TikTok Content API</span>
                    <span className="ml-auto text-[10px] font-normal text-zinc-400">
                      {socialStatus?.tiktok.connected ? "✅ Conectado" : "Sin conectar"}
                    </span>
                  </label>
                  <select
                    value={autoPublish.tiktokMode}
                    onChange={(e) =>
                      onChangeAutoPublish({
                        ...autoPublish,
                        tiktokMode: e.target.value as "direct" | "inbox",
                      })
                    }
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-200"
                  >
                    <option value="inbox">Enviar a Borradores (Inbox)</option>
                    <option value="direct">Publicación Directa</option>
                  </select>
                </div>
              </div>
            </div>

            {showApiSettings && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* YouTube Settings */}
                <div className="flex flex-col gap-2">
                  <div className="font-bold text-red-300">YouTube Data API v3 (OAuth2)</div>
                  <input
                    type="text"
                    value={ytClientId}
                    onChange={(e) => setYtClientId(e.target.value)}
                    placeholder={`Client ID ${socialStatus?.youtube.clientIdMasked || ""}`}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="password"
                    value={ytClientSecret}
                    onChange={(e) => setYtClientSecret(e.target.value)}
                    placeholder="Client Secret"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleOAuthConnect("youtube")}
                    className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-zinc-950 font-bold cursor-pointer"
                  >
                    Conectar Canal de YouTube
                  </button>
                  {socialStatus?.youtube.connected && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1 rounded-lg w-fit">
                      ● Canal Conectado
                    </span>
                  )}
                </div>

                {/* Instagram Settings */}
                <div className="flex flex-col gap-2">
                  <div className="font-bold text-pink-300">Instagram Graph API</div>
                  <input
                    type="text"
                    value={igBusinessId}
                    onChange={(e) => setIgBusinessId(e.target.value)}
                    placeholder={`IG Business ID ${socialStatus?.instagram.businessIdMasked || ""}`}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="password"
                    value={igAccessToken}
                    onChange={(e) => setIgAccessToken(e.target.value)}
                    placeholder="Access Token de Meta"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="url"
                    value={publicBaseUrl}
                    onChange={(e) => setPublicBaseUrl(e.target.value)}
                    placeholder={`URL Pública (actual: ${socialStatus?.publicBaseUrl || "localhost"})`}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                </div>

                {/* TikTok Settings */}
                <div className="flex flex-col gap-2">
                  <div className="font-bold text-cyan-300">TikTok Content Posting API</div>
                  <input
                    type="text"
                    value={ttClientKey}
                    onChange={(e) => setTtClientKey(e.target.value)}
                    placeholder={`Client Key ${socialStatus?.tiktok.clientKeyMasked || ""}`}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="password"
                    value={ttClientSecret}
                    onChange={(e) => setTtClientSecret(e.target.value)}
                    placeholder="Client Secret"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleOAuthConnect("tiktok")}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold cursor-pointer"
                  >
                    Conectar TikTok (OAuth2)
                  </button>
                </div>


                {/* IA Settings */}
                <div className="md:col-span-3 flex flex-col gap-2">
                  <div className="font-bold text-purple-300">Director Inteligente (IA)</div>
                  <input
                    type="password"
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="GEMINI_API_KEY (aistudio.google.com)"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <input
                    type="password"
                    value={groqApiKey}
                    onChange={(e) => setGroqApiKey(e.target.value)}
                    placeholder="GROQ_API_KEY (alternativa a Gemini)"
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">
                    Gratuita. Se usa solo si está configurada; si no, el sistema usa el planificador clásico.
                  </span>
                </div>

                <div className="md:col-span-3 flex justify-end pt-2 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={handleSaveCreds}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold cursor-pointer"
                  >
                    Guardar Credenciales en .env.local
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAIConfig}
                    className="ml-3 px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-zinc-950 font-bold cursor-pointer"
                  >
                    Guardar Clave IA
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SMART WEEKLY SCHEDULER */}
        {activeTab === "scheduler" && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 min-w-[210px] flex-1">
                <span className="text-zinc-400 font-semibold">Vídeo en /out:</span>
                <select
                  value={schedFile || outputs[0]?.name || ""}
                  onChange={(e) => setSchedFile(e.target.value)}
                  className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-zinc-100"
                >
                  {outputs.map((o) => (
                    <option key={o.name} value={o.name}>
                      {o.primaryTitle ? `${o.primaryTitle} (${o.name})` : o.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-zinc-400 font-semibold">Fecha:</span>
                <input
                  type="date"
                  value={schedDate}
                  onChange={(e) => setSchedDate(e.target.value)}
                  className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="text-zinc-400 font-semibold">Hora punta:</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="time"
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-100"
                  />
                  {PEAK_TIMES.map((pk) => (
                    <button
                      key={pk}
                      type="button"
                      onClick={() => setSchedTime(pk)}
                      className={`px-2 py-1.5 rounded-lg border cursor-pointer ${
                        schedTime === pk
                          ? "bg-amber-500/20 border-amber-400 text-amber-200 font-bold"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400"
                      }`}
                    >
                      {pk}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {(["youtube", "instagram", "tiktok"] as const).map((plat) => (
                  <label key={plat} className="inline-flex items-center gap-1 text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={schedPlatforms.includes(plat)}
                      onChange={(e) =>
                        setSchedPlatforms((prev) =>
                          e.target.checked ? [...prev, plat] : prev.filter((p) => p !== plat)
                        )
                      }
                      className="accent-sky-500"
                    />
                    <span className="uppercase font-bold">{plat === "youtube" ? "YT" : plat === "instagram" ? "IG" : "TT"}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={handleEnqueueSchedule}
                disabled={outputs.length === 0 || schedPlatforms.length === 0}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-zinc-950 font-bold cursor-pointer"
              >
                Programar Publicación
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {scheduledJobs.length === 0 ? (
                <p className="text-zinc-500">No hay publicaciones programadas en la cola.</p>
              ) : (
                scheduledJobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5"
                  >
                    <div>
                      <div className="font-bold text-white">{job.title}</div>
                      <div className="text-zinc-400">
                        {new Date(job.scheduledAtIso).toLocaleString("es-ES")} · Redes: {job.platforms.join(", ").toUpperCase()} · Estado:{" "}
                        <span className="text-amber-300 font-semibold">{job.status}</span>
                        {job.lastMessage ? ` (${job.lastMessage})` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/scheduler/${encodeURIComponent(job.id)}`, { method: "DELETE" });
                        await onRefreshSchedule();
                      }}
                      className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal: Configurar IA (Gemini API) */}
      {showAIModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowAIModal(false)}>
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-400" />
                ⚙️ Configurar IA (Gemini API)
              </h3>
              <button
                type="button"
                onClick={() => setShowAIModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-400 mb-4">
              Pega tu clave gratuita de <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Google AI Studio</a>. Se guarda solo en <code className="text-zinc-300">.env.local</code> (nunca sale de tu máquina).
            </p>

            <div className="space-y-3 mb-6">
              <div>
                <label className="block text-xs font-bold text-zinc-200 mb-1">GEMINI_API_KEY</label>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-200 mb-1">GROQ_API_KEY (opcional)</label>
                <input
                  type="password"
                  value={groqApiKey}
                  onChange={(e) => setGroqApiKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <p className="text-[10px] text-zinc-500 mb-6">
              Si no configuras ninguna clave, el sistema usa el planificador clásico de escenas (respaldo sin IA).
            </p>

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
                onClick={() => setShowAIModal(false)}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
