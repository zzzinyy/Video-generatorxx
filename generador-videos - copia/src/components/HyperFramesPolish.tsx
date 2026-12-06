import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const HF_FONT_SANS = '"HF Inter", Inter, system-ui, -apple-system, sans-serif';
export const HF_FONT_MONO = '"HF JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
export const HF_FONT_SERIF = '"HF Garamond", Georgia, serif';

export const HyperFramesFonts: React.FC = () => (
  <style id="hyperframes-vip-fonts">{`
    @font-face {
      font-family: "HF Inter";
      src: url("${staticFile("fonts/Inter-400.woff2")}") format("woff2");
      font-weight: 400 500;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "HF Inter";
      src: url("${staticFile("fonts/Inter-700.woff2")}") format("woff2");
      font-weight: 600 950;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "HF JetBrains Mono";
      src: url("${staticFile("fonts/JetBrainsMono-400.woff2")}") format("woff2");
      font-weight: 400 500;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "HF JetBrains Mono";
      src: url("${staticFile("fonts/JetBrainsMono-700.woff2")}") format("woff2");
      font-weight: 600 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "HF Garamond";
      src: url("${staticFile("fonts/EBGaramond-400.woff2")}") format("woff2");
      font-weight: 400 500;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "HF Garamond";
      src: url("${staticFile("fonts/EBGaramond-700.woff2")}") format("woff2");
      font-weight: 600 900;
      font-style: normal;
      font-display: swap;
    }
  `}</style>
);

