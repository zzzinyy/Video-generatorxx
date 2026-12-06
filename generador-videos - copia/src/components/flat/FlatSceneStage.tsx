import React from "react";
import { Easing, Img, interpolate, spring, staticFile } from "remotion";
import {
  FlatCardItem,
  FlatExplainerScene,
  FlatStickerKind,
  FlatStickerObject,
  FlatStickerSlot,
  WatermarkConfig,
} from "../../types/video";
import { stripMarkdown } from "../../utils/semanticIcons";
import { AutoBrollCard } from "../AutoBrollCard";
import { FlatStickerGraphic } from "./FlatStickerLibrary";

const INK = "#111111";
const RED = "#E63926";

interface CoordPoint {
  xPct: number;
  yPct: number;
}

function getDiagonalPoint(count: number, index: number): CoordPoint {
  const presets: Record<number, CoordPoint[]> = {
    1: [{ xPct: 50, yPct: 48 }],
    2: [
      { xPct: 26, yPct: 28 },
      { xPct: 74, yPct: 68 },
    ],
    3: [
      { xPct: 24, yPct: 22 },
      { xPct: 52, yPct: 48 },
      { xPct: 76, yPct: 74 },
    ],
    4: [
      { xPct: 24, yPct: 22 },
      { xPct: 76, yPct: 24 },
      { xPct: 28, yPct: 72 },
      { xPct: 74, yPct: 74 },
    ],
  };
  return presets[Math.min(4, Math.max(1, count))]?.[index] || { xPct: 50, yPct: 50 };
}

function getMotionTransform(
  motion: FlatStickerObject["motion"],
  sceneFrame: number,
  enterSpring: number,
  sceneProgress: number,
  index: number
): string {
  const baseScale = 0.72 + enterSpring * 0.28;
  const phase = sceneFrame * 0.1 + index * 1.4;
  switch (motion) {
    case "slide-right": {
      const enterSlide = interpolate(enterSpring, [0, 1], [-140, 0]);
      const cruise = interpolate(sceneProgress, [0, 1], [-18, 22]);
      const dy = Math.sin(phase * 1.2) * 8;
      return `translate(${(enterSlide + cruise).toFixed(1)}px, ${dy.toFixed(1)}px) scale(${baseScale.toFixed(3)})`;
    }
    case "bob": {
      const dy = Math.sin(phase * 1.3) * 12;
      const dx = Math.cos(phase * 0.7) * 6;
      const rot = Math.sin(phase * 0.9) * 2.8;
      return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${baseScale.toFixed(3)})`;
    }
    case "pulse": {
      const p = 1 + Math.sin(phase * 1.5) * 0.055;
      const dy = Math.sin(phase * 0.8) * 6;
      return `translateY(${dy.toFixed(1)}px) scale(${(baseScale * p).toFixed(3)})`;
    }
    case "swing": {
      const rot = Math.sin(phase * 1.2) * 6;
      const dy = Math.cos(phase * 0.9) * 6;
      return `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${baseScale.toFixed(3)})`;
    }
    case "none":
      return `scale(${baseScale.toFixed(3)})`;
    case "float":
    default: {
      const dy = Math.sin(phase) * 10;
      const dx = Math.sin(phase * 0.6) * 5;
      const rot = Math.cos(phase * 0.7) * 2;
      return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${baseScale.toFixed(3)})`;
    }
  }
}

