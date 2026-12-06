import fs from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { generateDialogueVoiceover, generateVoiceover, VOICE_PRESETS } from "../scripts/tts";
import { RobloxSubgenre, StyleId } from "../src/types/video";
import {
  getSanitizedAccountStatus,
  readBrandKitsStore,
  writeBrandKitsStore,
  writeEnvLocal,
} from "./envStore";
import { translatePropsForLanguage } from "./multilangCloner";
import {
  AUDIO_DIR,
  executeVideoRenderJob,
  OUT_DIR,
  prepareVideoJob,
  renderCarouselSlides,
  syncScenesToVoiceover,
} from "./renderPipeline";
import {
  deleteScheduledPost,
  enqueueScheduledPost,
  readScheduledPosts,
  startSchedulerLoop,
} from "./scheduler";
import { buildAuditedViralScript, buildViralScript } from "./scriptEnhancer";
import { auditAndRewriteScript, auditBatchScripts } from "./scriptAuditor";
import { generateRotatingIdeas, readSeriesMemory } from "./ideaStudio";
import {
  buildTiktokAuthUrl,
  buildYoutubeAuthUrl,
  exchangeTiktokCode,
  exchangeYoutubeCode,
  publishToInstagram,
  uploadVideoToTikTok,
  uploadVideoToYouTube,
} from "./socialPublisher";
import { extractScriptFromUrl, fetchDailyTrends } from "./trendsAndUrl";
import { planWhatHappensIf } from "./whatHappensIfPlanner";
import { planCartoonEpisode } from "./cartoonEpisodePlanner";
import { buildRobloxScenesPlan } from "./sceneDirector";

const ROOT_DIR = process.cwd();
const WATERMARK_DIR = path.resolve(ROOT_DIR, "public", "watermarks");
const STAGE_MEDIA_DIR = path.resolve(ROOT_DIR, "public", "stage-media");

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(WATERMARK_DIR, { recursive: true });
fs.mkdirSync(STAGE_MEDIA_DIR, { recursive: true });

let renderStatus: {
  inProgress: boolean;
  progress: number;
  message: string;
  lastOutput?: string;
} = {
  inProgress: false,
  progress: 0,
  message: "Listo",
};