interface HyperFramesSceneMotionProps {
  sceneFrame: number;
  sceneDurationFrames: number;
  sceneIndex: number;
  totalScenes: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Implements HyperFrames motion craft:
 * - Long-tail expo-out entrances varied per scene index (blur-scale, horizon-glide, rise-settle, depth-focus)
 * - Shorter clean exits (40-50% of entrance) for smooth blur-swap transitions between beats
 */
export const HyperFramesSceneMotion: React.FC<HyperFramesSceneMotionProps> = ({
  sceneFrame,
  sceneDurationFrames,
  sceneIndex,
  totalScenes,
  children,
  style,
}) => {
  const enterFrames = 13;
  const exitFrames = 6;
  const hasExit = totalScenes > 1 && sceneDurationFrames >= 36;
  const exitStart = Math.max(enterFrames + 4, sceneDurationFrames - exitFrames);

  const enterT = interpolate(sceneFrame, [0, enterFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const exitT = hasExit
    ? interpolate(sceneFrame, [exitStart, sceneDurationFrames], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.55, 0, 1, 0.45),
      })
    : 0;

  const variant = sceneIndex % 4;
  let tx = 0;
  let ty = 0;
  let scale = 1;
  let blurPx = 0;

  if (variant === 0) {
    // Blur-in + subtle settle
    scale = interpolate(enterT, [0, 1], [0.96, 1]);
    blurPx = interpolate(enterT, [0, 1], [4.5, 0]);
  } else if (variant === 1) {
    // Horizontal whip settle
    tx = interpolate(enterT, [0, 1], [28, 0]);
    blurPx = interpolate(enterT, [0, 1], [4, 0]);
  } else if (variant === 2) {
    // Editorial rise
    ty = interpolate(enterT, [0, 1], [22, 0]);
    scale = interpolate(enterT, [0, 1], [0.975, 1]);
  } else {
    // Depth settle (starts slightly large, lands crisp)
    scale = interpolate(enterT, [0, 1], [1.045, 1]);
    blurPx = interpolate(enterT, [0, 1], [4, 0]);
  }

  if (exitT > 0) {
    scale *= interpolate(exitT, [0, 1], [1, 0.98]);
    blurPx = Math.max(blurPx, interpolate(exitT, [0, 1], [0, 3.5]));
  }

  const opacity =
    Math.min(
      sceneIndex === 0 ? 1 : interpolate(enterT, [0, 0.65], [0.15, 1], { extrapolateRight: "clamp" }),
      hasExit ? interpolate(exitT, [0, 1], [1, 0.18]) : 1
    );

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "inherit",
        justifyContent: "inherit",
        opacity,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
        filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        willChange: "transform, opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

interface VipAtmosphericOverlayProps {
  variant?: "dark-luxury" | "cream-editorial";
  accentColor?: string;
  sceneIndex?: number;
  totalScenes?: number;
  sceneFrame?: number;
  showProgressStrip?: boolean;
  showCornerChrome?: boolean;
  label?: string;
}

/**
 * Adds HyperFrames VIP editorial framing:
 * - Anti-banding radial atmospheric blooms (16-22% accent opacity)
 * - Calibrated studio 1px hairline border + L-bracket corner viewfinder ticks
 * - Subtle 3-frame dip cut at scene transitions
 * - Bottom/top progress hairline
 */
export const VipAtmosphericOverlay: React.FC<VipAtmosphericOverlayProps> = ({
  variant = "dark-luxury",
  accentColor = "#38bdf8",
  sceneIndex = 0,
  totalScenes = 1,
  sceneFrame = 99,
  showProgressStrip = true,
  showCornerChrome = true,
  label,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));
  const isCream = variant === "cream-editorial";

  // Subtle 3-frame dip cut on scene changes after the opening scene
  const dipOpacity =
    sceneIndex > 0 && sceneFrame >= 0 && sceneFrame <= 3
      ? interpolate(sceneFrame, [0, 3], [isCream ? 0.1 : 0.24, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const hairline = isCream ? "rgba(17, 17, 17, 0.16)" : "rgba(255, 255, 255, 0.16)";
  const tickColor = isCream ? "rgba(17, 17, 17, 0.36)" : accentColor;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 42 }}>
      <HyperFramesFonts />

      {/* Anti-banding atmospheric radial bloom (dark-luxury only so paper stays crisp) */}
      {!isCream && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(circle at 82% 16%, ${accentColor}2e 0%, transparent 46%), radial-gradient(circle at 18% 82%, ${accentColor}1f 0%, transparent 48%)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              boxShadow: "inset 0 0 180px rgba(0, 0, 0, 0.55)",
            }}
          />
        </>
      )}

      {/* Subtle filmic vignette for cream-editorial */}
      {isCream && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: "inset 0 0 140px rgba(138, 108, 52, 0.14)",
          }}
        />
      )}

      {/* Editorial VIP Hairline Frame + Calibrated Corner Marks */}
      {showCornerChrome && (
        <div
          style={{
            position: "absolute",
            inset: 28,
            border: `1px solid ${hairline}`,
            borderRadius: 24,
          }}
        >
          {/* Top-left */}
          <div
            style={{
              position: "absolute",
              top: -1,
              left: -1,
              width: 24,
              height: 24,
              borderTop: `2.5px solid ${tickColor}`,
              borderLeft: `2.5px solid ${tickColor}`,
              borderTopLeftRadius: 24,
            }}
          />
          {/* Top-right */}
          <div
            style={{
              position: "absolute",
              top: -1,
              right: -1,
              width: 24,
              height: 24,
              borderTop: `2.5px solid ${tickColor}`,
              borderRight: `2.5px solid ${tickColor}`,
              borderTopRightRadius: 24,
            }}
          />
          {/* Bottom-left */}
          <div
            style={{
              position: "absolute",
              bottom: -1,
              left: -1,
              width: 24,
              height: 24,
              borderBottom: `2.5px solid ${tickColor}`,
              borderLeft: `2.5px solid ${tickColor}`,
              borderBottomLeftRadius: 24,
            }}
          />
          {/* Bottom-right */}
          <div
            style={{
              position: "absolute",
              bottom: -1,
              right: -1,
              width: 24,
              height: 24,
              borderBottom: `2.5px solid ${tickColor}`,
              borderRight: `2.5px solid ${tickColor}`,
              borderBottomRightRadius: 24,
            }}
          />
        </div>
      )}

      {/* Top Editorial Micro-Telemetry Strip */}
      {label && (
        <div
          style={{
            position: "absolute",
            top: 42,
            left: 60,
            right: 60,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: HF_FONT_MONO,
            fontSize: 14,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: isCream ? "rgba(17,17,17,0.48)" : "rgba(255,255,255,0.52)",
          }}
        >
          <span>{label}</span>
          <span>
            {String(sceneIndex + 1).padStart(2, "0")} / {String(Math.max(1, totalScenes)).padStart(2, "0")}
          </span>
        </div>
      )}

      {/* Blue-Professional Inspired Progress Hairline */}
      {showProgressStrip && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: 5,
            backgroundColor: isCream ? "rgba(17,17,17,0.08)" : "rgba(255,255,255,0.08)",
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: "100%",
              backgroundColor: accentColor,
              boxShadow: isCream ? "none" : `0 0 14px ${accentColor}`,
            }}
          />
        </div>
      )}

      {/* Intentional 3-frame Dip Cut at Scene Seams */}
      {dipOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: isCream ? "#111111" : "#000000",
            opacity: dipOpacity,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