const DynamicCardBadge: React.FC<{
  card: FlatCardItem;
  sceneFrame: number;
  sceneDurationFrames: number;
  fps: number;
  idx: number;
  hero?: boolean;
}> = ({ card, sceneFrame, sceneDurationFrames, fps, idx, hero = false }) => {
  const staggerStart = Math.min(
    Math.max(0, sceneDurationFrames - 18),
    Math.round((idx / 3) * sceneDurationFrames * 0.35)
  );
  const pop = spring({
    frame: Math.max(0, sceneFrame - staggerStart),
    fps,
    config: { damping: 11, stiffness: 160, mass: 0.7 },
  });

  const cleanTitle = stripMarkdown(card.title || "");
  const cleanValue = card.value ? stripMarkdown(card.value) : undefined;

  if (card.variant === "party") {
    const bg = card.accentColor || "#16A34A";
    const fg = card.textColor || "#FFFFFF";
    return (
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: `4.5px solid ${INK}`,
          borderRadius: 18,
          boxShadow: `6px 7px 0 ${INK}`,
          padding: hero ? "14px 32px" : "10px 26px",
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          transform: `scale(${0.75 + pop * 0.25}) rotate(${idx % 2 === 0 ? -1.4 : 1.4}deg)`,
          opacity: pop,
        }}
      >
        <span
          style={{
            backgroundColor: bg,
            color: fg,
            borderRadius: 10,
            border: `3px solid ${INK}`,
            padding: "4px 16px",
            fontSize: hero ? 42 : 34,
            fontWeight: 950,
            letterSpacing: "0.02em",
          }}
        >
          {cleanTitle}
        </span>
        {cleanValue && (
          <span style={{ fontSize: 24, fontWeight: 900, color: INK }}>{cleanValue}</span>
        )}
      </div>
    );
  }

  if (card.variant === "counter") {
    const start = card.counterStart ?? 0;
    const end = card.counterEnd ?? 100;
    const animProg = interpolate(
      sceneFrame,
      [staggerStart + 2, Math.max(staggerStart + 15, Math.round(sceneDurationFrames * 0.56))],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      }
    );
    const val = Math.round(start + (end - start) * animProg);
    const formatted = val.toLocaleString("es-ES");
    const displayText = `${card.counterPrefix ?? ""}${formatted}${card.counterSuffix ?? ""}`;
    const fontSize = hero ? (displayText.length > 10 ? 64 : 80) : displayText.length > 10 ? 44 : 56;

    return (
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: `5px solid ${INK}`,
          borderRadius: 22,
          boxShadow: `7px 8px 0 ${INK}`,
          padding: hero ? "18px 44px" : "12px 30px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `scale(${0.75 + pop * 0.25})`,
          opacity: pop,
          maxWidth: "92%",
          position: "relative",
        }}
      >
        {/* Subtle Key-Figure Sparkle Flashes */}
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          style={{
            position: "absolute",
            right: -14,
            top: -14,
            transform: `scale(${(0.75 + Math.sin(sceneFrame * 0.35) * 0.25).toFixed(2)})`,
            pointerEvents: "none",
          }}
        >
          <path d="M18 2 L22 14 L34 18 L22 22 L18 34 L14 22 L2 18 L14 14 Z" fill="#FACC15" stroke={INK} strokeWidth="2.5" />
        </svg>
        {cleanTitle && (
          <span
            style={{
              fontSize: hero ? 22 : 18,
              fontWeight: 900,
              color: RED,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: 4,
            }}
          >
            {cleanTitle}
          </span>
        )}
        <span
          style={{
            fontSize,
            fontWeight: 950,
            color: INK,
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1.02,
            whiteSpace: "nowrap",
          }}
        >
          {displayText}
        </span>
      </div>
    );
  }

  const isStamp = card.variant === "stamp";
  const bg = isStamp ? card.accentColor || RED : "#FFFFFF";
  const fg = isStamp ? card.textColor || "#FFFFFF" : INK;
  return (
    <div
      style={{
        backgroundColor: bg,
        color: fg,
        border: `4px solid ${INK}`,
        borderRadius: isStamp ? 12 : 16,
        boxShadow: `5px 6px 0 ${INK}`,
        padding: hero ? "12px 30px" : "8px 22px",
        fontSize: hero ? 34 : cleanTitle.length > 22 ? 22 : 28,
        fontWeight: 900,
        textDecoration: card.crossedOut ? "line-through" : "none",
        textDecorationColor: RED,
        textDecorationThickness: "4px",
        transform: `scale(${0.78 + pop * 0.22}) rotate(${isStamp ? -3 : idx % 2 === 0 ? -1 : 1}deg)`,
        opacity: pop,
        textAlign: "center",
        overflowWrap: "break-word",
        wordBreak: "normal",
        maxWidth: "88%",
      }}
    >
      {cleanTitle}
      {cleanValue ? ` ${cleanValue}` : ""}
    </div>
  );
};

export const SunburstBackdrop: React.FC<{ sceneFrame: number }> = ({ sceneFrame }) => {
  const rot = sceneFrame * 0.4;
  return (
    <div
      style={{
        position: "absolute",
        inset: -380,
        background:
          "repeating-conic-gradient(from 0deg, #F6BE8F 0deg 15deg, #FAF3DD 15deg 30deg)",
        transform: `rotate(${rot}deg)`,
        opacity: 0.92,
        pointerEvents: "none",
        zIndex: 1,
      }}
    />
  );
};

