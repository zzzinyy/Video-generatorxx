import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { MinimalisticGraphicsProps, MinimalScene } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { GlobalVipAudio } from "../components/GlobalVipAudio";
import { AutoBrollCard } from "../components/AutoBrollCard";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { resolveActiveScene } from "../utils/sceneTimeline";
import { SemanticIconId, SemanticVectorIcon } from "../utils/semanticIcons";
import {
  HF_FONT_MONO,
  HF_FONT_SANS,
  HyperFramesSceneMotion,
  VipAtmosphericOverlay,
} from "../components/HyperFramesPolish";

export const MinimalisticGraphics: React.FC<MinimalisticGraphicsProps> = ({
  title,
  subtitle = "CLARIDAD EN MOVIMIENTO",
  script,
  audioFile,
  words,
  durationInSeconds,
  keyPoints = ["Menos ruido", "Más enfoque", "Impacto real"],
  visualMode = "bars",
  accentColor = "#ffffff",
  scenes,
  watermark,
  highContrast = false,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<MinimalScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "min-fallback",
        durationSec: durationInSeconds || 8,
        kicker: subtitle,
        headline: title,
        subline: script,
        visualMode,
        cameraScale: "wide",
        accentValue: "01",
        items: keyPoints,
      },
    ];
  }, [durationInSeconds, keyPoints, scenes, script, subtitle, title, visualMode]);

  const { scene, sceneFrame, sceneStartFrame, sceneDurationFrames, sceneProgress, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const vipAccent = accentColor && accentColor.toLowerCase() !== "#ffffff" ? accentColor : "#38bdf8";
  const punchBoost = sceneFrame < 10 ? (1 - spring({ frame: sceneFrame, fps, config: { damping: 14, stiffness: 200 } })) * 0.06 : 0;

  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const scaleFactor =
    scene.cameraScale === "closeup"
      ? interpolate(sceneProgress, [0, 1], [1.06, 1.15])
      : scene.cameraScale === "zoom-out"
      ? interpolate(sceneProgress, [0, 1], [1.12, 0.96])
      : scene.cameraScale === "aerial"
      ? 0.94
      : 1.0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: highContrast ? "#000000" : "#05070c",
        color: "#ffffff",
        fontFamily: HF_FONT_SANS,
        filter: highContrast ? "contrast(1.14) saturate(1.1)" : undefined,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "118px 76px 305px",
      }}
    >
      <VoiceoverAudio audioFile={audioFile} />
      <GlobalVipAudio
        musicStyle="ambient"
        words={words}
        sceneStartFrame={sceneStartFrame}
        sceneFrame={sceneFrame}
      />
      <VipAtmosphericOverlay
        variant="dark-luxury"
        accentColor={vipAccent}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="EDITORIAL STUDIO"
      />

      <HyperFramesSceneMotion
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        style={{ justifyContent: "space-between", alignItems: "center" }}
      >
      {/* Top minimal kicker + progress */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [20, 0])}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: HF_FONT_MONO,
            fontSize: 19,
            letterSpacing: "0.28em",
            color: vipAccent,
            textTransform: "uppercase",
            fontWeight: 700,
          }}
        >
          <span>{scene.kicker}</span>
          <span style={{ color: "rgba(255,255,255,0.35)" }}>·</span>
          <span style={{ color: "rgba(255,255,255,0.72)" }}>
            {String(sceneIndex + 1).padStart(2, "0")}/{String(totalScenes).padStart(2, "0")}
          </span>
        </div>
        <h1
          style={{
            fontSize:
              scene.headline.length > 36
                ? 50
                : scene.cameraScale === "closeup"
                ? 76
                : 62,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: "-0.03em",
            textAlign: "center",
            margin: 0,
            color: "#ffffff",
            overflowWrap: "break-word",
            wordBreak: "normal",
          }}
        >
          {coverHeadlineOverride && frame <= 24 ? coverHeadlineOverride : scene.headline}
        </h1>
      </div>

      {scene.brollImage && (
        <div style={{ width: "100%", display: "flex", justifyContent: "center", marginBottom: 8 }}>
          <AutoBrollCard
            src={scene.brollImage}
            label={scene.brollLabel}
            sceneFrame={sceneFrame}
            sceneDurationFrames={sceneDurationFrames}
            variant="dark"
          />
        </div>
      )}

      {/* Center Dynamic Visual Stage per Scene */}
      <div
        style={{
          width: "100%",
          height: scene.brollImage ? 340 : 620,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          transform: `scale(${(scaleFactor + punchBoost).toFixed(4)})`,
        }}
      >
        {scene.visualMode === "typographic-impact" && (
          <div style={{ textAlign: "center", opacity: enter }}>
            <div
              style={{
                fontSize: 210,
                fontWeight: 900,
                letterSpacing: "-0.06em",
                lineHeight: 0.9,
                color: "#ffffff",
              }}
            >
              {scene.accentValue || "01"}
            </div>
            <div
              style={{
                width: interpolate(enter, [0, 1], [0, 320]),
                height: 4,
                backgroundColor: accentColor,
                margin: "28px auto",
              }}
            />
            <div style={{ fontSize: 34, color: "rgba(255,255,255,0.75)", maxWidth: 740 }}>
              {scene.subline}
            </div>
          </div>
        )}

        {scene.visualMode === "bars" && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 26, height: 380 }}>
            {Array.from({ length: 9 }).map((_, i) => {
              const barSpring = spring({
                frame: Math.max(0, sceneFrame - i * 3),
                fps,
                config: { damping: 12, stiffness: 120 },
              });
              const wave = Math.sin(sceneFrame * 0.1 + i * 0.7) * 0.3 + 0.7;
              const h = 70 + barSpring * 290 * wave;
              return (
                <div
                  key={i}
                  style={{
                    width: 26,
                    height: h,
                    borderRadius: 999,
                    backgroundColor: i === 4 ? accentColor : "#ffffff",
                    opacity: i === 4 ? 1 : 0.68,
                  }}
                />
              );
            })}
          </div>
        )}

        {scene.visualMode === "dots" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 46 }}>
            {Array.from({ length: 12 }).map((_, i) => {
              const dotSpring = spring({
                frame: Math.max(0, sceneFrame - i * 2),
                fps,
                config: { damping: 12, stiffness: 130 },
              });
              const pulse = 1 + Math.sin(sceneFrame * 0.11 + i * 0.8) * 0.18;
              return (
                <div
                  key={i}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "50%",
                    backgroundColor: "#ffffff",
                    transform: `scale(${dotSpring * pulse})`,
                    opacity: (i + Math.floor(sceneFrame / 10)) % 4 === 0 ? 1 : 0.28,
                  }}
                />
              );
            })}
          </div>
        )}

        {scene.visualMode === "orbit" && (
          <div
            style={{
              width: 420,
              height: 420,
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 390,
                height: 390,
                borderRadius: "50%",
                border: "2px solid rgba(255,255,255,0.22)",
                position: "absolute",
              }}
            />
            <div
              style={{
                width: 230,
                height: 230,
                borderRadius: "50%",
                border: "2px solid rgba(255,255,255,0.48)",
                position: "absolute",
              }}
            />
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                backgroundColor: "#ffffff",
                transform: `scale(${enter})`,
              }}
            />
            {[0, 1, 2, 3].map((idx) => {
              const angle = sceneFrame * 0.05 + (idx * Math.PI * 2) / 4;
              const radius = idx % 2 === 0 ? 195 : 115;
              return (
                <div
                  key={idx}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    backgroundColor: accentColor,
                    position: "absolute",
                    transform: `translate(${Math.cos(angle) * radius}px, ${
                      Math.sin(angle) * radius
                    }px)`,
                  }}
                />
              );
            })}
          </div>
        )}

        {scene.visualMode === "counter-ring" && (
          <svg width="420" height="420" viewBox="0 0 220 220">
            <circle
              cx="110"
              cy="110"
              r="88"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="12"
            />
            <circle
              cx="110"
              cy="110"
              r="88"
              fill="none"
              stroke="#ffffff"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={553}
              strokeDashoffset={553 * (1 - Math.min(1, sceneProgress * 1.15))}
              transform="rotate(-90 110 110)"
            />
            <text
              x="110"
              y="122"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="48"
              fontWeight="900"
            >
              {scene.accentValue || `${Math.round(sceneProgress * 100)}%`}
            </text>
          </svg>
        )}

        {scene.visualMode === "split-compare" && (
          <div style={{ display: "flex", width: "100%", gap: 28, alignItems: "stretch" }}>
            <div
              style={{
                flex: 1,
                border: "2px solid rgba(255,255,255,0.22)",
                borderRadius: 28,
                padding: 36,
                opacity: 0.45,
                transform: `translateX(${interpolate(enter, [0, 1], [-40, 0])}px)`,
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 14 }}>RUIDO</div>
              <div style={{ fontSize: 38, fontWeight: 800 }}>Dispersión</div>
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: "#ffffff",
                color: "#000000",
                borderRadius: 28,
                padding: 36,
                transform: `translateX(${interpolate(enter, [0, 1], [40, 0])}px)`,
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 14 }}>PRECISIÓN</div>
              <div style={{ fontSize: 38, fontWeight: 900 }}>
                {scene.items?.[0] || "Enfoque"}
              </div>
            </div>
          </div>
        )}

        {scene.visualMode === "timeline-step" && (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 32 }}>
            {(scene.items || keyPoints).slice(0, 3).map((item, idx) => {
              const s = spring({
                frame: Math.max(0, sceneFrame - idx * 7),
                fps,
                config: { damping: 14, stiffness: 120 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 24,
                    opacity: s,
                    transform: `translateX(${interpolate(s, [0, 1], [-40, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: "50%",
                      border: "3px solid #ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 26,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <div style={{ flex: 1, height: 2, backgroundColor: "rgba(255,255,255,0.3)" }} />
                  <div style={{ fontSize: 36, fontWeight: 800 }}>{item}</div>
                </div>
              );
            })}
          </div>
        )}

        {scene.visualMode === "wave-line" && (
          <svg width="860" height="300" viewBox="0 0 860 300">
            <path
              d={`M 20 150 ${Array.from({ length: 28 })
                .map((_, i) => {
                  const x = 20 + i * 30;
                  const y = 150 + Math.sin(sceneFrame * 0.14 + i * 0.55) * 95;
                  return `L ${x} ${y.toFixed(1)}`;
                })
                .join(" ")}`}
              fill="none"
              stroke="#ffffff"
              strokeWidth="8"
              strokeLinecap="round"
            />
          </svg>
        )}

        {(scene.visualMode === "grid-pulse" || scene.visualMode === "closing-statement") && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, opacity: enter }}>
            {scene.semanticIcon && (
              <SemanticVectorIcon
                icon={scene.semanticIcon as SemanticIconId}
                size={190}
                variant="neon"
                accentColor="#ffffff"
              />
            )}
            <div
              style={{
                display: "inline-block",
                padding: "20px 40px",
                border: "3px solid #ffffff",
                borderRadius: 999,
                fontSize: 40,
                fontWeight: 900,
                letterSpacing: "-0.02em",
                textAlign: "center",
              }}
            >
              {scene.accentValue || "100%"} · {scene.items?.[0] || "CLAVE"}
            </div>
          </div>
        )}
      </div>

      {/* Minimalist Subline */}
      <div
        style={{
          fontSize: 30,
          fontWeight: 500,
          color: "rgba(255,255,255,0.74)",
          textAlign: "center",
          maxWidth: 820,
          lineHeight: 1.35,
          opacity: enter,
        }}
      >
        {scene.subline}
      </div>
      </HyperFramesSceneMotion>

      <Subtitles
        words={words}
        script={script}
        durationInSeconds={durationInSeconds}
        variant="minimal"
        accentColor={vipAccent}
      />
      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
