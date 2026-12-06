import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import {
  generateCartoonMultiVoiceover,
  generateDialogueVoiceover,
  generateVoiceover,
  VOICE_PRESETS,
} from "../scripts/tts";
import { CartoonSeriesConfig, StyleId } from "../src/types/video";
import {
  buildShortCoverCopy,
  buildSocialCopyPackage,
  formatSocialCopyFile,
} from "../src/utils/socialCopy";
import { attachAutoBrollToScenes } from "./brollFetcher";
import { buildPropsForStyle } from "./propBuilder";
import { publishToInstagram, uploadVideoToTikTok, uploadVideoToYouTube } from "./socialPublisher";

const ROOT_DIR = process.cwd();
export const OUT_DIR = path.resolve(ROOT_DIR, "out");
export const AUDIO_DIR = path.resolve(ROOT_DIR, "public", "audio");

export function syncScenesToVoiceover(
  rawScenes: unknown,
  words: Array<{ startSec: number; endSec: number }>,
  voiceDurationSec: number
): { scenes: Array<Record<string, unknown>>; closingDurationSec: number } | null {
  if (!Array.isArray(rawScenes) || rawScenes.length === 0) return null;
  const scenes = rawScenes.map((s) => ({ ...(s as Record<string, unknown>) }));
  const hasDedicatedClosing =
    scenes.length >= 2 &&
    scenes[scenes.length - 1]?.layout === "closing-card" &&
    Number(scenes[scenes.length - 1]?.spokenWordCount ?? 0) === 0;

  const spokenScenes = hasDedicatedClosing ? scenes.slice(0, -1) : scenes;
  const closingDurationSec = hasDedicatedClosing
    ? Math.max(2, Number(scenes[scenes.length - 1]?.durationSec) || 2.5)
    : 0;

  if (words.length > 0 && spokenScenes.length > 0) {
    const counts = spokenScenes.map((sc) => {
      const explicitCount = Number(sc.spokenWordCount);
      if (Number.isFinite(explicitCount) && explicitCount > 0) return explicitCount;
      const txt = String(sc.narration || sc.captionLine || sc.text || sc.subline || sc.headline || sc.title || "");
      return Math.max(1, txt.trim().split(/\s+/).filter(Boolean).length);
    });
    const totalDeclaredWords = counts.reduce((a, b) => a + b, 0);

    let cursorWord = 0;
    for (let i = 0; i < spokenScenes.length; i++) {
      const isLastSpoken = i === spokenScenes.length - 1;
      const startWordIdx = Math.min(words.length - 1, cursorWord);
      const proportion = counts[i] / Math.max(1, totalDeclaredWords);
      const stepWords = Math.max(1, Math.round(proportion * words.length));
      const nextWordIdx = isLastSpoken
        ? words.length
        : Math.min(words.length - 1, cursorWord + stepWords);

      const lastWordEndSec =
        words.length > 0 ? Math.max(...words.map((w) => Number(w.endSec) || 0)) : 0;
      const safeVoiceEndSec = Math.max(voiceDurationSec, lastWordEndSec + 0.4);

      const startSec = i === 0 ? 0 : words[startWordIdx].startSec;
      const endSec = isLastSpoken
        ? safeVoiceEndSec
        : words[Math.min(words.length - 1, nextWordIdx)].startSec;

      spokenScenes[i].durationSec = Math.max(1.1, Number((endSec - startSec).toFixed(3)));
      cursorWord = nextWordIdx;
    }
  } else if (spokenScenes.length > 0) {
    const prevTotal = spokenScenes.reduce(
      (acc, sc) => acc + Math.max(0.5, Number(sc.durationSec) || 3),
      0
    );
    for (const sc of spokenScenes) {
      const prevDur = Math.max(0.5, Number(sc.durationSec) || 3);
      sc.durationSec = Number(((prevDur / prevTotal) * voiceDurationSec).toFixed(3));
    }
  }

  return { scenes, closingDurationSec };
}

