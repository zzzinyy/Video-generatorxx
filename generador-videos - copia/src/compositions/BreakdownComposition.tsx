import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BreakdownProps, BreakdownScene } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { GlobalVipAudio } from "../components/GlobalVipAudio";
import { AutoBrollCard } from "../components/AutoBrollCard";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { resolveActiveScene } from "../utils/sceneTimeline";
import {
  analyzeSentenceSemantics,
  SemanticIconId,
  SemanticVectorIcon,
} from "../utils/semanticIcons";
import {
  HF_FONT_MONO,
  HF_FONT_SANS,
  HyperFramesSceneMotion,
  VipAtmosphericOverlay,
} from "../components/HyperFramesPolish";

export const BreakdownComposition: React.FC<BreakdownProps> = ({
  title,
  objectTitle = "ANÁLISIS EN BLOQUES",
  script,
  audioFile,
  words,
  durationInSeconds,
  layers = [
    { number: "01", name: "Bloque Inicial", detail: "Base estructural del tema", color: "#38bdf8" },
    { number: "02", name: "Factor Central", detail: "Mecanismo de cambio principal", color: "#a855f7" },
    { number: "03", name: "Impacto Final", detail: "Consecuencia y resultado práctico", color: "#22c55e" },
  ],
  accentColor = "#38bdf8",
  isConceptual = false,
  scenes,
  watermark,
  highContrast = false,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<BreakdownScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "bd-fallback",
        durationSec: durationInSeconds || 8,
        mode: "exploded-overview",
        cameraAngle: "iso-wide",
        title,
        kicker: objectTitle,
        layers,
        flowNote: script,
        isConceptual,
      },
    ];
  }, [durationInSeconds, isConceptual, layers, objectTitle, scenes, script, title]);

  const { scene, sceneFrame, sceneStartFrame, sceneDurationFrames, sceneProgress, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const explodeSpring = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 95 },
  });

  const visibleLayers = (scene.layers || layers).slice(0, 3);
  const conceptualMode = scene.isConceptual ?? isConceptual;
  const focusedLayer =
    scene.focusLayerIndex !== undefined
      ? visibleLayers[scene.focusLayerIndex % visibleLayers.length]
      : undefined;

  const titleFontSize =
    scene.title.length > 48 ? 38 : scene.title.length > 30 ? 46 : 56;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: highContrast ? "#000000" : "#070a12",
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        color: "#ffffff",
        fontFamily: HF_FONT_SANS,
        filter: highContrast ? "contrast(1.14) saturate(1.1)" : undefined,
        padding: "106px 60px 288px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <VoiceoverAudio audioFile={audioFile} />
      <GlobalVipAudio
        musicStyle="tech"
        words={words}
        sceneStartFrame={sceneStartFrame}
        sceneFrame={sceneFrame}
      />
      <VipAtmosphericOverlay
        variant="dark-luxury"
        accentColor={accentColor}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="ANÁLISIS ESTRUCTURAL"
      />

      <HyperFramesSceneMotion
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        style={{ justifyContent: "space-between" }}
      >

      {/* Top Header with Adaptive Word-Wrap */}
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
            gap: 12,
          }}
        >
          <div
            style={{
              display: "inline-block",
              padding: "8px 18px",
              borderRadius: 999,
              border: `1.5px solid ${accentColor}`,
              color: accentColor,
              fontSize: 19,
              fontWeight: 800,
              letterSpacing: "0.14em",
            }}
          >
            {scene.kicker}
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#94a3b8", flexShrink: 0 }}>
            {sceneIndex + 1}/{totalScenes}
          </div>
        </div>
        <h1
          style={{
            fontSize: titleFontSize,
            fontWeight: 800,
            margin: 0,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            overflowWrap: "break-word",
            wordBreak: "normal",
            whiteSpace: "normal",
          }}
        >
          {coverHeadlineOverride && frame <= 24 ? coverHeadlineOverride : scene.title}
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

      {/* Main Stage: Hero Focus View OR Dynamic Non-Overlapping Block Stack */}
      {scene.mode === "focus-layer" && focusedLayer ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 28,
            padding: "20px 10px",
          }}
        >
          <div style={{ transform: `scale(${interpolate(explodeSpring, [0, 1], [0.78, 1.05])})` }}>
            <SemanticVectorIcon
              icon={
                (focusedLayer.icon as SemanticIconId) ||
                analyzeSentenceSemantics(`${focusedLayer.name} ${focusedLayer.detail}`).icon
              }
              size={250}
              variant="neon"
              accentColor={focusedLayer.color}
            />
          </div>

          <div
            style={{
              width: "100%",
              backgroundColor: "rgba(15, 23, 42, 0.92)",
              border: `3px solid ${focusedLayer.color}`,
              borderRadius: 28,
              padding: "28px 32px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
              opacity: explodeSpring,
              transform: `translateY(${interpolate(explodeSpring, [0, 1], [24, 0])}px)`,
            }}
          >
            <div
              style={{
                fontSize: 22,
                fontWeight: 900,
                color: focusedLayer.color,
                letterSpacing: "0.14em",
                marginBottom: 8,
              }}
            >
              BLOQUE {focusedLayer.number}
            </div>
            <div
              style={{
                fontSize: focusedLayer.name.length > 26 ? 30 : 36,
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.18,
                overflowWrap: "break-word",
                wordBreak: "normal",
              }}
            >
              {focusedLayer.name}
            </div>
            <div
              style={{
                fontSize: focusedLayer.detail.length > 75 ? 23 : 26,
                color: "rgba(226,232,240,0.88)",
                lineHeight: 1.38,
                marginTop: 12,
                overflowWrap: "break-word",
                wordBreak: "normal",
              }}
            >
              {focusedLayer.detail}
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap:
              scene.mode === "assembled"
                ? 14
                : scene.mode === "reassembled"
                ? Math.round(interpolate(sceneProgress, [0, 1], [34, 14]))
                : Math.round(interpolate(explodeSpring, [0, 1], [12, 30])),
            padding: "16px 0",
          }}
        >
          {visibleLayers.map((layer, idx) => {
            const itemSpring = spring({
              frame: Math.max(0, sceneFrame - idx * 6),
              fps,
              config: { damping: 14, stiffness: 105 },
            });

            const iconId =
              (layer.icon as SemanticIconId) ||
              analyzeSentenceSemantics(`${layer.name} ${layer.detail}`, idx).icon;

            const nameSize = layer.name.length > 28 ? 24 : 28;
            const detailSize = layer.detail.length > 75 ? 19 : 22;

            return (
              <div
                key={`${scene.id}-${layer.number}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  opacity: itemSpring,
                  transform: `translateY(${interpolate(itemSpring, [0, 1], [22, 0])}px)`,
                }}
              >
                {/* Left Visual: Hardware 2.5D Isometric Plate OR Conceptual Thematic Vector Icon */}
                {conceptualMode ? (
                  <div style={{ flexShrink: 0 }}>
                    <SemanticVectorIcon
                      icon={iconId}
                      size={156}
                      variant="neon"
                      accentColor={layer.color}
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      width: 190,
                      height: 145,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      perspective: 700,
                    }}
                  >
                    <div
                      style={{
                        width: 150,
                        height: 118,
                        borderRadius: 22,
                        background: `linear-gradient(135deg, ${layer.color}, rgba(15,23,42,0.92))`,
                        border: "3px solid rgba(255,255,255,0.7)",
                        boxShadow: "0 16px 0 rgba(15,23,42,0.9), 0 22px 32px rgba(0,0,0,0.6)",
                        transform:
                          scene.cameraAngle === "top-aerial"
                            ? "rotateX(24deg) rotateZ(-12deg)"
                            : "rotateX(48deg) rotateZ(-28deg)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <SemanticVectorIcon
                        icon={iconId}
                        size={74}
                        variant="neon"
                        accentColor={layer.color}
                      />
                    </div>
                  </div>
                )}

                {/* Connector Line */}
                <div
                  style={{
                    width: interpolate(itemSpring, [0, 1], [0, 28]),
                    height: 3,
                    backgroundColor: layer.color,
                    flexShrink: 0,
                  }}
                />

                {/* Right Text Card with Full Word-Wrap (Never Clips Words) */}
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    backgroundColor: "rgba(12, 16, 28, 0.82)",
                    backdropFilter: "blur(18px)",
                    WebkitBackdropFilter: "blur(18px)",
                    border: `1.5px solid ${layer.color}88`,
                    borderRadius: 22,
                    padding: "18px 22px",
                    boxShadow: "0 18px 38px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.12)",
                  }}
                >
                  <div
                    style={{
                      fontFamily: HF_FONT_MONO,
                      fontSize: 18,
                      fontWeight: 800,
                      color: layer.color,
                      letterSpacing: "0.14em",
                      marginBottom: 4,
                    }}
                  >
                    {layer.number}
                  </div>
                  <div
                    style={{
                      fontSize: nameSize,
                      fontWeight: 800,
                      color: "#ffffff",
                      lineHeight: 1.18,
                      overflowWrap: "break-word",
                      wordBreak: "normal",
                    }}
                  >
                    {layer.name}
                  </div>
                  <div
                    style={{
                      fontSize: detailSize,
                      color: "rgba(226,232,240,0.82)",
                      lineHeight: 1.32,
                      marginTop: 6,
                      overflowWrap: "break-word",
                      wordBreak: "normal",
                    }}
                  >
                    {layer.detail}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </HyperFramesSceneMotion>

      <Subtitles
        words={words}
        script={script}
        durationInSeconds={durationInSeconds}
        variant="bottom-pill"
        accentColor={accentColor}
      />
      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
