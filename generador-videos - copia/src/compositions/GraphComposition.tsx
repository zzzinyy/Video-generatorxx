import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { GraphProps, GraphScene } from "../types/video";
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

export const GraphComposition: React.FC<GraphProps> = ({
  title,
  script,
  audioFile,
  words,
  durationInSeconds,
  chartType = "line",
  metricLabel = "CRECIMIENTO",
  metricPrefix = "+",
  metricSuffix = "%",
  targetValue = 340,
  points = [
    { label: "2021", value: 30 },
    { label: "2022", value: 85 },
    { label: "2023", value: 150 },
    { label: "2024", value: 240 },
    { label: "2025", value: 340 },
  ],
  accentColor = "#38bdf8",
  scenes,
  watermark,
  highContrast = false,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<GraphScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "graph-fallback",
        durationSec: durationInSeconds || 8,
        visualType: chartType === "bars" ? "bars-compare" : "line-growth",
        cameraScale: "wide",
        headline: title,
        metricLabel,
        startValue: 0,
        endValue: targetValue,
        metricPrefix,
        metricSuffix,
        points,
        highlightIndex: points.length - 1,
        deltaLabel: "+340%",
        accentColor,
      },
    ];
  }, [accentColor, chartType, durationInSeconds, metricLabel, metricPrefix, metricSuffix, points, scenes, targetValue, title]);

  const { scene, sceneFrame, sceneStartFrame, sceneDurationFrames, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const progress = interpolate(
    sceneFrame,
    [4, Math.max(18, sceneDurationFrames * 0.8)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    }
  );

  const sceneAccent = scene.accentColor || accentColor;
  const displayedNumber = Math.round(
    scene.startValue + (scene.endValue - scene.startValue) * progress
  );

  const safePoints = scene.points.length >= 2 ? scene.points : points;
  const maxVal = Math.max(...safePoints.map((p) => p.value), 1);

  const svgW = 900;
  const svgH = 600;
  const padX = 64;
  const padTop = 50;
  const padBottom = 90;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBottom;

  const coords = safePoints.map((p, idx) => {
    const x = padX + (idx / (safePoints.length - 1)) * plotW;
    const y = padTop + plotH - (p.value / maxVal) * plotH;
    return { ...p, x, y };
  });

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${padTop + plotH} L ${coords[0].x.toFixed(1)} ${padTop + plotH} Z`;

  let totalLen = 0;
  for (let i = 1; i < coords.length; i++) {
    totalLen += Math.hypot(coords[i].x - coords[i - 1].x, coords[i].y - coords[i - 1].y);
  }
  const dashLen = Math.max(100, Math.ceil(totalLen) + 20);
  const dashOffset = dashLen * (1 - progress);

  const headerSpring = spring({ frame: sceneFrame, fps, config: { damping: 14, stiffness: 130 } });

  const camTransform =
    scene.cameraScale === "closeup"
      ? `scale(${1.05 + progress * 0.08})`
      : scene.cameraScale === "pan-right"
        ? `translateX(${interpolate(progress, [0, 1], [18, -14])}px)`
        : scene.cameraScale === "aerial"
          ? `scale(${interpolate(progress, [0, 1], [1.06, 0.96])})`
          : "scale(1)";

  return (
    <AbsoluteFill
      style={{
        backgroundColor: highContrast ? "#000000" : "#060a13",
        color: "#ffffff",
        fontFamily: HF_FONT_SANS,
        filter: highContrast ? "contrast(1.14) saturate(1.12)" : undefined,
        padding: "112px 70px 295px",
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
        accentColor={sceneAccent}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="DATA BRIEFING"
      />

      <HyperFramesSceneMotion
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        style={{ justifyContent: "space-between" }}
      >
        {/* Giant Counter Header */}
        <div
          style={{
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [18, 0])}px)`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <span
              style={{
                fontFamily: HF_FONT_MONO,
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.24em",
                color: sceneAccent,
                textTransform: "uppercase",
              }}
            >
              {scene.metricLabel}
            </span>
            <span
              style={{
                fontFamily: HF_FONT_MONO,
                fontSize: 18,
                fontWeight: 700,
                padding: "6px 14px",
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#e2e8f0",
              }}
            >
              {String(sceneIndex + 1).padStart(2, "0")}/{String(totalScenes).padStart(2, "0")}
            </span>
          </div>

          <div
            style={{
              fontSize: 142,
              fontWeight: 900,
              lineHeight: 0.95,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.04em",
              color: "#ffffff",
            }}
          >
            {scene.metricPrefix ?? "+"}
            {displayedNumber.toLocaleString("es-ES")}
            <span style={{ color: sceneAccent }}>{scene.metricSuffix ?? "%"}</span>
          </div>
          <div
            style={{
              marginTop: 18,
              fontSize: scene.headline.length > 44 ? 28 : 34,
              fontWeight: 700,
              color: "rgba(255,255,255,0.85)",
              lineHeight: 1.2,
              overflowWrap: "break-word",
              wordBreak: "normal",
            }}
          >
            {coverHeadlineOverride && frame <= 24 ? coverHeadlineOverride : scene.headline}
          </div>
        </div>

        {scene.brollImage && (
          <div style={{ width: "100%", display: "flex", justifyContent: "center", marginBottom: 10 }}>
            <AutoBrollCard
              src={scene.brollImage}
              label={scene.brollLabel}
              sceneFrame={sceneFrame}
              sceneDurationFrames={sceneDurationFrames}
              variant="dark"
            />
          </div>
        )}

        {/* Dynamic Chart Stage per Scene */}
        <div
          style={{
            backgroundColor: "rgba(11, 15, 25, 0.78)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: `1px solid rgba(255,255,255,0.16)`,
            borderTop: `2px solid ${sceneAccent}88`,
            borderRadius: 32,
            padding: "32px 22px 24px",
            boxShadow: "0 28px 65px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12)",
            transform: camTransform,
            overflow: "hidden",
          }}
        >
          {scene.visualType === "kpi-hero" ? (
            <div
              style={{
                height: 540,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 20,
              }}
            >
              {scene.semanticIcon && (
                <SemanticVectorIcon
                  icon={scene.semanticIcon as SemanticIconId}
                  size={150}
                  variant="neon"
                  accentColor={sceneAccent}
                />
              )}
              <div style={{ fontSize: 148, fontWeight: 950, color: sceneAccent, lineHeight: 1 }}>
                {scene.deltaLabel || "+100%"}
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#cbd5e1", textAlign: "center" }}>
                {scene.metricLabel}
              </div>
            </div>
          ) : scene.visualType === "donut-share" ? (
            <div
              style={{
                height: 540,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 44,
              }}
            >
              <svg width="360" height="360" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r="72"
                  fill="none"
                  stroke="rgba(148,163,184,0.2)"
                  strokeWidth="26"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="72"
                  fill="none"
                  stroke={sceneAccent}
                  strokeWidth="26"
                  strokeDasharray={452}
                  strokeDashoffset={452 * (1 - progress * 0.78)}
                  strokeLinecap="round"
                  transform="rotate(-90 100 100)"
                />
                <text
                  x="100"
                  y="110"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="38"
                  fontWeight="900"
                >
                  {Math.round(progress * 78)}%
                </text>
              </svg>
            </div>
          ) : scene.visualType === "milestone-grid" || scene.visualType === "delta-split" ? (
            <div
              style={{
                height: 540,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 20,
                padding: 16,
              }}
            >
              {safePoints.slice(0, 4).map((pt, i) => {
                const s = spring({
                  frame: Math.max(0, sceneFrame - i * 5),
                  fps,
                  config: { damping: 14, stiffness: 120 },
                });
                const isHi = i === (scene.highlightIndex ?? 3) % 4;
                return (
                  <div
                    key={i}
                    style={{
                      backgroundColor: isHi ? `${sceneAccent}30` : "rgba(30,41,59,0.7)",
                      border: `2px solid ${isHi ? sceneAccent : "rgba(148,163,184,0.2)"}`,
                      borderRadius: 24,
                      padding: 24,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      opacity: s,
                      transform: `scale(${0.9 + s * 0.1})`,
                    }}
                  >
                    <div style={{ fontSize: 26, fontWeight: 700, color: "#94a3b8" }}>{pt.label}</div>
                    <div style={{ fontSize: 58, fontWeight: 900, color: "#ffffff" }}>
                      +{Math.round(pt.value * progress)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <svg
              width={svgW}
              height={svgH}
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={{ width: "100%", height: "auto" }}
            >
              <defs>
                <linearGradient id="areaGradMulti" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={sceneAccent} stopOpacity="0.45" />
                  <stop offset="100%" stopColor={sceneAccent} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                const y = padTop + plotH * (1 - t);
                return (
                  <line
                    key={idx}
                    x1={padX}
                    y1={y}
                    x2={svgW - padX}
                    y2={y}
                    stroke="rgba(148,163,184,0.16)"
                    strokeWidth="2"
                    strokeDasharray="8 8"
                  />
                );
              })}

              {scene.visualType === "bars-compare" ? (
                safePoints.map((p, idx) => {
                  const barSlot = plotW / safePoints.length;
                  const barW = Math.min(88, barSlot * 0.58);
                  const x = padX + idx * barSlot + (barSlot - barW) / 2;
                  const barSpring = spring({
                    frame: Math.max(0, sceneFrame - idx * 5),
                    fps,
                    config: { damping: 14, stiffness: 110 },
                  });
                  const h = (p.value / maxVal) * plotH * barSpring;
                  const y = padTop + plotH - h;
                  const isHi = idx === (scene.highlightIndex ?? safePoints.length - 1);
                  return (
                    <g key={idx}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={Math.max(4, h)}
                        rx={14}
                        fill={isHi ? sceneAccent : "rgba(148,163,184,0.45)"}
                      />
                      <text
                        x={x + barW / 2}
                        y={svgH - 28}
                        fill="rgba(226,232,240,0.9)"
                        fontSize="26"
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        {p.label}
                      </text>
                    </g>
                  );
                })
              ) : (
                <>
                  <path d={areaD} fill="url(#areaGradMulti)" opacity={progress} />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={sceneAccent}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={dashLen}
                    strokeDashoffset={dashOffset}
                  />
                  {coords.map((c, idx) => {
                    const isHi = idx === (scene.highlightIndex ?? coords.length - 1);
                    const dotScale = progress >= (idx / (coords.length - 1)) * 0.9 ? 1 : 0;
                    return (
                      <g key={idx}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={(isHi ? 20 : 13) * dotScale}
                          fill={isHi ? sceneAccent : "#070b14"}
                          stroke={isHi ? "#ffffff" : sceneAccent}
                          strokeWidth="6"
                        />
                        <text
                          x={c.x}
                          y={svgH - 28}
                          fill="rgba(226,232,240,0.88)"
                          fontSize="26"
                          fontWeight="700"
                          textAnchor="middle"
                        >
                          {c.label}
                        </text>
                      </g>
                    );
                  })}
                </>
              )}
            </svg>
          )}
        </div>
      </HyperFramesSceneMotion>

      <Subtitles
        words={words}
        script={script}
        durationInSeconds={durationInSeconds}
        variant="bottom-pill"
        accentColor={sceneAccent}
      />
      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
