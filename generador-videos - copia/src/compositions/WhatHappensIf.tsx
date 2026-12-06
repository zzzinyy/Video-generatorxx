import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { WhatHappensIfProps, WhatHappensIfStage } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { GlobalVipAudio } from "../components/GlobalVipAudio";
import { HF_FONT_MONO, HF_FONT_SANS } from "../components/HyperFramesPolish";

function resolveMediaSource(mediaUrl?: string): string | null {
  if (!mediaUrl) return null;
  if (/^(https?:|data:|blob:)/i.test(mediaUrl)) return mediaUrl;
  return staticFile(mediaUrl.replace(/^\/+/, ""));
}

function getDangerColor(level: number, frame: number): { bar: string; glow: string; label: string } {
  if (level >= 78) {
    const blink = Math.sin(frame * 0.45) > 0;
    return {
      bar: blink ? "#EF4444" : "#DC2626",
      glow: blink ? "0 0 24px rgba(239,68,68,0.85)" : "0 0 12px rgba(220,38,38,0.45)",
      label: "CRÍTICO",
    };
  }
  if (level >= 50) {
    return {
      bar: "#FACC15",
      glow: "0 0 18px rgba(250,204,21,0.55)",
      label: "ALERTA",
    };
  }
  return {
    bar: "#22C55E",
    glow: "0 0 14px rgba(34,197,94,0.45)",
    label: "ESTABLE",
  };
}