function saveDataUrlMedia(dataUrl: string, targetDir: string, prefix = "media") {
  const match = dataUrl.match(/^data:(image|video)\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Base64 de imagen o vídeo inválido.");
  }
  const kind = match[1].toLowerCase() as "image" | "video";
  const rawExt = match[2].toLowerCase();
  const ext =
    kind === "video"
      ? rawExt === "webm"
        ? "webm"
        : rawExt === "quicktime" || rawExt === "mov"
        ? "mov"
        : "mp4"
      : rawExt.includes("svg")
      ? "svg"
      : rawExt === "jpeg"
      ? "jpg"
      : rawExt === "png" || rawExt === "jpg" || rawExt === "webp"
      ? rawExt
      : "png";
  const outName = `${prefix}_${Date.now()}.${ext}`;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, outName), Buffer.from(match[3], "base64"));
  return { outName, kind };
}

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "45mb" }));

  app.use("/out", express.static(OUT_DIR));
  app.use("/audio", express.static(AUDIO_DIR));
  app.use("/watermarks", express.static(WATERMARK_DIR));
  app.use("/stage-media", express.static(STAGE_MEDIA_DIR));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/watermark", (req, res) => {
    try {
      const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
      if (!dataUrl || !dataUrl.startsWith("data:image/")) {
        res.status(400).json({ ok: false, error: "Formato de imagen no válido." });
        return;
      }
      const safeName = (filename || "logo")
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 32);
      const { outName } = saveDataUrlMedia(dataUrl, WATERMARK_DIR, safeName);
      res.json({ ok: true, imageSrc: `watermarks/${outName}` });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === LIBRARY OF /out ===
  app.get("/api/outputs", (_req, res) => {
    const files = fs
      .readdirSync(OUT_DIR)
      .filter((f) => f.toLowerCase().endsWith(".mp4"))
      .map((name) => {
        const stat = fs.statSync(path.join(OUT_DIR, name));
        const baseName = name.replace(/\.mp4$/i, "");
        const pngName = `${baseName}.png`;
        const txtName = `${baseName}.txt`;
        const metaPath = path.join(OUT_DIR, `${baseName}.meta.json`);
        const hasPng = fs.existsSync(path.join(OUT_DIR, pngName));
        const hasTxt = fs.existsSync(path.join(OUT_DIR, txtName));

        let meta: Record<string, unknown> = {};
        if (fs.existsSync(metaPath)) {
          try {
            meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as Record<string, unknown>;
          } catch {
            meta = {};
          }
        }

        const socialPkg = meta.socialPackage as
          | {
              topic?: string;
              pinnedComment?: string;
              options?: Array<{ id?: number; label?: string; title: string; hashtagsText?: string; combined: string }>;
              hashtags?: string[];
            }
          | undefined;

        return {
          name,
          url: `/out/${encodeURIComponent(name)}`,
          pngUrl: hasPng ? `/out/${encodeURIComponent(pngName)}` : undefined,
          txtUrl: hasTxt ? `/out/${encodeURIComponent(txtName)}` : undefined,
          coverVariants: Array.isArray(meta.coverVariants) ? (meta.coverVariants as string[]) : undefined,
          carouselSlides: Array.isArray(meta.carouselSlides) ? (meta.carouselSlides as string[]) : undefined,
          styleId: typeof meta.styleId === "string" ? meta.styleId : undefined,
          script: typeof meta.script === "string" ? meta.script : undefined,
          topic: socialPkg?.topic,
          primaryTitle: socialPkg?.options?.[0]?.title,
          primaryCaption: socialPkg?.options?.[0]?.combined,
          socialOptions: socialPkg?.options,
          pinnedComment: socialPkg?.pinnedComment,
          hashtags: socialPkg?.hashtags,
          sizeMb: Number((stat.size / (1024 * 1024)).toFixed(2)),
          createdAt: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ files });
  });

  // === 1. RADAR DE TENDENCIAS & URL EXTRACTOR ===
  app.get("/api/trends", async (req, res) => {
    try {
      const styleId = (String(req.query.styleId || "flat-explainer") as StyleId);
      const result = await fetchDailyTrends(styleId);
      res.json({ ok: true, ...result });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/extract-url", async (req, res) => {
    try {
      const url = String(req.body?.url || "");
      const styleId = (req.body?.styleId || "flat-explainer") as StyleId;
      const result = await extractScriptFromUrl(url, styleId);
      res.json({ ok: true, ...result });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 1B. ROTATING IDEA GENERATOR + SERIES CONTINUITY MEMORY ===
  app.post("/api/generate-idea", async (req, res) => {
    try {
      const styleId = (req.body?.styleId || "flat-explainer") as StyleId;
      const count = Math.max(1, Math.min(5, Number(req.body?.count) || 1));
      const result = await generateRotatingIdeas({ count, styleId });
      res.status(200).json({
        ok: true,
        idea: result.ideas[0] || "",
        ideas: result.ideas,
        categoriesUsed: result.categoriesUsed,
        rotationIndex: result.rotationIndex,
        usedAI: result.usedAI,
        seriesMemory: result.seriesMemory,
      });
    } catch (error) {
      console.error("Error in /api/generate-idea:", error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get("/api/series-memory", (_req, res) => {
    try {
      res.json({ ok: true, memory: readSeriesMemory() });
    } catch (error) {
      res.status(500).json({ ok: false, error: String(error) });
    }
  });

  // === 2. VIRAL SCRIPT ENHANCER + ANTI-CLICHE AUDITOR ===
  app.post("/api/enhance-script", async (req, res) => {
    try {
      const styleId = (req.body?.styleId || "flat-explainer") as StyleId;
      const rawIdea = String(req.body?.prompt || "").trim();
      const requestedSubgenre = req.body?.subgenre;
      const subgenre: RobloxSubgenre | undefined =
        requestedSubgenre === "fantasy_powers" || requestedSubgenre === "creepy_rules"
          ? requestedSubgenre
          : undefined;
      const audited = await buildAuditedViralScript(rawIdea, styleId, { subgenre });
      res.json({
        ok: true,
        script: audited.script,
        verifiedUniqueHook: audited.verifiedUniqueHook,
        hookArchetype: audited.hookArchetype,
        estimatedSeconds: audited.estimatedSeconds,
        rewritten: audited.rewritten,
        issuesFixed: audited.issuesFixed,
      });
    } catch (error) {
      console.error("Error in /api/enhance-script:", error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/audit-script", async (req, res) => {
    try {
      const styleId = (req.body?.styleId || "flat-explainer") as StyleId;
      const script = String(req.body?.script || "").trim();
      const title = req.body?.title ? String(req.body.title) : undefined;
      if (!script) {
        res.status(400).json({ ok: false, error: "Falta el texto del guion." });
        return;
      }
      const audited = await auditAndRewriteScript({ script, title, styleId });
      res.json({ ok: true, ...audited });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 4. BRAND KITS (./data/brand-kits.json) ===
  app.get("/api/brand-kits", (_req, res) => {
    const store = readBrandKitsStore();
    res.json({ ok: true, kits: store.kits, activeKitId: store.activeKitId });
  });

  app.post("/api/brand-kits", (req, res) => {
    try {
      const kits = Array.isArray(req.body?.kits) ? req.body.kits : [];
      const activeKitId =
        typeof req.body?.activeKitId === "string" ? req.body.activeKitId : undefined;
      const saved = writeBrandKitsStore(kits, activeKitId);
      res.json({ ok: true, kits: saved.kits, activeKitId: saved.activeKitId });
    } catch (error) {
      res.status(500).json({ ok: false, error: String(error) });
    }
  });

  // === BLOCK 3 & 4: WHAT-HAPPENS-IF & CARTOON-SERIES PLANNERS + STAGE MEDIA ===
  app.post("/api/what-happens-if", async (req, res) => {
    try {
      const topic = String(req.body?.topic || req.body?.prompt || "").trim();
      const plan = await planWhatHappensIf(topic);
      res.json({ ok: true, ...plan });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/roblox-episode", async (req, res) => {
    try {
      const prompt = String(req.body?.prompt || req.body?.topic || "").trim();
      const subgenre: RobloxSubgenre =
        req.body?.subgenre === "fantasy_powers" ? "fantasy_powers" : "creepy_rules";
      const targetDurationSec = Math.max(
        36,
        Math.min(58, Number(req.body?.targetDurationSec) || 54)
      );
      const audited = await buildAuditedViralScript(prompt, "roblox-story", { subgenre });
      const { scenes, showCounters, fullEnglishNarration } = buildRobloxScenesPlan(
        audited.script,
        prompt,
        targetDurationSec,
        subgenre
      );
      res.status(200).json({
        ok: true,
        subgenre,
        script: fullEnglishNarration,
        scenes,
        showCounters,
        durationInSeconds: targetDurationSec,
      });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/cartoon-episode", async (req, res) => {
    try {
      const cfg = req.body?.seriesConfig || req.body || {};
      const plan = await planCartoonEpisode({
        handle: String(cfg.handle || "@elmurodelfilial"),
        protagonistName: String(cfg.protagonistName || "Axel"),
        jerseyColor: String(cfg.jerseyColor || "#84cc16"),
        jerseyNumber: String(cfg.jerseyNumber || "13"),
        dayBadge: String(cfg.dayBadge || "DÍA 1"),
        progressLabel: String(cfg.progressLabel || "PRIMER EQUIPO"),
        progressPercent: Number(cfg.progressPercent ?? 22),
        yesterdayWinner: String(cfg.yesterdayWinner || "Madrugar a las 6 con Manolo"),
        premise: String(cfg.premise || "subir al primer equipo en 45 días"),
      });
      res.json({ ok: true, ...plan });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/stage-media", (req, res) => {
    try {
      const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
      if (!dataUrl || (!dataUrl.startsWith("data:image/") && !dataUrl.startsWith("data:video/"))) {
        res.status(400).json({ ok: false, error: "Formato de imagen o clip no válido." });
        return;
      }
      const safeName = (filename || "stage")
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 32);
      const { outName, kind } = saveDataUrlMedia(dataUrl, STAGE_MEDIA_DIR, safeName);
      res.json({ ok: true, mediaUrl: `stage-media/${outName}`, mediaType: kind });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 3. PREPARE (TTS PROSODY + B-ROLL + CHAT DIALOGUE + SYNC) ===
  app.post("/api/prepare", async (req, res) => {
    try {
      const result = await prepareVideoJob(req.body);
      res.json({ ok: true, ...result });
    } catch (error) {
      console.error("Error in /api/prepare:", error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get("/api/render-status", (_req, res) => {
    res.json(renderStatus);
  });

  // === 5 & 9. RENDER MP4 + 3 A/B COVERS + TXT + OPTIONAL CAROUSEL + OPTIONAL AUTO-PUBLISH ===
  app.post("/api/render", async (req, res) => {
    if (renderStatus.inProgress) {
      res.status(409).json({ ok: false, error: "Ya hay un renderizado en curso." });
      return;
    }

    try {
      const { compositionId, props, styleId, prompt, exportCarousel, autoPublish } = req.body as {
        compositionId: string;
        props: Record<string, unknown>;
        styleId?: string;
        prompt?: string;
        exportCarousel?: boolean;
        autoPublish?: {
          youtube?: boolean;
          instagram?: boolean;
          tiktok?: boolean;
          youtubePrivacy?: "public" | "unlisted" | "private";
          tiktokMode?: "direct" | "inbox";
        };
      };

      if (!compositionId || !props) {
        res.status(400).json({ ok: false, error: "Faltan compositionId o props." });
        return;
      }

      renderStatus = { inProgress: true, progress: 0.04, message: "Iniciando renderizado..." };

      const out = await executeVideoRenderJob({
        compositionId,
        props,
        styleId: styleId || compositionId,
        scriptText: typeof prompt === "string" ? prompt : "",
        exportCarousel: Boolean(exportCarousel),
        autoPublish,
        onStatus: (progress, message) => {
          renderStatus = { inProgress: true, progress, message };
        },
      });

      renderStatus = {
        inProgress: false,
        progress: 1,
        message: `Completado: ${out.filename} (+ 3 portadas A/B .png y textos .txt)`,
        lastOutput: out.url,
      };

      res.json({ ok: true, ...out });
    } catch (error) {
      console.error("Error in /api/render:", error);
      renderStatus = {
        inProgress: false,
        progress: 0,
        message: error instanceof Error ? error.message : String(error),
      };
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 9. CAROUSEL PNG EXPORT ===
  app.post("/api/render-carousel", async (req, res) => {
    if (renderStatus.inProgress) {
      res.status(409).json({ ok: false, error: "Ya hay un renderizado en curso." });
      return;
    }
    try {
      const { compositionId, props, styleId } = req.body as {
        compositionId: string;
        props: Record<string, unknown>;
        styleId?: string;
      };
      if (!compositionId || !props) {
        res.status(400).json({ ok: false, error: "Faltan compositionId o props." });
        return;
      }
      renderStatus = { inProgress: true, progress: 0.25, message: "Exportando diapositivas PNG..." };
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const baseName = `${(styleId || compositionId).replace(/[^a-zA-Z0-9_-]/g, "_")}_${timestamp}`;
      const result = await renderCarouselSlides({ compositionId, props, baseName });

      renderStatus = {
        inProgress: false,
        progress: 1,
        message: `Carrusel exportado (${result.slideUrls.length} PNGs en /out/${result.folderName})`,
      };
      res.json({ ok: true, ...result });
    } catch (error) {
      renderStatus = {
        inProgress: false,
        progress: 0,
        message: error instanceof Error ? error.message : String(error),
      };
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 5. BATCH PRODUCTION (5-10 IDEAS SEQUENTIALLY) ===
  app.post("/api/batch-render", async (req, res) => {
    if (renderStatus.inProgress) {
      res.status(409).json({ ok: false, error: "Ya hay un proceso en curso." });
      return;
    }
    try {
      const {
        ideas,
        styleId,
        voice,
        useAutoBroll,
        highContrast,
        watermark,
        exportCarousel,
        autoPublish,
      } = req.body as {
        ideas: string[];
        styleId: StyleId;
        voice?: string;
        useAutoBroll?: boolean;
        highContrast?: boolean;
        watermark?: Record<string, unknown>;
        exportCarousel?: boolean;
        autoPublish?: {
          youtube?: boolean;
          instagram?: boolean;
          tiktok?: boolean;
          youtubePrivacy?: "public" | "unlisted" | "private";
          tiktokMode?: "direct" | "inbox";
        };
      };

      const cleanIdeas = (ideas || []).map((i) => i.trim()).filter(Boolean).slice(0, 10);
      if (cleanIdeas.length === 0) {
        res.status(400).json({ ok: false, error: "Escribe al menos 1 idea en el lote." });
        return;
      }

      renderStatus = {
        inProgress: true,
        progress: 0.03,
        message: `Auditando ${cleanIdeas.length} guiones contra repeticiones y clichés antes de renderizar...`,
      };

      const draftEntries: Array<{ idea: string; script: string }> = [];
      for (let i = 0; i < cleanIdeas.length; i++) {
        const rawScript = await buildViralScript(cleanIdeas[i], styleId);
        draftEntries.push({ idea: cleanIdeas[i], script: rawScript });
      }

      const auditedBatch = await auditBatchScripts({ entries: draftEntries, styleId });

      const batchResults: Array<Record<string, unknown>> = [];
      for (let idx = 0; idx < cleanIdeas.length; idx++) {
        const viralScript = auditedBatch[idx].script;
        const baseProg = idx / cleanIdeas.length;
        renderStatus = {
          inProgress: true,
          progress: Number((baseProg + 0.04).toFixed(2)),
          message: `Procesando vídeo ${idx + 1} de ${cleanIdeas.length} (${auditedBatch[idx].hookArchetype})...`,
        };

        const prepared = await prepareVideoJob({
          styleId,
          prompt: viralScript,
          voice,
          durationMode: "auto",
          useAutoBroll,
          highContrast,
          watermark,
        });

        const rendered = await executeVideoRenderJob({
          compositionId: prepared.compositionId,
          props: prepared.props,
          styleId,
          scriptText: viralScript,
          exportCarousel,
          autoPublish,
          onStatus: (p, msg) => {
            renderStatus = {
              inProgress: true,
              progress: Number((baseProg + p / cleanIdeas.length).toFixed(2)),
              message: `Procesando vídeo ${idx + 1} de ${cleanIdeas.length}: ${msg}`,
            };
          },
        });
        batchResults.push({
          ...rendered,
          hookArchetype: auditedBatch[idx].hookArchetype,
          verifiedUniqueHook: auditedBatch[idx].verifiedUniqueHook,
          estimatedSeconds: auditedBatch[idx].estimatedSeconds,
        });
      }

      renderStatus = {
        inProgress: false,
        progress: 1,
        message: `Lote completado: ${batchResults.length} vídeos exportados en /out`,
      };
      res.json({ ok: true, count: batchResults.length, results: batchResults });
    } catch (error) {
      renderStatus = {
        inProgress: false,
        progress: 0,
        message: error instanceof Error ? error.message : String(error),
      };
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 11. MULTI-LANGUAGE CLONER & DUBBER (EN + PT) ===
  app.post("/api/clone-multilang", async (req, res) => {
    if (renderStatus.inProgress) {
      res.status(409).json({ ok: false, error: "Ya hay un renderizado en curso." });
      return;
    }
    try {
      const { mp4Filename, styleId: reqStyleId, compositionId: reqCompId, props: reqProps, prompt: reqPrompt } =
        req.body as {
          mp4Filename?: string;
          styleId?: StyleId;
          compositionId?: string;
          props?: Record<string, unknown>;
          prompt?: string;
        };

      let baseStyleId = reqStyleId || "flat-explainer";
      let baseCompId = reqCompId || "FlatExplainerComposition";
      let baseProps = reqProps;
      let baseScript = reqPrompt || "";

      if (mp4Filename) {
        const metaPath = path.join(OUT_DIR, mp4Filename.replace(/\.mp4$/i, ".meta.json"));
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as {
            styleId: StyleId;
            compositionId: string;
            props: Record<string, unknown>;
            script: string;
          };
          baseStyleId = meta.styleId || baseStyleId;
          baseCompId = meta.compositionId || baseCompId;
          baseProps = meta.props || baseProps;
          baseScript = meta.script || baseScript;
        }
      }

      if (!baseProps) {
        res.status(400).json({ ok: false, error: "Faltan props base para clonar en EN y PT." });
        return;
      }

      const clonedOutputs: Array<Record<string, unknown>> = [];
      const langs: Array<"en" | "pt"> = ["en", "pt"];

      for (let i = 0; i < langs.length; i++) {
        const lang = langs[i];
        renderStatus = {
          inProgress: true,
          progress: i === 0 ? 0.1 : 0.55,
          message: `Clonando versión ${lang.toUpperCase()} (traduciendo textos y doblando voz)...`,
        };

        const translated = await translatePropsForLanguage({
          props: baseProps,
          script: baseScript,
          styleId: baseStyleId,
          targetLang: lang,
        });

        const baseAudioName = `clone_${lang}_${Date.now()}`;
        const voiceover =
          baseStyleId === "chat-story" && translated.speechLines && translated.speechLines.length > 0
            ? await generateDialogueVoiceover({
                lines: translated.speechLines,
                outputDir: AUDIO_DIR,
                baseName: baseAudioName,
                voiceMe: lang === "en" ? VOICE_PRESETS.enStory : VOICE_PRESETS.ptMale,
                voiceOther: lang === "en" ? VOICE_PRESETS.enFemale : VOICE_PRESETS.ptFemale,
              })
            : await generateVoiceover({
                text: translated.translatedScript,
                outputDir: AUDIO_DIR,
                baseName: baseAudioName,
                voice: translated.voice,
                rate: "+7%",
              });

        const lastWordEnd =
          voiceover.words.length > 0
            ? Math.max(...voiceover.words.map((w) => Number(w.endSec) || 0))
            : 0;
        const effectiveVoiceSec = Math.max(voiceover.durationSec, lastWordEnd + 0.4);
        const synced = syncScenesToVoiceover(
          translated.translatedProps.scenes,
          voiceover.words,
          effectiveVoiceSec
        );
        const closingTail = synced?.closingDurationSec ?? 0;
        const finalDuration = Math.max(4, Math.ceil(effectiveVoiceSec + Math.max(1.0, closingTail)));

        const clonedProps: Record<string, unknown> = {
          ...translated.translatedProps,
          ...(synced ? { scenes: synced.scenes } : {}),
          audioFile: `audio/${baseAudioName}.mp3`,
          words: voiceover.words,
          durationInSeconds: finalDuration,
        };

        const rendered = await executeVideoRenderJob({
          compositionId: baseCompId,
          props: clonedProps,
          styleId: baseStyleId,
          scriptText: translated.translatedScript,
          langSuffix: lang.toUpperCase(),
          forceLanguage: lang,
          onStatus: (p, msg) => {
            renderStatus = {
              inProgress: true,
              progress: Number(((i * 0.5) + p * 0.48).toFixed(2)),
              message: `[${lang.toUpperCase()}] ${msg}`,
            };
          },
        });
        clonedOutputs.push({ language: lang, ...rendered });
      }

      renderStatus = {
        inProgress: false,
        progress: 1,
        message: "Clonado internacional EN y PT completado en /out.",
      };
      res.json({ ok: true, clones: clonedOutputs });
    } catch (error) {
      renderStatus = {
        inProgress: false,
        progress: 0,
        message: error instanceof Error ? error.message : String(error),
      };
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 10. SOCIAL ACCOUNTS & AUTOPUBLISHING ===
  app.get("/api/social/status", (_req, res) => {
    res.json({ ok: true, status: getSanitizedAccountStatus() });
  });

  app.post("/api/social/settings", (req, res) => {
    try {
      writeEnvLocal(req.body || {});
      res.json({ ok: true, status: getSanitizedAccountStatus() });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === IA CONFIG (Director Inteligente por IA - Gemini / Groq) ===
  app.get("/api/ai-config", (_req, res) => {
    const status = getSanitizedAccountStatus();
    res.json({
      ok: true,
      ai: status.ai ?? {
        hasGemini: false,
        hasGroq: false,
        provider: null,
        keyMasked: "",
      },
    });
  });

  app.post("/api/ai-config", (req, res) => {
    try {
      const updates: Record<string, string> = {};
      if (typeof req.body?.geminiApiKey === "string")
        updates.GEMINI_API_KEY = req.body.geminiApiKey.trim();
      if (typeof req.body?.groqApiKey === "string")
        updates.GROQ_API_KEY = req.body.groqApiKey.trim();
      if (Object.keys(updates).length === 0) {
        res.status(400).json({ ok: false, error: "No se proporcionó ninguna clave de IA." });
        return;
      }
      writeEnvLocal(updates);
      const status = getSanitizedAccountStatus();
      res.json({
        ok: true,
        ai: status.ai,
        message: "Clave de IA guardada en .env.local",
      });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get("/api/youtube/auth", (req, res) => {
    try {
      const origin = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
      res.redirect(buildYoutubeAuthUrl(origin));
    } catch (error) {
      res.status(400).send(
        `<h2>Error iniciando OAuth YouTube: ${error instanceof Error ? error.message : String(error)}</h2>`
      );
    }
  });

  app.get("/api/youtube/auth-url", (req, res) => {
    try {
      const origin = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
      res.json({ ok: true, url: buildYoutubeAuthUrl(origin) });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get("/api/youtube/callback", async (req, res) => {
    try {
      const code = String(req.query.code || "");
      if (!code) throw new Error("Falta el parámetro code de Google.");
      const origin = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
      await exchangeYoutubeCode(code, origin);
      res.send(
        `<html><body style="font-family:sans-serif;background:#09090b;color:#fff;padding:40px;text-align:center;">
          <h2>✅ Canal de YouTube conectado correctamente</h2>
          <p>Ya puedes cerrar esta pestaña y volver a Motion Studio 9:16.</p>
        </body></html>`
      );
    } catch (error) {
      res.status(500).send(
        `<h2>Error conectando YouTube: ${error instanceof Error ? error.message : String(error)}</h2>`
      );
    }
  });

  app.get("/api/tiktok/auth-url", (req, res) => {
    try {
      const origin = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
      res.json({ ok: true, url: buildTiktokAuthUrl(origin) });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.get("/api/tiktok/callback", async (req, res) => {
    try {
      const code = String(req.query.code || "");
      if (!code) throw new Error("Falta el parámetro code de TikTok.");
      const origin = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
      await exchangeTiktokCode(code, origin);
      res.send(
        `<html><body style="font-family:sans-serif;background:#09090b;color:#fff;padding:40px;text-align:center;">
          <h2>✅ Cuenta de TikTok conectada correctamente</h2>
          <p>Ya puedes cerrar esta pestaña y volver a Motion Studio 9:16.</p>
        </body></html>`
      );
    } catch (error) {
      res.status(500).send(
        `<h2>Error conectando TikTok: ${error instanceof Error ? error.message : String(error)}</h2>`
      );
    }
  });

  app.post("/api/youtube/upload", async (req, res) => {
    try {
      const result = await uploadVideoToYouTube(req.body);
      res.json({ ok: true, ...result });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/publish/youtube", async (req, res) => {
    try {
      const result = await uploadVideoToYouTube(req.body);
      res.json({ ok: true, ...result });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/publish/instagram", async (req, res) => {
    try {
      const result = await publishToInstagram(req.body);
      res.json({ ok: true, ...result });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.post("/api/publish/tiktok", async (req, res) => {
    try {
      const result = await uploadVideoToTikTok(req.body);
      res.json({ ok: true, ...result });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === 12. SMART SCHEDULER QUEUE ===
  app.get("/api/scheduler", (_req, res) => {
    res.json({ ok: true, jobs: readScheduledPosts() });
  });

  app.post("/api/scheduler", (req, res) => {
    try {
      const job = enqueueScheduledPost(req.body);
      res.json({ ok: true, job, jobs: readScheduledPosts() });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  app.delete("/api/scheduler/:id", (req, res) => {
    res.json({ ok: true, jobs: deleteScheduledPost(req.params.id) });
  });

  startSchedulerLoop();

  app.use("/api", (_req, res) => {
    res.status(404).json({
      ok: false,
      error: "Ruta API no encontrada. Si acabas de actualizar el servidor, reinicia npm run dev.",
    });
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);

  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`\n🎬 Motion Graphics Studio activo en: http://localhost:${port}\n`);
  });
}

startServer().catch((err) => {
  console.error("Error iniciando el servidor:", err);
  process.exit(1);
});
