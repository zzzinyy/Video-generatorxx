import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BaseVideoProps } from "../types/video";
import { buildShortCoverCopy } from "../utils/socialCopy";

const DISPLAY_FONT = "'Impact', 'Arial Black', sans-serif";

function renderHighlightedHeadline(text: string, highlightColor = "#FACC15") {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  // Pick numeric token or longest impactful keyword to highlight in yellow/blue contrast
  let highlightIdx = words.findIndex((w) => /\d|€|%|\$/.test(w));
  if (highlightIdx === -1) {
    highlightIdx = words.reduce((bestIdx, w, idx, arr) => {
      const cleanLen = w.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/g, "").length;
      const bestLen = arr[bestIdx].replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/g, "").length;
      return cleanLen > bestLen ? idx : bestIdx;
    }, Math.max(0, words.length - 1));
  }

  return words.map((word, idx) => (
    <span
      key={`${idx}-${word}`}
      style={{
        color: idx === highlightIdx ? highlightColor : "#FFFFFF",
        display: "inline-block",
        marginRight: idx < words.length - 1 ? 18 : 0,
      }}
    >
      {word}
    </span>
  ));
}

function resolveAutoCoverCopy(props: BaseVideoProps) {
  const rec = props as Record<string, unknown>;
  const script = String(props.script || "");
  const lang = script.match(/\b(the|and|with|you)\b/i) && !/[áéíóúñ¿¡]/i.test(script) ? "en" : "es";
  const built = buildShortCoverCopy(rec, String(rec.styleId || ""), script, lang);
  const overrideClean = props.coverHeadlineOverride
    ? String(props.coverHeadlineOverride)
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
        .trim()
        .toUpperCase()
    : "";

  return {
    headlineA: overrideClean || built.headlineA,
    headlineB: overrideClean || built.headlineB,
    headlineC: overrideClean || built.headlineC,
    channelBadge: built.channelBadge,
  };
}

const CoverHeroVector: React.FC<{ accent?: string }> = ({ accent = "#FACC15" }) => (
  <svg width="290" height="290" viewBox="0 0 240 240">
    <circle cx="120" cy="120" r="106" fill="#0F172A" stroke="#000000" strokeWidth="10" />
    <circle cx="120" cy="120" r="90" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="14 8" />
    {/* Expressive bold cartoon silhouette / alert figure */}
    <circle cx="120" cy="96" r="46" fill="#F5CBA7" stroke="#000000" strokeWidth="8" />
    <path d="M 76 74 L 94 42 L 116 62 L 136 38 L 154 64 L 166 56 L 164 82 Q 120 66 76 74 Z" fill="#5A2D0C" stroke="#000000" strokeWidth="7" />
    <circle cx="102" cy="94" r="12" fill="#FFFFFF" stroke="#000000" strokeWidth="5" />
    <circle cx="138" cy="94" r="12" fill="#FFFFFF" stroke="#000000" strokeWidth="5" />
    <circle cx="104" cy="94" r="5" fill="#000000" />
    <circle cx="136" cy="94" r="5" fill="#000000" />
    <ellipse cx="120" cy="122" rx="14" ry="11" fill="#7F1D1D" stroke="#000000" strokeWidth="5" />
    <path d="M 70 202 Q 70 150 120 150 Q 170 150 170 202 Z" fill={accent} stroke="#000000" strokeWidth="8" />
  </svg>
);