export const WhatHappensIfComposition: React.FC<WhatHappensIfProps> = ({
  title = "¿Qué pasaría si...?",
  scenarioTitle = "Supervivencia POV",
  vitalLabel = "NIVEL DE PELIGRO",
  script = "",
  audioFile,
  words = [],
  durationInSeconds = 24,
  stages = [],
  watermark,
  highContrast = false,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeStages = useMemo<WhatHappensIfStage[]>(() => {
    if (stages && stages.length > 0) return stages;
    return [
      {
        id: "whi-default-1",
        narration: script || title,
        timeLabel: "0.5s",
        dangerLevel: 45,
        imagePrompt: "First-person POV hyperrealistic survival view",
        durationSec: durationInSeconds || 8,
      },
    ];
  }, [durationInSeconds, script, stages, title]);

  const stageTimeline = useMemo(() => {
    const rawFrames = safeStages.map((s) => Math.max(24, Math.round((s.durationSec || 4) * fps)));
    const totalRaw = rawFrames.reduce((a, b) => a + b, 0);
    let cursor = 0;
    return safeStages.map((s, idx) => {
      const start = cursor;
      const scaled =
        idx === safeStages.length - 1
          ? Math.max(15, durationInFrames - cursor)
          : Math.max(15, Math.round((rawFrames[idx] / Math.max(1, totalRaw)) * durationInFrames));
      cursor += scaled;
      return { stage: s, index: idx, startFrame: start, durationFrames: scaled };
    });
  }, [durationInFrames, fps, safeStages]);

  const activeEntry =
    stageTimeline.find(
      (item) => frame >= item.startFrame && frame < item.startFrame + item.durationFrames
    ) || stageTimeline[stageTimeline.length - 1];

  const stage = activeEntry.stage;
  const stageFrame = Math.max(0, frame - activeEntry.startFrame);
  const stageProgress = Math.min(1, stageFrame / Math.max(1, activeEntry.durationFrames));

  const prevDanger =
    activeEntry.index > 0 ? stageTimeline[activeEntry.index - 1].stage.dangerLevel : 20;
  const animatedDanger = Math.round(
    interpolate(Math.min(1, stageFrame / 18), [0, 1], [prevDanger, stage.dangerLevel])
  );
  const dangerColors = getDangerColor(animatedDanger, frame);

  const hudSpring = spring({
    frame: stageFrame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  // Immersive POV motion: slow push-in + subtle critical vibration when dangerLevel >= 72
  const zoomScale = interpolate(stageProgress, [0, 1], [1.03, 1.15]);
  const shakeIntensity = stage.dangerLevel >= 72 ? ((stage.dangerLevel - 65) / 35) * 7 : 0;
  const shakeX = shakeIntensity > 0 ? Math.sin(frame * 1.9) * shakeIntensity : 0;
  const shakeY = shakeIntensity > 0 ? Math.cos(frame * 2.3) * shakeIntensity * 0.7 : 0;

  const mediaSrc = resolveMediaSource(stage.mediaUrl);
  const isVideo = stage.mediaType === "video" || /\.(mp4|webm|mov)$/i.test(stage.mediaUrl || "");

  const impactFrame =
    stage.dangerLevel >= 75 && activeEntry.startFrame > 0 ? activeEntry.startFrame : null;

  const topTitle = coverHeadlineOverride && frame <= 24 ? coverHeadlineOverride : scenarioTitle || title;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#05070B",
        color: "#FFFFFF",
        fontFamily: HF_FONT_SANS,
        overflow: "hidden",
      }}
    >
      <VoiceoverAudio audioFile={audioFile} />
      <GlobalVipAudio
        musicStyle="tech"
        words={words}
        sceneStartFrame={activeEntry.startFrame}
        sceneFrame={stageFrame}
        impactFrame={impactFrame}
      />

      {/* POV Visual Stage */}
      <AbsoluteFill
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px) scale(${zoomScale})`,
          transformOrigin: "center center",
        }}
      >
        {mediaSrc ? (
          isVideo ? (
            <OffthreadVideo
              src={mediaSrc}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <Img
              src={mediaSrc}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )
        ) : (
          /* Cinematic Procedural POV Fallback when user hasn't uploaded custom image yet */
          <AbsoluteFill
            style={{
              background:
                animatedDanger >= 75
                  ? "radial-gradient(circle at 50% 45%, #3B0D14 0%, #16060B 55%, #05070B 100%)"
                  : animatedDanger >= 50
                  ? "radial-gradient(circle at 50% 45%, #2B210B 0%, #12100A 55%, #05070B 100%)"
                  : "radial-gradient(circle at 50% 45%, #0F232E 0%, #091219 55%, #05070B 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "240px 80px 320px",
            }}
          >
            {/* Subtle POV Horizon & Reticle */}
            <svg
              viewBox="0 0 1080 1920"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.25 }}
            >
              <line x1="0" y1="960" x2="1080" y2="960" stroke="#94A3B8" strokeWidth="2" strokeDasharray="10 14" />
              <line x1="540" y1="260" x2="540" y2="1660" stroke="#94A3B8" strokeWidth="2" strokeDasharray="10 14" />
              <circle cx="540" cy="960" r="240" fill="none" stroke={dangerColors.bar} strokeWidth="3" strokeDasharray="18 12" />
              <circle cx="540" cy="960" r="390" fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.4" />
            </svg>

            <div
              style={{
                border: `2px solid ${dangerColors.bar}55`,
                backgroundColor: "rgba(5, 8, 15, 0.72)",
                borderRadius: 28,
                padding: "32px 36px",
                maxWidth: 840,
                textAlign: "center",
                boxShadow: "0 20px 60px rgba(0,0,0,0.65)",
              }}
            >
              <div
                style={{
                  fontFamily: HF_FONT_MONO,
                  fontSize: 22,
                  fontWeight: 800,
                  color: dangerColors.bar,
                  letterSpacing: "0.14em",
                  marginBottom: 14,
                }}
              >
                POV · ETAPA {activeEntry.index + 1}/{stageTimeline.length} · {stage.timeLabel}
              </div>
              <div style={{ fontSize: 30, fontWeight: 700, color: "#E2E8F0", lineHeight: 1.35 }}>
                {stage.imagePrompt.slice(0, 140)}
                {stage.imagePrompt.length > 140 ? "..." : ""}
              </div>
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>

      {/* Atmospheric Dark Gradient & Danger Vignette */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0.18) 68%, rgba(0,0,0,0.88) 100%)",
          boxShadow:
            animatedDanger >= 75
              ? `inset 0 0 140px rgba(239, 68, 68, ${0.28 + Math.abs(Math.sin(frame * 0.35)) * 0.25})`
              : "inset 0 0 90px rgba(0,0,0,0.65)",
          pointerEvents: "none",
        }}
      />

      {/* TOP ANIMATED SURVIVAL HUD (Elapsed Clock + Vital Danger Bar) */}
      <div
        style={{
          position: "absolute",
          top: 72,
          left: 56,
          right: 56,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          zIndex: 30,
          transform: `translateY(${interpolate(hudSpring, [0, 1], [-18, 0])}px)`,
        }}
      >
        {/* Scenario Title Badge */}
        <div
          style={{
            alignSelf: "center",
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            border: "2px solid rgba(255,255,255,0.22)",
            borderRadius: 999,
            padding: "8px 24px",
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: "0.03em",
            textTransform: "uppercase",
            color: "#F8FAFC",
            maxWidth: "95%",
            textAlign: "center",
          }}
        >
          {topTitle}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "stretch",
            gap: 16,
            backgroundColor: highContrast ? "rgba(0,0,0,0.92)" : "rgba(9, 13, 22, 0.86)",
            border: `3px solid ${dangerColors.bar}`,
            borderRadius: 24,
            padding: "18px 24px",
            boxShadow: dangerColors.glow,
          }}
        >
          {/* Elapsed Time Clock */}
          <div
            style={{
              minWidth: 230,
              borderRight: "2px solid rgba(255,255,255,0.16)",
              paddingRight: 18,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontFamily: HF_FONT_MONO,
                fontSize: 18,
                fontWeight: 700,
                color: "#94A3B8",
                letterSpacing: "0.1em",
              }}
            >
              ⏱ TIEMPO
            </span>
            <span
              style={{
                fontFamily: HF_FONT_MONO,
                fontSize: 42,
                fontWeight: 950,
                color: "#FFFFFF",
                lineHeight: 1.05,
                marginTop: 4,
              }}
            >
              {stage.timeLabel}
            </span>
          </div>

          {/* Dynamic Danger / Vital Status Bar */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span
                style={{
                  fontFamily: HF_FONT_MONO,
                  fontSize: 20,
                  fontWeight: 800,
                  color: "#E2E8F0",
                  letterSpacing: "0.06em",
                }}
              >
                {vitalLabel}
              </span>
              <span
                style={{
                  fontFamily: HF_FONT_MONO,
                  fontSize: 24,
                  fontWeight: 950,
                  color: dangerColors.bar,
                }}
              >
                {animatedDanger}% · {dangerColors.label}
              </span>
            </div>

            <div
              style={{
                width: "100%",
                height: 24,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.14)",
                border: "2px solid rgba(255,255,255,0.28)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${animatedDanger}%`,
                  height: "100%",
                  backgroundColor: dangerColors.bar,
                  boxShadow: dangerColors.glow,
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Large Centered Subtitles */}
      <Subtitles
        words={words}
        script={script || safeStages.map((s) => s.narration).join(" ")}
        durationInSeconds={durationInSeconds}
        variant="word-pop-center"
        accentColor={dangerColors.bar}
      />

      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
