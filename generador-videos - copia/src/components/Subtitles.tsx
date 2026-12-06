import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { WordTiming } from "../types/video";
import { stripMarkdown } from "../utils/semanticIcons";
import { HF_FONT_SANS } from "./HyperFramesPolish";

interface SubtitlesProps {
  words: WordTiming[];
  script: string;
  durationInSeconds: number;
  variant?:
    | "minimal"
    | "bottom-pill"
    | "word-pop-center"
    | "word-pop-bottom"
    | "flat-highlight"
    | "roblox-pop";
  accentColor?: string;
  maxWordsPerGroup?: number;
}

function buildFallbackWords(script: string, durationInSeconds: number): WordTiming[] {
  const tokens = stripMarkdown(script).trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const totalMs = Math.max(1500, (durationInSeconds - 0.5) * 1000);
  const stepMs = totalMs / tokens.length;
  return tokens.map((word, idx) => {
    const startMs = Math.round(idx * stepMs);
    const endMs = Math.round((idx + 1) * stepMs);
    return {
      word,
      startMs,
      endMs,
      startSec: startMs / 1000,
      endSec: endMs / 1000,
    };
  });
}

export const Subtitles: React.FC<SubtitlesProps> = ({
  words,
  script,
  durationInSeconds,
  variant = "bottom-pill",
  accentColor = "#38bdf8",
  maxWordsPerGroup = 4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const timeline = useMemo(() => {
    if (words && words.length > 0) return words;
    return buildFallbackWords(script, durationInSeconds);
  }, [words, script, durationInSeconds]);

  if (timeline.length === 0) return null;

  // Find active word index
  let activeIndex = timeline.findIndex((w) => currentMs >= w.startMs && currentMs <= w.endMs);
  if (activeIndex === -1) {
    // Find the last word that already started
    for (let i = timeline.length - 1; i >= 0; i--) {
      if (currentMs >= timeline[i].startMs) {
        activeIndex = i;
        break;
      }
    }
  }
  if (activeIndex === -1) activeIndex = 0;

  if (variant === "roblox-pop") {
    // 1-2 centered bold white words with thick black outline matching Ref. 2 pacing
    const groupIdx = Math.floor(activeIndex / 2);
    const pairStart = groupIdx * 2;
    const activeToken = timeline[activeIndex];
    const nextToken = timeline[activeIndex + 1];
    const usePair =
      activeIndex === pairStart &&
      nextToken &&
      activeToken.word.length <= 4 &&
      nextToken.word.length <= 7;
    const textChunk = usePair
      ? `${activeToken.word} ${nextToken.word}`
      : activeToken.word;
    const wordStartFrame = Math.round((activeToken.startMs / 1000) * fps);
    const pop = spring({
      frame: Math.max(0, frame - wordStartFrame),
      fps,
      config: { damping: 15, stiffness: 230, mass: 0.6 },
    });
    const scale = 0.88 + pop * 0.14;

    return (
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "64%",
          transform: `translateY(-50%) scale(${scale})`,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "0 64px",
          pointerEvents: "none",
          zIndex: 55,
          fontFamily: HF_FONT_SANS,
        }}
      >
        <div
          style={{
            fontSize: 82,
            fontWeight: 950,
            letterSpacing: "-0.02em",
            textAlign: "center",
            color: "#FFFFFF",
            WebkitTextStroke: "10px #000000",
            paintOrder: "stroke fill",
            textShadow: "0 6px 0 #000000, 0 16px 34px rgba(0,0,0,0.72)",
            lineHeight: 1.06,
          }}
        >
          {textChunk}
        </div>
      </div>
    );
  }

  if (variant === "word-pop-center" || variant === "word-pop-bottom") {
    const activeWord = timeline[activeIndex];
    const wordStartFrame = Math.round((activeWord.startMs / 1000) * fps);
    const pop = spring({
      frame: Math.max(0, frame - wordStartFrame),
      fps,
      config: { damping: 16, stiffness: 210, mass: 0.7 },
    });
    const scale = 0.86 + pop * 0.15;

    const isCenter = variant === "word-pop-center";
    return (
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: isCenter ? "50%" : undefined,
          bottom: isCenter ? undefined : 178,
          transform: isCenter
            ? `translateY(-50%) scale(${scale})`
            : `scale(${scale})`,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "0 72px",
          overflow: "visible",
          pointerEvents: "none",
          zIndex: 50,
          fontFamily: HF_FONT_SANS,
        }}
      >
        <div
          style={{
            fontSize: isCenter ? 84 : 74,
            fontWeight: 900,
            letterSpacing: "-0.025em",
            textAlign: "center",
            textTransform: "uppercase",
            color: "#ffffff",
            WebkitTextStroke: "4px #05070c",
            paintOrder: "stroke fill",
            textShadow:
              "0 8px 0 #05070c, 0 18px 38px rgba(0,0,0,0.8)",
            lineHeight: 1.05,
          }}
        >
          <span style={{ color: activeIndex % 3 === 1 ? accentColor : "#ffffff" }}>
            {activeWord.word}
          </span>
        </div>
      </div>
    );
  }

  // Group into chunks of maxWordsPerGroup
  const groupIndex = Math.floor(activeIndex / maxWordsPerGroup);
  const groupStart = groupIndex * maxWordsPerGroup;
  const groupWords = timeline.slice(groupStart, groupStart + maxWordsPerGroup);

  if (variant === "flat-highlight") {
    return (
      <div
        style={{
          position: "absolute",
          left: 56,
          right: 56,
          bottom: 204,
          display: "flex",
          justifyContent: "center",
          overflow: "visible",
          pointerEvents: "none",
          zIndex: 55,
          fontFamily: HF_FONT_SANS,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: "10px 14px",
            textAlign: "center",
            overflow: "visible",
          }}
        >
          {groupWords.map((item, idx) => {
            const globalIdx = groupStart + idx;
            const isActive = globalIdx === activeIndex;
            const isPast = globalIdx < activeIndex;
            const wordStartFrame = Math.round((item.startMs / 1000) * fps);
            const wordBounce = isActive
              ? spring({
                  frame: Math.max(0, frame - wordStartFrame),
                  fps,
                  config: { damping: 11, stiffness: 260, mass: 0.55 },
                })
              : 1;
            const scale = isActive ? 0.86 + wordBounce * 0.22 : isPast ? 1 : 0.96;
            const translateY = isActive ? (1 - wordBounce) * 10 : 0;

            return (
              <span
                key={`${globalIdx}-${item.word}`}
                style={{
                  fontSize: 47,
                  fontWeight: 950,
                  lineHeight: 1.12,
                  letterSpacing: "-0.025em",
                  color: isActive ? "#FFFFFF" : isPast ? "#111111" : "rgba(17,17,17,0.44)",
                  backgroundColor: isActive ? "#E63926" : "transparent",
                  border: isActive ? "3px solid #111111" : "3px solid transparent",
                  borderRadius: 12,
                  padding: isActive ? "4px 16px" : "4px 4px",
                  boxShadow: isActive ? "3px 4px 0 #111111" : "none",
                  filter: !isActive && !isPast ? "blur(1.1px)" : undefined,
                  transform: `translateY(${translateY.toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${isActive ? -0.9 : 0}deg)`,
                  display: "inline-block",
                }}
              >
                {stripMarkdown(item.word)}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === "minimal") {
    return (
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          bottom: 184,
          display: "flex",
          justifyContent: "center",
          overflow: "visible",
          pointerEvents: "none",
          zIndex: 40,
          fontFamily: HF_FONT_SANS,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "12px 16px",
            textAlign: "center",
            overflow: "visible",
          }}
        >
          {groupWords.map((item, idx) => {
            const globalIdx = groupStart + idx;
            const isActive = globalIdx === activeIndex;
            const isPast = globalIdx < activeIndex;
            const wordStartFrame = Math.round((item.startMs / 1000) * fps);
            const focusBlur = isActive
              ? interpolate(Math.max(0, frame - wordStartFrame), [0, 4], [3.5, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })
              : 0;
            return (
              <span
                key={`${globalIdx}-${item.word}`}
                style={{
                  fontSize: 48,
                  fontWeight: isActive ? 800 : 600,
                  color: isActive ? "#ffffff" : isPast ? "rgba(255,255,255,0.68)" : "rgba(255,255,255,0.34)",
                  letterSpacing: "-0.025em",
                  filter: focusBlur > 0.15 ? `blur(${focusBlur.toFixed(2)}px)` : undefined,
                  textShadow: isActive ? "0 4px 20px rgba(255,255,255,0.28)" : "none",
                }}
              >
                {stripMarkdown(item.word)}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // Default: bottom-pill (HyperFrames frosted glass overlay scrim)
  return (
    <div
      style={{
        position: "absolute",
        left: 68,
        right: 68,
        bottom: 164,
        display: "flex",
        justifyContent: "center",
        overflow: "visible",
        pointerEvents: "none",
        zIndex: 50,
        fontFamily: HF_FONT_SANS,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(11, 14, 22, 0.80)",
          backdropFilter: "blur(22px)",
          WebkitBackdropFilter: "blur(22px)",
          border: "1px solid rgba(255,255,255,0.18)",
          borderRadius: 24,
          padding: "18px 34px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "10px 14px",
          overflow: "visible",
          boxShadow: "0 20px 55px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.18)",
        }}
      >
        {groupWords.map((item, idx) => {
          const globalIdx = groupStart + idx;
          const isActive = globalIdx === activeIndex;
          const isPast = globalIdx < activeIndex;
          return (
            <span
              key={`${globalIdx}-${item.word}`}
              style={{
                fontSize: 44,
                fontWeight: 800,
                letterSpacing: "-0.015em",
                color: isActive ? accentColor : isPast ? "#f4f4f5" : "rgba(244,244,245,0.65)",
                textShadow: isActive ? `0 0 18px ${accentColor}55` : "none",
                transform: isActive ? "scale(1.04)" : "scale(1)",
                display: "inline-block",
              }}
            >
              {stripMarkdown(item.word)}
            </span>
          );
        })}
      </div>
    </div>
  );
};