export const SunburstTransitionOverlay: React.FC<{
  sceneFrame: number;
  durationFrames?: number;
}> = ({ sceneFrame, durationFrames = 11 }) => {
  const t = Math.min(1, Math.max(0, sceneFrame / Math.max(1, durationFrames)));
  const rot = sceneFrame * 5.2;
  const opacity = interpolate(t, [0, 0.25, 1], [0.95, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(t, [0, 1], [0.85, 1.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (opacity <= 0.01) return null;
  return (
    <div
      style={{
        position: "absolute",
        inset: -420,
        background:
          "repeating-conic-gradient(from 0deg, rgba(246,190,143,0.92) 0deg 15deg, rgba(250,243,221,0.94) 15deg 30deg)",
        transform: `rotate(${rot}deg) scale(${scale.toFixed(3)})`,
        opacity,
        pointerEvents: "none",
        zIndex: 45,
      }}
    />
  );
};

const MagnifierSweepOverlay: React.FC<{ sceneFrame: number; sceneDurationFrames: number }> = ({
  sceneFrame,
  sceneDurationFrames,
}) => {
  const t = sceneFrame / Math.max(1, sceneDurationFrames);
  const enterOp = interpolate(sceneFrame, [4, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanX = 50 + Math.sin(t * Math.PI * 2.2) * 24;
  const scanY = 48 + Math.cos(t * Math.PI * 3.1) * 16;
  const tilt = Math.sin(sceneFrame * 0.1) * 7;

  return (
    <div
      style={{
        position: "absolute",
        left: `${scanX}%`,
        top: `${scanY}%`,
        transform: `translate(-50%, -50%) rotate(${tilt.toFixed(1)}deg)`,
        opacity: enterOp,
        pointerEvents: "none",
        zIndex: 28,
        filter: "drop-shadow(5px 7px 0px #111111)",
      }}
    >
      <svg width="164" height="164" viewBox="0 0 180 180">
        <line x1="112" y1="112" x2="162" y2="162" stroke={INK} strokeWidth="20" strokeLinecap="round" />
        <line x1="112" y1="112" x2="162" y2="162" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
        <circle cx="76" cy="76" r="48" fill="rgba(186, 230, 253, 0.42)" stroke={INK} strokeWidth="7" />
        <circle cx="76" cy="76" r="40" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeDasharray="18 46" />
        <path d="M52 58 A30 30 0 0 1 92 48" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      </svg>
    </div>
  );
};

export const FlatSceneStage: React.FC<{
  scene: FlatExplainerScene;
  sceneIndex?: number;
  sceneFrame: number;
  sceneDurationFrames: number;
  fps: number;
  watermark?: WatermarkConfig;
  renderHighlightedHeadline: (headline: string, keyword: string, enterSpring: number) => React.ReactNode;
}> = ({
  scene,
  sceneIndex = 0,
  sceneFrame,
  sceneDurationFrames,
  fps,
  watermark,
  renderHighlightedHeadline,
}) => {
  const layout = scene.layout || "diagonal-flow";
  const stageSpring = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 11, stiffness: 150, mass: 0.75 },
  });
  const sceneProgress = Math.min(1, sceneFrame / Math.max(1, sceneDurationFrames - 1));

  // Subtle progressive zoom + impact stamp shake (frames 7..16 when PROHIBIDO / X lands)
  const hasImpactOverlay =
    Boolean(scene.impactShake) ||
    Boolean(scene.objects?.some((o) => o.overlayBadge === "prohibited" || o.overlayBadge === "cross"));
  const shakeActive = hasImpactOverlay && sceneFrame >= 7 && sceneFrame <= 16;
  const shakeDecay = shakeActive ? 1 - (sceneFrame - 7) / 9 : 0;
  const shakeX = shakeActive ? Math.sin(sceneFrame * 2.9) * 11 * shakeDecay : 0;
  const shakeY = shakeActive ? Math.cos(sceneFrame * 3.4) * 8 * shakeDecay : 0;

  const isStaticFraming = layout === "sunburst-intro" || layout === "closing-card";
  // Punch-in 108% impact spring on the opening frames of punchy scenes or numerical counter beats
  const punchSpring = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 210, mass: 0.7 },
  });
  const hasCounterBeat = Boolean(scene.cards?.some((c) => c.variant === "counter"));
  const punchBoost = isStaticFraming ? 0 : (hasCounterBeat || hasImpactOverlay) ? (1 - punchSpring) * 0.08 : 0;
  const sceneZoom = isStaticFraming
    ? 1
    : (sceneIndex % 2 === 0
        ? interpolate(sceneProgress, [0, 1], [0.985, 1.045])
        : interpolate(sceneProgress, [0, 1], [1.035, 0.99])) + punchBoost;

  if (layout === "sunburst-intro") {
    const labelText = stripMarkdown(scene.sunburstLabel || "PASO A PASO");
    const sublabelText = stripMarkdown(scene.sunburstSublabel || "RESUMEN VISUAL");
    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: 310,
            height: 310,
            borderRadius: "50%",
            backgroundColor: "#FFFFFF",
            border: `7px solid ${INK}`,
            boxShadow: `0 12px 0 ${INK}, 0 24px 50px rgba(0,0,0,0.22)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            transform: `scale(${0.65 + stageSpring * 0.35}) rotate(${Math.sin(sceneFrame * 0.08) * 1.5}deg)`,
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              border: `3px solid ${INK}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              style={{
                fontSize: labelText.length > 10 ? 34 : 42,
                fontWeight: 950,
                lineHeight: 1.04,
                letterSpacing: "-0.03em",
                color: INK,
                textTransform: "uppercase",
                overflowWrap: "break-word",
              }}
            >
              {labelText}
            </div>
            <div
              style={{
                marginTop: 8,
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: "0.16em",
                color: RED,
                textTransform: "uppercase",
              }}
            >
              {sublabelText}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (layout === "closing-card") {
    const resolvedLogo =
      watermark?.enabled && watermark.type === "image" && watermark.imageSrc
        ? watermark.imageSrc.startsWith("data:") ||
          watermark.imageSrc.startsWith("http://") ||
          watermark.imageSrc.startsWith("https://")
          ? watermark.imageSrc
          : staticFile(watermark.imageSrc.replace(/^\/+/, ""))
        : null;

    const hasCustomWatermarkText = Boolean(
      watermark?.enabled && watermark.type === "text" && watermark.text?.trim()
    );

    const closeTitle = stripMarkdown(scene.headline || "Resumen");
    const closeSize = closeTitle.length > 52 ? 42 : closeTitle.length > 34 ? 50 : 58;
    const thematicIcon: FlatStickerKind =
      scene.closingIcon || scene.objects?.[0]?.kind || "shield-check";

    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 36,
          padding: "20px 12px",
          zIndex: 10,
          transform: `scale(${0.88 + stageSpring * 0.12})`,
        }}
      >
        <div
          style={{
            width: 224,
            height: 224,
            borderRadius: "50%",
            backgroundColor: "#FFFFFF",
            border: `6px solid ${INK}`,
            boxShadow: `0 10px 0 ${INK}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            padding: 18,
            textAlign: "center",
          }}
        >
          {resolvedLogo ? (
            <Img src={resolvedLogo} style={{ width: "86%", height: "86%", objectFit: "contain" }} />
          ) : hasCustomWatermarkText ? (
            <div
              style={{
                fontSize: (watermark?.text?.length || 0) > 10 ? 28 : 34,
                fontWeight: 950,
                lineHeight: 1.08,
                color: INK,
                overflowWrap: "break-word",
                maxWidth: "100%",
              }}
            >
              {stripMarkdown(watermark!.text)}
            </div>
          ) : (
            <FlatStickerGraphic
              kind={thematicIcon}
              size={140}
              regionIds={scene.objects?.[0]?.regionIds}
              sceneFrame={sceneFrame}
              progress={1}
            />
          )}
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: closeSize,
            fontWeight: 950,
            lineHeight: 1.24,
            letterSpacing: "-0.025em",
            color: INK,
            textAlign: "center",
            overflowWrap: "break-word",
            wordBreak: "normal",
            whiteSpace: "normal",
            maxWidth: "100%",
          }}
        >
          {renderHighlightedHeadline(closeTitle, stripMarkdown(scene.highlightedKeyword), stageSpring)}
        </h2>

        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: `4px solid ${INK}`,
            borderRadius: 18,
            boxShadow: `5px 6px 0 ${INK}`,
            padding: "14px 28px",
            fontSize: 26,
            fontWeight: 900,
            color: INK,
            textAlign: "center",
            lineHeight: 1.3,
            maxWidth: 840,
            overflowWrap: "break-word",
          }}
        >
          {stripMarkdown(scene.sourcesLine || "¿Qué opinas sobre esto? Te leo en comentarios 👇")}
        </div>
      </div>
    );
  }

  if (layout === "poll-card") {
    const options =
      scene.pollOptions && scene.pollOptions.length >= 2
        ? scene.pollOptions.slice(0, 3)
        : ["Sí", "No", "Depende"];
    const letters = ["A", "B", "C"];
    const chosenIdx = sceneIndex % 2 === 0 ? 0 : Math.min(2, options.length - 1);

    const clickFrame = Math.max(16, Math.round(sceneDurationFrames * 0.42));
    const moveT = interpolate(sceneFrame, [4, clickFrame - 3], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
    const isClicked = sceneFrame >= clickFrame;
    const clickPress =
      sceneFrame >= clickFrame - 2 && sceneFrame <= clickFrame + 4
        ? interpolate(sceneFrame, [clickFrame - 2, clickFrame + 1, clickFrame + 4], [1, 0.82, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 1;
    const rippleT = isClicked
      ? interpolate(sceneFrame, [clickFrame, clickFrame + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

    const targetYOffset = chosenIdx === 0 ? 18 : chosenIdx === 1 ? 50 : 82;
    const cursorX = interpolate(moveT, [0, 1], [86, 74]);
    const cursorY = interpolate(moveT, [0, 1], [94, targetYOffset]);

    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          zIndex: 10,
          transform: `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) scale(${sceneZoom.toFixed(4)})`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 860,
            backgroundColor: "#FFFFFF",
            border: `5px solid ${INK}`,
            borderRadius: 28,
            boxShadow: `8px 10px 0 ${INK}`,
            padding: "28px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 4,
            }}
          >
            <span
              style={{
                backgroundColor: RED,
                color: "#FFFFFF",
                border: `3.5px solid ${INK}`,
                borderRadius: 999,
                padding: "6px 18px",
                fontSize: 20,
                fontWeight: 950,
                letterSpacing: "0.08em",
              }}
            >
              ENCUESTA RÁPIDA
            </span>
            <span style={{ fontSize: 20, fontWeight: 900, color: "#475569" }}>
              ELIGE UNA OPCIÓN
            </span>
          </div>

          <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16 }}>
            {options.map((optText, idx) => {
              const delay = Math.round((idx / 3) * 10);
              const pop = spring({
                frame: Math.max(0, sceneFrame - delay),
                fps,
                config: { damping: 12, stiffness: 160 },
              });
              const selected = isClicked && idx === chosenIdx;
              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    backgroundColor: selected ? "#22C55E" : "#FAF3DD",
                    border: `4.5px solid ${INK}`,
                    borderRadius: 18,
                    boxShadow: selected ? `3px 4px 0 ${INK}` : `5px 6px 0 ${INK}`,
                    padding: "18px 24px",
                    opacity: pop,
                    transform: `translateY(${interpolate(pop, [0, 1], [16, 0])}px) scale(${
                      selected ? clickPress : 1
                    })`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <span
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        backgroundColor: selected ? "#FFFFFF" : idx === 0 ? "#2563EB" : idx === 1 ? RED : "#FACC15",
                        color: selected || idx === 2 ? INK : "#FFFFFF",
                        border: `3.5px solid ${INK}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 26,
                        fontWeight: 950,
                      }}
                    >
                      {letters[idx]}
                    </span>
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 950,
                        color: selected ? "#FFFFFF" : INK,
                      }}
                    >
                      {letters[idx]}: {stripMarkdown(optText)}
                    </span>
                  </div>

                  {selected && (
                    <span
                      style={{
                        backgroundColor: "#FFFFFF",
                        color: "#16A34A",
                        border: `3.5px solid ${INK}`,
                        borderRadius: 999,
                        padding: "4px 14px",
                        fontSize: 22,
                        fontWeight: 950,
                      }}
                    >
                      ✓ VOTO
                    </span>
                  )}
                </div>
              );
            })}

            {/* Animated Vector Cursor Clicking Option */}
            <div
              style={{
                position: "absolute",
                left: `${cursorX}%`,
                top: `${cursorY}%`,
                transform: `translate(-20%, -15%) scale(${clickPress.toFixed(3)})`,
                pointerEvents: "none",
                zIndex: 20,
              }}
            >
              {rippleT > 0 && rippleT < 1 && (
                <div
                  style={{
                    position: "absolute",
                    left: -24,
                    top: -24,
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    border: `4px solid ${RED}`,
                    opacity: 1 - rippleT,
                    transform: `scale(${0.6 + rippleT * 1.4})`,
                  }}
                />
              )}
              <svg width="64" height="64" viewBox="0 0 64 64" style={{ filter: "drop-shadow(3px 4px 0px #111111)" }}>
                <polygon
                  points="10,6 10,50 22,38 32,56 40,52 30,34 46,34"
                  fill="#FFFFFF"
                  stroke={INK}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (layout === "summary-grid") {
    const items = scene.summaryItems || [];
    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 20,
          zIndex: 10,
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: items.length >= 3 ? "1fr 1fr" : "1fr",
            gap: 20,
            width: "100%",
          }}
        >
          {items.slice(0, 4).map((item, idx) => {
            const delay = Math.round((idx / Math.max(1, items.length)) * sceneDurationFrames * 0.45);
            const cardPop = spring({
              frame: Math.max(0, sceneFrame - delay),
              fps,
              config: { damping: 12, stiffness: 150 },
            });
            const cleanItemText = stripMarkdown(item.text);
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: "#FFFFFF",
                  border: `4.5px solid ${INK}`,
                  borderRadius: 22,
                  boxShadow: `6px 8px 0 ${INK}`,
                  padding: "22px 18px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 14,
                  opacity: cardPop,
                  transform: `translateY(${interpolate(cardPop, [0, 1], [24, 0])}px) scale(${0.86 + cardPop * 0.14})`,
                }}
              >
                <FlatStickerGraphic
                  kind={item.icon}
                  size={128}
                  color={item.color}
                  sceneFrame={sceneFrame}
                  progress={sceneProgress}
                />
                <div
                  style={{
                    fontSize: cleanItemText.length > 22 ? 24 : 28,
                    fontWeight: 950,
                    lineHeight: 1.18,
                    color: INK,
                    textAlign: "center",
                    overflowWrap: "break-word",
                    wordBreak: "normal",
                    maxWidth: "100%",
                  }}
                >
                  {cleanItemText}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (layout === "comparison-rows" && scene.comparisonRows && scene.comparisonRows.length > 0) {
    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 18,
          zIndex: 10,
        }}
      >
        {scene.comparisonRows.slice(0, 4).map((row, idx) => {
          const delay = Math.round((idx / 4) * sceneDurationFrames * 0.45);
          const rowPop = spring({
            frame: Math.max(0, sceneFrame - delay),
            fps,
            config: { damping: 12, stiffness: 150 },
          });
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
                opacity: rowPop,
                transform: `translateX(${interpolate(rowPop, [0, 1], [-36, 0])}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  border: `4px solid ${INK}`,
                  borderRadius: 16,
                  boxShadow: `5px 6px 0 ${INK}`,
                  padding: "14px 22px",
                  fontSize: row.leftLabel.length > 18 ? 22 : 26,
                  fontWeight: 900,
                  color: INK,
                  minWidth: 250,
                  maxWidth: 440,
                  overflowWrap: "break-word",
                }}
              >
                {stripMarkdown(row.leftLabel)}
              </div>

              <div style={{ fontSize: 34, fontWeight: 950, color: INK }}>→</div>

              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  justifyContent: "flex-start",
                  minWidth: 0,
                }}
              >
                {row.rightIcons && row.rightIcons.length > 0 ? (
                  row.rightIcons.slice(0, 4).map((ic, iIdx) => (
                    <FlatStickerGraphic
                      key={iIdx}
                      kind={ic}
                      size={74}
                      sceneFrame={sceneFrame}
                      progress={sceneProgress}
                    />
                  ))
                ) : (
                  <div
                    style={{
                      backgroundColor: row.isDenied ? RED : "#FFFFFF",
                      color: row.isDenied ? "#FFFFFF" : INK,
                      border: `4px solid ${INK}`,
                      borderRadius: 14,
                      boxShadow: `4px 5px 0 ${INK}`,
                      padding: "10px 18px",
                      fontSize: 24,
                      fontWeight: 900,
                      overflowWrap: "break-word",
                    }}
                  >
                    {stripMarkdown(row.rightText || "✓")}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const objects =
    scene.objects && scene.objects.length > 0
      ? scene.objects
      : [
          {
            kind: "document" as FlatStickerKind,
            slot: "center" as FlatStickerSlot,
            motion: "float" as const,
            scale: 1,
          },
        ];

  // LAYOUT A: Horizontal Comparison (Left vs Right)
  if (layout === "horizontal-compare") {
    const leftObj = objects[0];
    const rightObj = objects[1] ?? objects[0];
    const leftPop = spring({ frame: sceneFrame, fps, config: { damping: 11, stiffness: 155 } });
    const midDelay = Math.round(sceneDurationFrames * 0.2);
    const midPop = spring({
      frame: Math.max(0, sceneFrame - midDelay),
      fps,
      config: { damping: 10, stiffness: 170 },
    });
    const rightDelay = Math.round(sceneDurationFrames * 0.34);
    const rightPop = spring({
      frame: Math.max(0, sceneFrame - rightDelay),
      fps,
      config: { damping: 11, stiffness: 155 },
    });

    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          zIndex: 10,
          position: "relative",
          transform: `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) scale(${sceneZoom.toFixed(4)})`,
        }}
      >
        {scene.scanWithMagnifier && (
          <MagnifierSweepOverlay sceneFrame={sceneFrame} sceneDurationFrames={sceneDurationFrames} />
        )}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          {/* Left Panel */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#FFFFFF",
              border: `5px solid ${INK}`,
              borderRadius: 26,
              boxShadow: `7px 8px 0 ${INK}`,
              padding: "26px 16px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
              opacity: leftPop,
              transform: `translateX(${interpolate(leftPop, [0, 1], [-50, 0])}px)`,
            }}
          >
            <div style={getMotionStyle(leftObj.motion, sceneFrame, leftPop, sceneProgress, 0)}>
              <FlatStickerGraphic
                kind={leftObj.kind}
                size={215}
                label={leftObj.label ? stripMarkdown(leftObj.label) : undefined}
                color={leftObj.color}
                regionIds={leftObj.regionIds}
                overlayBadge={leftObj.overlayBadge}
                overlayText={leftObj.overlayText}
                mood={leftObj.mood}
                sceneFrame={sceneFrame}
                progress={sceneProgress}
              />
            </div>
            {scene.compareLeftLabel && (
              <div
                style={{
                  fontSize: 25,
                  fontWeight: 950,
                  color: INK,
                  textAlign: "center",
                  overflowWrap: "break-word",
                }}
              >
                {stripMarkdown(scene.compareLeftLabel)}
              </div>
            )}
          </div>

          {/* Center VS / Arrow Pill */}
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: "50%",
              backgroundColor: RED,
              border: `4.5px solid ${INK}`,
              boxShadow: `4px 5px 0 ${INK}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: scene.compareSymbol === "VS" ? 28 : 38,
              fontWeight: 950,
              flexShrink: 0,
              transform: `scale(${0.5 + midPop * 0.5})`,
              opacity: midPop,
            }}
          >
            {scene.compareSymbol || "VS"}
          </div>

          {/* Right Panel */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#FFFFFF",
              border: `5px solid ${INK}`,
              borderRadius: 26,
              boxShadow: `7px 8px 0 ${INK}`,
              padding: "26px 16px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
              opacity: rightPop,
              transform: `translateX(${interpolate(rightPop, [0, 1], [50, 0])}px)`,
            }}
          >
            <div style={getMotionStyle(rightObj.motion, sceneFrame, rightPop, sceneProgress, 1)}>
              <FlatStickerGraphic
                kind={rightObj.kind}
                size={215}
                label={rightObj.label ? stripMarkdown(rightObj.label) : undefined}
                color={rightObj.color}
                regionIds={rightObj.regionIds}
                overlayBadge={rightObj.overlayBadge}
                overlayText={rightObj.overlayText}
                mood={rightObj.mood}
                sceneFrame={sceneFrame}
                progress={sceneProgress}
              />
            </div>
            {scene.compareRightLabel && (
              <div
                style={{
                  fontSize: 25,
                  fontWeight: 950,
                  color: INK,
                  textAlign: "center",
                  overflowWrap: "break-word",
                }}
              >
                {stripMarkdown(scene.compareRightLabel)}
              </div>
            )}
          </div>
        </div>

        {scene.cards && scene.cards.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
            {scene.cards.slice(0, 2).map((c, i) => (
              <DynamicCardBadge
                key={i}
                card={c}
                sceneFrame={sceneFrame}
                sceneDurationFrames={sceneDurationFrames}
                fps={fps}
                idx={i}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // LAYOUT B: Hero Counter Top + Central Group of 3 Stickers Below
  if (layout === "hero-counter-top") {
    const heroCard: FlatCardItem = scene.cards?.[0] ?? {
      title: stripMarkdown(scene.stickerBadge || "DATO CLAVE"),
      value: stripMarkdown(scene.compareRightLabel || "100%"),
      variant: "pill",
    };
    const rowItems = objects.slice(0, 3);
    while (rowItems.length < 3) {
      rowItems.push({
        kind: rowItems.length === 1 ? "pawn-citizen" : "bar-chart",
        slot: "center",
        motion: "bob",
      });
    }

    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
          zIndex: 10,
          position: "relative",
          transform: `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) scale(${sceneZoom.toFixed(4)})`,
        }}
      >
        {scene.scanWithMagnifier && (
          <MagnifierSweepOverlay sceneFrame={sceneFrame} sceneDurationFrames={sceneDurationFrames} />
        )}
        <DynamicCardBadge
          card={heroCard}
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          fps={fps}
          idx={0}
          hero
        />

        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 28,
          }}
        >
          {rowItems.map((obj, idx) => {
            const delay = Math.round(((idx + 1) / 4) * sceneDurationFrames * 0.48);
            const pop = spring({
              frame: Math.max(0, sceneFrame - delay),
              fps,
              config: { damping: 10, stiffness: 155 },
            });
            return (
              <div
                key={idx}
                style={{
                  opacity: pop,
                  transform: getMotionTransform(obj.motion, sceneFrame, pop, sceneProgress, idx),
                }}
              >
                <FlatStickerGraphic
                  kind={obj.kind}
                  size={215}
                  label={obj.label ? stripMarkdown(obj.label) : undefined}
                  color={obj.color}
                  regionIds={obj.regionIds}
                  overlayBadge={obj.overlayBadge}
                  overlayText={obj.overlayText}
                  mood={obj.mood}
                  sceneFrame={sceneFrame}
                  progress={sceneProgress}
                />
              </div>
            );
          })}
        </div>

        {scene.cards && scene.cards.length > 1 && (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
            {scene.cards.slice(1, 3).map((c, i) => (
              <DynamicCardBadge
                key={i}
                card={c}
                sceneFrame={sceneFrame}
                sceneDurationFrames={sceneDurationFrames}
                fps={fps}
                idx={i + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // LAYOUT C: Highlighted Card with Bullet Points / Mini Bars + Hero Sticker
  if (layout === "feature-card-list") {
    const heroObj = objects[0];
    const points =
      scene.featurePoints && scene.featurePoints.length > 0
        ? scene.featurePoints
        : [
            stripMarkdown(scene.headline),
            stripMarkdown(scene.stickerBadge || "Punto clave"),
          ];

    return (
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          zIndex: 10,
          position: "relative",
          transform: `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) scale(${sceneZoom.toFixed(4)})`,
        }}
      >
        {scene.scanWithMagnifier && (
          <MagnifierSweepOverlay sceneFrame={sceneFrame} sceneDurationFrames={sceneDurationFrames} />
        )}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 24,
            opacity: stageSpring,
            transform: getMotionTransform(heroObj.motion, sceneFrame, stageSpring, sceneProgress, 0),
          }}
        >
          <FlatStickerGraphic
            kind={heroObj.kind}
            size={235}
            label={heroObj.label ? stripMarkdown(heroObj.label) : undefined}
            color={heroObj.color}
            regionIds={heroObj.regionIds}
            overlayBadge={heroObj.overlayBadge}
            overlayText={heroObj.overlayText}
            mood={heroObj.mood}
            sceneFrame={sceneFrame}
            progress={sceneProgress}
          />
          {objects[1] && (
            <FlatStickerGraphic
              kind={objects[1].kind}
              size={185}
              label={objects[1].label ? stripMarkdown(objects[1].label) : undefined}
              color={objects[1].color}
              regionIds={objects[1].regionIds}
              overlayBadge={objects[1].overlayBadge}
              overlayText={objects[1].overlayText}
              mood={objects[1].mood}
              sceneFrame={sceneFrame}
              progress={sceneProgress}
            />
          )}
        </div>

        <div
          style={{
            width: "100%",
            backgroundColor: "#FFFFFF",
            border: `5px solid ${INK}`,
            borderRadius: 24,
            boxShadow: `7px 8px 0 ${INK}`,
            padding: "24px 28px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {points.slice(0, 3).map((pt, idx) => {
            const delay = Math.round(((idx + 1) / 4) * sceneDurationFrames * 0.48);
            const ptPop = spring({
              frame: Math.max(0, sceneFrame - delay),
              fps,
              config: { damping: 12, stiffness: 150 },
            });
            const cleanPt = stripMarkdown(pt);
            const barWidthPct = 48 + ((idx * 19 + 30) % 48);
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  opacity: ptPop,
                  transform: `translateX(${interpolate(ptPop, [0, 1], [-24, 0])}px)`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      backgroundColor: idx === 0 ? RED : "#FACC15",
                      color: idx === 0 ? "#FFFFFF" : INK,
                      border: `3px solid ${INK}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 16,
                      fontWeight: 950,
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span
                    style={{
                      fontSize: cleanPt.length > 36 ? 22 : 26,
                      fontWeight: 900,
                      color: INK,
                      lineHeight: 1.2,
                      overflowWrap: "break-word",
                      flex: 1,
                    }}
                  >
                    {cleanPt}
                  </span>
                </div>
                <div
                  style={{
                    height: 10,
                    width: "100%",
                    backgroundColor: "#F1F5F9",
                    borderRadius: 999,
                    border: `2px solid ${INK}`,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${barWidthPct * ptPop}%`,
                      backgroundColor: idx === 0 ? RED : idx === 1 ? "#2563EB" : "#22C55E",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // LAYOUT D: Diagonal Flow with Connector Arrows OR Schedule Timeline
  const count = objects.length;
  const baseObjSize = count === 1 ? 310 : count === 2 ? 245 : count === 3 ? 215 : 192;
  const placedCoords = objects.map((_, idx) => getDiagonalPoint(count, idx));

  const renderScheduleBar = () => {
    if (layout !== "schedule-timeline" || !scene.scheduleBar) return null;
    const bar = scene.scheduleBar;
    const minH = bar.rangeLabels[0] ?? 6;
    const maxH = bar.rangeLabels[bar.rangeLabels.length - 1] ?? 24;
    const span = Math.max(1, maxH - minH);
    const activeLeftPct = ((bar.activeFrom - minH) / span) * 100;
    const activeWidthPct = ((bar.activeTo - bar.activeFrom) / span) * 100;
    const hiLeftPct =
      bar.highlightFrom !== undefined ? ((bar.highlightFrom - minH) / span) * 100 : null;
    const hiWidthPct =
      bar.highlightFrom !== undefined && bar.highlightTo !== undefined
        ? ((bar.highlightTo - bar.highlightFrom) / span) * 100
        : 0;

    return (
      <div
        style={{
          width: "100%",
          padding: "8px 10px 12px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          opacity: stageSpring,
          transform: `translateY(${interpolate(stageSpring, [0, 1], [-18, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "flex-end", paddingRight: 18 }}>
          <div
            style={{
              backgroundColor: RED,
              color: "#FFFFFF",
              border: `3.5px solid ${INK}`,
              borderRadius: 12,
              boxShadow: `4px 4px 0 ${INK}`,
              padding: "6px 18px",
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: "0.04em",
            }}
          >
            {stripMarkdown(bar.badgeText)}
          </div>
        </div>
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 48,
            backgroundColor: "#FFFFFF",
            border: `4.5px solid ${INK}`,
            borderRadius: 14,
            boxShadow: `5px 6px 0 ${INK}`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: `${activeLeftPct}%`,
              width: `${activeWidthPct * stageSpring}%`,
              top: 0,
              bottom: 0,
              backgroundColor: "#2563EB",
              borderRight: `3.5px solid ${INK}`,
              borderLeft: `3.5px solid ${INK}`,
            }}
          />
          {hiLeftPct !== null && hiWidthPct > 0 && (
            <div
              style={{
                position: "absolute",
                left: `${hiLeftPct}%`,
                width: `${hiWidthPct * stageSpring}%`,
                top: 0,
                bottom: 0,
                backgroundColor: "#FACC15",
                borderRight: `3.5px solid ${INK}`,
                borderLeft: `3.5px solid ${INK}`,
              }}
            />
          )}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "0 6px",
            fontSize: 22,
            fontWeight: 900,
            color: INK,
          }}
        >
          {bar.rangeLabels.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        flex: 1,
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 0",
        zIndex: 10,
        position: "relative",
        transform: `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) scale(${sceneZoom.toFixed(4)})`,
      }}
    >
      {scene.scanWithMagnifier && (
        <MagnifierSweepOverlay sceneFrame={sceneFrame} sceneDurationFrames={sceneDurationFrames} />
      )}
      {renderScheduleBar()}

      {scene.brollImage && (
        <div style={{ width: "100%", display: "flex", justifyContent: "center", marginBottom: 12, zIndex: 14 }}>
          <AutoBrollCard
            src={scene.brollImage}
            label={scene.brollLabel}
            sceneFrame={sceneFrame}
            sceneDurationFrames={sceneDurationFrames}
            variant="sticker"
          />
        </div>
      )}

      <div
        style={{
          position: "relative",
          width: "100%",
          flex: 1,
          minHeight: 540,
        }}
      >
        {placedCoords.length >= 2 && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 1,
            }}
          >
            <defs>
              <marker
                id={`arrowHead-${scene.id}`}
                markerWidth="5"
                markerHeight="5"
                refX="3.5"
                refY="2.5"
                orient="auto"
              >
                <polygon points="0 0, 5 2.5, 0 5" fill={RED} />
              </marker>
            </defs>
            {placedCoords.slice(0, -1).map((from, i) => {
              const to = placedCoords[i + 1];
              const nextDelay = Math.round(
                ((i + 1) / Math.max(1, count)) * sceneDurationFrames * 0.52
              );
              const drawProgress = interpolate(
                sceneFrame,
                [Math.max(0, nextDelay - 6), nextDelay + 14],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              );
              const midX = (from.xPct + to.xPct) / 2;
              const midY = (from.yPct + to.yPct) / 2 - (i % 2 === 0 ? 9 : -9);
              const pathD = `M ${from.xPct} ${from.yPct} Q ${midX} ${midY} ${to.xPct} ${to.yPct}`;
              return (
                <path
                  key={`conn-${i}`}
                  d={pathD}
                  fill="none"
                  stroke={INK}
                  strokeWidth="0.9"
                  strokeDasharray="2.5 2.2"
                  strokeOpacity={0.55 * drawProgress}
                  markerEnd={`url(#arrowHead-${scene.id})`}
                />
              );
            })}
          </svg>
        )}

        {objects.map((obj, idx) => {
          const staggerDelay = Math.min(
            Math.max(0, sceneDurationFrames - 18),
            Math.round((idx / Math.max(1, count)) * sceneDurationFrames * 0.52)
          );
          const enter = spring({
            frame: Math.max(0, sceneFrame - staggerDelay),
            fps,
            config: { damping: 10, stiffness: 155, mass: 0.72 },
          });
          const coords = placedCoords[idx];
          const motionTx = getMotionTransform(obj.motion, sceneFrame, enter, sceneProgress, idx);
          const objSize = Math.round(baseObjSize * (obj.scale ?? 1));

          return (
            <div
              key={`${scene.id}-obj-${idx}`}
              style={{
                position: "absolute",
                left: `${coords.xPct}%`,
                top: `${coords.yPct}%`,
                transform: `translate(-50%, -50%) ${motionTx}`,
                opacity: enter,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                pointerEvents: "none",
                zIndex: 2 + idx,
              }}
            >
              <FlatStickerGraphic
                kind={obj.kind}
                size={objSize}
                label={obj.label ? stripMarkdown(obj.label) : undefined}
                sublabel={obj.sublabel ? stripMarkdown(obj.sublabel) : undefined}
                color={obj.color}
                regionIds={obj.regionIds}
                overlayBadge={obj.overlayBadge}
                overlayText={obj.overlayText ? stripMarkdown(obj.overlayText) : undefined}
                mood={obj.mood}
                sceneFrame={sceneFrame}
                progress={sceneProgress}
              />
            </div>
          );
        })}
      </div>

      {scene.cards && scene.cards.length > 0 && (
        <div
          style={{
            width: "100%",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            marginBottom: 10,
            zIndex: 12,
          }}
        >
          {scene.cards.slice(0, 3).map((card, idx) => (
            <DynamicCardBadge
              key={`${scene.id}-card-${idx}`}
              card={card}
              sceneFrame={sceneFrame}
              sceneDurationFrames={sceneDurationFrames}
              fps={fps}
              idx={idx}
            />
          ))}
        </div>
      )}
    </div>
  );
};

function getMotionStyle(
  motion: FlatStickerObject["motion"],
  sceneFrame: number,
  enterSpring: number,
  sceneProgress: number,
  index: number
): React.CSSProperties {
  return {
    transform: getMotionTransform(motion, sceneFrame, enterSpring, sceneProgress, index),
  };
}