export async function prepareVideoJob(params: {
  styleId: StyleId;
  prompt: string;
  voice?: string;
  voiceSecondary?: string;
  durationMode?: "auto" | "manual";
  manualSeconds?: number;
  rate?: string;
  useAutoBroll?: boolean;
  highContrast?: boolean;
  watermark?: Record<string, unknown>;
  contactName?: string;
  avatarImage?: string;
  chatTheme?: "light" | "dark";
  customProps?: Record<string, unknown>;
  seriesConfig?: Partial<CartoonSeriesConfig>;
}) {
  const {
    styleId,
    prompt,
    voice,
    voiceSecondary,
    durationMode,
    manualSeconds,
    rate = "+7%",
    useAutoBroll = false,
    highContrast = false,
    watermark,
    contactName,
    avatarImage,
    chatTheme,
    customProps,
    seriesConfig,
  } = params;
  const boundedManualSeconds =
    styleId === "roblox-story" && durationMode === "manual" && manualSeconds
      ? Math.max(36, Math.min(58, Math.round(manualSeconds)))
      : manualSeconds;

  let built = await buildPropsForStyle(styleId, prompt ?? "", voice, {
    durationMode,
    manualSeconds: boundedManualSeconds,
    contactName,
    avatarImage,
    chatTheme,
    customProps,
    seriesConfig,
  });

  const baseName = `${styleId}_${Date.now()}`;
  let voiceover =
    styleId === "chat-story" && built.chatLines && built.chatLines.length > 0
      ? await generateDialogueVoiceover({
          lines: built.chatLines,
          outputDir: AUDIO_DIR,
          baseName,
          voiceMe: built.voice || VOICE_PRESETS.esMale,
          voiceOther:
            voiceSecondary ||
            (built.voice === VOICE_PRESETS.esFemale
              ? VOICE_PRESETS.esMale
              : VOICE_PRESETS.esFemale),
        })
      : styleId === "cartoon-series" && built.cartoonLines && built.cartoonLines.length > 0
      ? await generateCartoonMultiVoiceover({
          lines: built.cartoonLines,
          outputDir: AUDIO_DIR,
          baseName,
        })
      : await generateVoiceover({
          text: built.speechText,
          outputDir: AUDIO_DIR,
          baseName,
          voice: built.voice,
          rate,
        });

  const calibrationTarget = built.targetDurationSec ?? boundedManualSeconds;
  if (
    styleId !== "chat-story" &&
    durationMode === "manual" &&
    calibrationTarget &&
    calibrationTarget >= 10 &&
    voiceover.durationSec < calibrationTarget * 0.85
  ) {
    const scale = calibrationTarget / Math.max(4, voiceover.durationSec);
    const calibratedTarget = Math.min(240, Math.round(calibrationTarget * Math.min(1.45, scale)));
    built = await buildPropsForStyle(styleId, prompt ?? "", voice, {
      durationMode: "manual",
      manualSeconds: calibratedTarget,
      customProps,
    });
    voiceover = await generateVoiceover({
      text: built.speechText,
      outputDir: AUDIO_DIR,
      baseName,
      voice: built.voice,
      rate,
    });
  }

  let updatedProps: Record<string, unknown> = { ...built.props };

  // Sync chat-story or cartoon-series message/scene timings directly to multi-voice audio
  if (
    styleId === "chat-story" &&
    Array.isArray(updatedProps.messages) &&
    voiceover.lineTimings &&
    voiceover.lineTimings.length > 0
  ) {
    updatedProps.messages = (updatedProps.messages as Array<Record<string, unknown>>).map(
      (msg, idx) => {
        const lt = voiceover.lineTimings?.[idx];
        return lt ? { ...msg, startSec: lt.startSec, endSec: lt.endSec } : msg;
      }
    );
  }

  if (
    styleId === "cartoon-series" &&
    Array.isArray(updatedProps.scenes) &&
    voiceover.lineTimings &&
    voiceover.lineTimings.length > 0
  ) {
    updatedProps.scenes = (updatedProps.scenes as Array<Record<string, unknown>>).map(
      (sc, idx) => {
        const lt = voiceover.lineTimings?.[idx];
        return lt
          ? {
              ...sc,
              startSec: lt.startSec,
              endSec: lt.endSec,
              durationSec: Math.max(1.2, Number((lt.endSec - lt.startSec).toFixed(3))),
            }
          : sc;
      }
    );
  }

  // Optional Auto B-Roll image fetch
  if (useAutoBroll && Array.isArray(updatedProps.scenes) && styleId !== "chat-story" && styleId !== "cartoon-series") {
    updatedProps.scenes = await attachAutoBrollToScenes(
      updatedProps.scenes as Array<Record<string, unknown>>
    );
  }

  const lastWordEnd =
    voiceover.words.length > 0
      ? Math.max(...voiceover.words.map((w) => Number(w.endSec) || 0))
      : 0;
  const effectiveVoiceDurationSec = Math.max(voiceover.durationSec, lastWordEnd + 0.4);
  const synced =
    styleId === "cartoon-series"
      ? null
      : syncScenesToVoiceover(
          styleId === "what-happens-if" ? updatedProps.stages : updatedProps.scenes,
          voiceover.words,
          effectiveVoiceDurationSec
        );
  const closingTailSec =
    styleId === "cartoon-series" ? 2.2 : (synced?.closingDurationSec ?? 0);
  // Always 100% of real .mp3 audio + at least 1.5s final cushion
  const totalContentSec = effectiveVoiceDurationSec + Math.max(1.5, closingTailSec);

  if (styleId === "roblox-story" && totalContentSec > 58) {
    throw new Error(
      "El guion hablado supera los 58 segundos. Acórtalo y vuelve a preparar el Short."
    );
  }

  const finalDurationSec =
    durationMode === "manual" && boundedManualSeconds
      ? Math.max(Math.ceil(totalContentSec), Math.round(boundedManualSeconds))
      : Math.max(4, Math.ceil(totalContentSec));

  const finalProps: Record<string, unknown> = {
    ...updatedProps,
    ...(synced
      ? styleId === "what-happens-if"
        ? { stages: synced.scenes }
        : { scenes: synced.scenes }
      : {}),
    ...(watermark ? { watermark } : {}),
    highContrast,
    useAutoBroll,
    audioFile: `audio/${baseName}.mp3`,
    words: voiceover.words,
    durationInSeconds: finalDurationSec,
  };

  return {
    styleId,
    compositionId: built.compositionId,
    props: finalProps,
    voice: voiceover.voice,
    durationSec: finalDurationSec,
    wordCount: voiceover.words.length,
  };
}