const ViralCoverOverlayLayer: React.FC<{
  mode: "A" | "B" | "C";
  props: BaseVideoProps;
}> = ({ mode, props }) => {
  const { headlineA, headlineB, headlineC, channelBadge } = resolveAutoCoverCopy(props);

  if (mode === "A") {
    return (
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(12,18,36,0.72) 0%, rgba(2,6,23,0.92) 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "235px 56px 390px",
          zIndex: 9999,
          pointerEvents: "none",
        }}
      >
        {/* Top Red Alert Pill */}
        <div
          style={{
            backgroundColor: "#DC2626",
            color: "#FFFFFF",
            fontFamily: DISPLAY_FONT,
            fontSize: 48,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            padding: "14px 44px",
            borderRadius: 999,
            border: "7px solid #000000",
            boxShadow: "6px 6px 0px #000000",
          }}
        >
          ¡ATENCIÓN!
        </div>

        {/* Center-upper Headline (White + #FACC15 key stat) */}
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 96,
            lineHeight: 1.06,
            textAlign: "center",
            textTransform: "uppercase",
            WebkitTextStroke: "8px #000000",
            paintOrder: "stroke fill",
            textShadow: "6px 6px 0px #000000",
            wordBreak: "normal",
            overflowWrap: "break-word",
          }}
        >
          {renderHighlightedHeadline(headlineA, "#FACC15")}
        </div>

        {/* Enlarged Hero Icon / Character Badge */}
        <div
          style={{
            transform: "scale(1.18)",
            filter: "drop-shadow(0 18px 28px rgba(0,0,0,0.65))",
          }}
        >
          <CoverHeroVector accent="#FACC15" />
        </div>
      </AbsoluteFill>
    );
  }

  if (mode === "B") {
    return (
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(15,23,42,0.48) 20%, rgba(0,0,0,0.88) 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 36,
          padding: "210px 54px 360px",
          zIndex: 9999,
          pointerEvents: "none",
        }}
      >
        {/* Giant Contrast Question Mark */}
        <div
          style={{
            width: 170,
            height: 170,
            borderRadius: "50%",
            backgroundColor: "#FACC15",
            color: "#111111",
            border: "8px solid #000000",
            boxShadow: "8px 8px 0px #000000",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: DISPLAY_FONT,
            fontSize: 120,
            lineHeight: 1,
          }}
        >
          ?
        </div>

        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 92,
            lineHeight: 1.08,
            textAlign: "center",
            textTransform: "uppercase",
            WebkitTextStroke: "8px #000000",
            paintOrder: "stroke fill",
            textShadow: "6px 6px 0px #000000",
            wordBreak: "normal",
          }}
        >
          {renderHighlightedHeadline(headlineB, "#38BDF8")}
        </div>
      </AbsoluteFill>
    );
  }

  // Mode "C": Minimalista Limpia — Expressive clean video frame + 2-3 giant words bottom + channel badge
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.84) 76%, rgba(0,0,0,0.96) 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 24,
        padding: "110px 52px 135px",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(15, 23, 42, 0.92)",
          color: "#FFFFFF",
          border: "5px solid #000000",
          borderRadius: 999,
          padding: "8px 26px",
          fontFamily: DISPLAY_FONT,
          fontSize: 30,
          letterSpacing: "0.04em",
          boxShadow: "5px 5px 0px #000000",
        }}
      >
        {channelBadge}
      </div>

      <div
        style={{
          fontFamily: DISPLAY_FONT,
          fontSize: 108,
          lineHeight: 1.04,
          textAlign: "center",
          textTransform: "uppercase",
          WebkitTextStroke: "8px #000000",
          paintOrder: "stroke fill",
          textShadow: "6px 6px 0px #000000",
        }}
      >
        {renderHighlightedHeadline(headlineC, "#FACC15")}
      </div>
    </AbsoluteFill>
  );
};

export function withViralCoverIntro<T extends BaseVideoProps>(
  WrappedComponent: React.ComponentType<T>
): React.FC<T> {
  const WithCover: React.FC<T> = (props) => {
    const frame = useCurrentFrame();
    const explicitMode = props.coverRenderMode;
    // During normal MP4 playback (first 4 frames = 0.13s), automatically embed PNG A at frame 0..3
    const showAutoIntro = !explicitMode && !props.disableAutoCoverIntro && frame < 4;
    const activeCoverMode: "A" | "B" | "C" | null = explicitMode || (showAutoIntro ? "A" : null);

    return (
      <AbsoluteFill>
        <WrappedComponent {...props} />
        {activeCoverMode && <ViralCoverOverlayLayer mode={activeCoverMode} props={props} />}
      </AbsoluteFill>
    );
  };
  return WithCover;
}