let cachedServeUrl: string | null = null;
async function getBundleUrl(onProgress?: (p: number) => void): Promise<string> {
  // Always bundle cleanly when code or assets change so renders reflect latest public/ files
  const serveUrl = await bundle({
    entryPoint: path.resolve(ROOT_DIR, "src", "index.ts"),
    publicDir: path.resolve(ROOT_DIR, "public"),
    webpackOverride: (config) => enableTailwind(config),
    onProgress,
  });
  cachedServeUrl = serveUrl;
  return cachedServeUrl;
}

export async function renderCarouselSlides(params: {
  compositionId: string;
  props: Record<string, unknown>;
  baseName: string;
  serveUrl?: string;
}): Promise<{ folderName: string; slideUrls: string[] }> {
  const { compositionId, props, baseName } = params;
  const serveUrl = params.serveUrl || (await getBundleUrl());
  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps: props,
    chromiumOptions: { gl: "angle" },
  });

  const carouselFolderName = `${baseName}_carousel`;
  const carouselDir = path.join(OUT_DIR, carouselFolderName);
  fs.mkdirSync(carouselDir, { recursive: true });

  const sceneList = Array.isArray(props.scenes)
    ? (props.scenes as Array<Record<string, unknown>>)
    : Array.isArray(props.messages)
    ? (props.messages as Array<Record<string, unknown>>)
    : [];

  const slideFrames: number[] = [];
  if (Array.isArray(props.scenes) && sceneList.length > 0) {
    let cursorFrame = 0;
    for (const sc of sceneList.slice(0, 8)) {
      const durFrames = Math.max(15, Math.round((Number(sc.durationSec) || 3) * 30));
      const peakFrame = Math.min(
        composition.durationInFrames - 1,
        cursorFrame + Math.round(durFrames * 0.62)
      );
      slideFrames.push(peakFrame);
      cursorFrame += durFrames;
    }
  } else {
    const count = Math.min(7, Math.max(4, sceneList.length || 5));
    for (let i = 0; i < count; i++) {
      const f = Math.min(
        composition.durationInFrames - 1,
        Math.round(((i + 0.6) / count) * composition.durationInFrames)
      );
      slideFrames.push(f);
    }
  }

  const slideUrls: string[] = [];
  for (let i = 0; i < slideFrames.length; i++) {
    const slideName = `slide_${String(i + 1).padStart(2, "0")}.png`;
    await renderStill({
      composition,
      serveUrl,
      frame: slideFrames[i],
      output: path.join(carouselDir, slideName),
      imageFormat: "png",
      inputProps: props,
      chromiumOptions: { gl: "angle" },
    });
    slideUrls.push(`/out/${encodeURIComponent(carouselFolderName)}/${encodeURIComponent(slideName)}`);
  }

  return { folderName: carouselFolderName, slideUrls };
}

export async function executeVideoRenderJob(params: {
  compositionId: string;
  props: Record<string, unknown>;
  styleId: string;
  scriptText?: string;
  exportCarousel?: boolean;
  langSuffix?: string;
  forceLanguage?: "es" | "en" | "pt";
  autoPublish?: {
    youtube?: boolean;
    instagram?: boolean;
    tiktok?: boolean;
    youtubePrivacy?: "public" | "unlisted" | "private";
    tiktokMode?: "direct" | "inbox";
  };
  onStatus?: (progress: number, message: string) => void;
}) {
  const {
    compositionId,
    props,
    styleId,
    scriptText = "",
    exportCarousel = false,
    langSuffix = "",
    forceLanguage,
    autoPublish,
    onStatus,
  } = params;

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const safeSlug = (styleId || compositionId).replace(/[^a-zA-Z0-9_-]/g, "_");
  const suffix = langSuffix ? `_${langSuffix.toUpperCase()}` : "";
  const baseName = `${safeSlug}_${timestamp}${suffix}`;
  const filename = `${baseName}.mp4`;
  const outputLocation = path.join(OUT_DIR, filename);

  onStatus?.(0.05, `Empaquetando proyecto Remotion (${filename})...`);
  const serveUrl = await getBundleUrl((p) => {
    onStatus?.(Number((0.05 + p * 0.18).toFixed(2)), `Empaquetando (${Math.round(p * 100)}%)...`);
  });

  const socialPkg = buildSocialCopyPackage(props, styleId, scriptText, forceLanguage);
  const coverSpecs = buildShortCoverCopy(props, styleId, scriptText, socialPkg.language);
  const videoRenderProps: Record<string, unknown> = {
    ...props,
    styleId,
    coverHeadlineOverride: coverSpecs.headlineA,
    coverChannelBadge: coverSpecs.channelBadge,
  };

  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps: videoRenderProps,
    chromiumOptions: { gl: "angle" },
  });

  // Ensure vertical 1080x1920 (9:16) for YouTube Shorts / Reels / TikTok
  const verticalComposition = {
    ...composition,
    width: 1080,
    height: 1920,
  };
  const renderedSec = verticalComposition.durationInFrames / Math.max(1, verticalComposition.fps);
  if (renderedSec > 59) {
    console.warn(
      `⚠️ Aviso YouTube Shorts: ${filename} dura ${renderedSec.toFixed(1)}s (> 59s).`
    );
  }

  onStatus?.(0.24, `Renderizando MP4 1080x1920 a 30 fps (con PNG A en primeros 4 frames)...`);
  await renderMedia({
    composition: verticalComposition,
    serveUrl,
    codec: "h264",
    outputLocation,
    inputProps: videoRenderProps,
    chromiumOptions: { gl: "angle" },
    onProgress: ({ progress }) => {
      onStatus?.(
        Number((0.24 + progress * 0.56).toFixed(2)),
        `Renderizando MP4 (${Math.round(progress * 100)}%)...`
      );
    },
  });

  // Expressive mid-intro frame (>= frame 12, well past the 4-frame MP4 flash)
  const coverFrame = Math.min(
    Math.max(12, Math.floor(verticalComposition.durationInFrames * 0.22)),
    Math.max(12, verticalComposition.durationInFrames - 10)
  );

  // Render 3 A/B/C Viral Cover Variants (PNG A Alert, PNG B Question, PNG C Minimal)
  onStatus?.(0.82, "Generando 3 portadas virales 1080x1920 (PNG A / B / C)...");
  const pngFilename = `${baseName}.png`;
  const pngBFilename = `${baseName}_cover_question.png`;
  const pngCFilename = `${baseName}_cover_data.png`;

  const coverVariantsSpec: Array<{
    file: string;
    mode: "A" | "B" | "C";
    override: string;
  }> = [
    { file: pngFilename, mode: "A", override: coverSpecs.headlineA },
    { file: pngBFilename, mode: "B", override: coverSpecs.headlineB },
    { file: pngCFilename, mode: "C", override: coverSpecs.headlineC },
  ];

  for (const cov of coverVariantsSpec) {
    const covInputProps = {
      ...videoRenderProps,
      coverRenderMode: cov.mode,
      coverHeadlineOverride: cov.override,
      coverChannelBadge: coverSpecs.channelBadge,
    };
    const covComp = await selectComposition({
      serveUrl,
      id: compositionId,
      inputProps: covInputProps,
      chromiumOptions: { gl: "angle" },
    });
    const covVertical = { ...covComp, width: 1080, height: 1920 };
    await renderStill({
      composition: covVertical,
      serveUrl,
      frame: coverFrame,
      output: path.join(OUT_DIR, cov.file),
      imageFormat: "png",
      inputProps: covInputProps,
      chromiumOptions: { gl: "angle" },
    });
  }

  let carouselResult: { folderName: string; slideUrls: string[] } | undefined;
  if (exportCarousel) {
    onStatus?.(0.9, "Exportando carrusel de diapositivas PNG...");
    carouselResult = await renderCarouselSlides({
      compositionId,
      props,
      baseName,
      serveUrl,
    });
  }

  const txtFilename = `${baseName}.txt`;
  const txtLocation = path.join(OUT_DIR, txtFilename);
  const socialCopy = formatSocialCopyFile(socialPkg, styleId, scriptText);
  fs.writeFileSync(txtLocation, socialCopy, "utf8");

  const metaFilename = `${baseName}.meta.json`;
  fs.writeFileSync(
    path.join(OUT_DIR, metaFilename),
    JSON.stringify(
      {
        styleId,
        compositionId,
        script: scriptText || String(props.script || ""),
        props,
        socialPackage: socialPkg,
        coverVariants: coverVariantsSpec.map((c) => `/out/${encodeURIComponent(c.file)}`),
        carouselFolder: carouselResult?.folderName,
        carouselSlides: carouselResult?.slideUrls || [],
      },
      null,
      2
    ),
    "utf8"
  );

  const publishResults: Record<string, string> = {};
  if (autoPublish && (autoPublish.youtube || autoPublish.instagram || autoPublish.tiktok)) {
    onStatus?.(0.95, "Autopublicando en redes seleccionadas...");
    const primaryOption = socialPkg.options[0];
    const caption = primaryOption?.combined || `${socialPkg.topic}\n${socialPkg.hashtagsText}`;

    if (autoPublish.youtube) {
      try {
        const yt = await uploadVideoToYouTube({
          mp4Filename: filename,
          title: primaryOption?.title || socialPkg.topic,
          description: `${caption}\n\n${socialPkg.pinnedComment}`,
          tags: socialPkg.hashtags.map((h) => h.replace(/^#/, "")),
          privacyStatus: autoPublish.youtubePrivacy || "unlisted",
        });
        publishResults.youtube = yt.url;
      } catch (e) {
        publishResults.youtubeError = e instanceof Error ? e.message : String(e);
      }
    }
    if (autoPublish.instagram) {
      try {
        const ig = await publishToInstagram({
          mp4Filename: filename,
          caption,
          carouselPngUrls: carouselResult?.slideUrls,
        });
        publishResults.instagram = `${ig.mode}:${ig.id}`;
      } catch (e) {
        publishResults.instagramError = e instanceof Error ? e.message : String(e);
      }
    }
    if (autoPublish.tiktok) {
      try {
        const tt = await uploadVideoToTikTok({
          mp4Filename: filename,
          title: primaryOption?.title || socialPkg.topic,
          mode: autoPublish.tiktokMode || "inbox",
        });
        publishResults.tiktok = `${tt.mode}:${tt.publishId}`;
      } catch (e) {
        publishResults.tiktokError = e instanceof Error ? e.message : String(e);
      }
    }
  }

  return {
    filename,
    pngFilename,
    coverVariants: coverVariantsSpec.map((c) => `/out/${encodeURIComponent(c.file)}`),
    txtFilename,
    url: `/out/${encodeURIComponent(filename)}`,
    pngUrl: `/out/${encodeURIComponent(pngFilename)}`,
    txtUrl: `/out/${encodeURIComponent(txtFilename)}`,
    carouselSlides: carouselResult?.slideUrls || [],
    publishResults,
  };
}
