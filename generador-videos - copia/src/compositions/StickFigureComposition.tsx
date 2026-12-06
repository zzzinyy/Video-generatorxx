import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { StickFigureProps, StickMood, StickScene, StickSceneTheme } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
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

const THEME_PALETTES: Record<
  StickSceneTheme,
  { bg: string; hill1: string; hill2: string; floor: string; ink: string; accent: string }
> = {
  sunrise: {
    bg: "linear-gradient(180deg, #ffedd5 0%, #fed7aa 48%, #fde68a 100%)",
    hill1: "#fdba74",
    hill2: "#fb923c",
    floor: "#7c2d12",
    ink: "#1c1917",
    accent: "#ea580c",
  },
  studio: {
    bg: "linear-gradient(180deg, #f8fafc 0%, #e2e8f0 65%, #cbd5e1 100%)",
    hill1: "#dbeafe",
    hill2: "#bfdbfe",
    floor: "#334155",
    ink: "#0f172a",
    accent: "#2563eb",
  },
  night: {
    bg: "linear-gradient(180deg, #0f172a 0%, #1e1b4b 60%, #312e81 100%)",
    hill1: "#1e293b",
    hill2: "#334155",
    floor: "#020617",
    ink: "#f8fafc",
    accent: "#38bdf8",
  },
  blueprint: {
    bg: "linear-gradient(180deg, #0c4a6e 0%, #075985 65%, #0369a1 100%)",
    hill1: "#0284c7",
    hill2: "#0ea5e9",
    floor: "#082f49",
    ink: "#ffffff",
    accent: "#facc15",
  },
  office: {
    bg: "linear-gradient(180deg, #fefce8 0%, #fef3c7 65%, #fde68a 100%)",
    hill1: "#e2e8f0",
    hill2: "#cbd5e1",
    floor: "#78350f",
    ink: "#1c1917",
    accent: "#d97706",
  },
  city: {
    bg: "linear-gradient(180deg, #1e293b 0%, #334155 60%, #475569 100%)",
    hill1: "#0f172a",
    hill2: "#1e293b",
    floor: "#09090b",
    ink: "#f8fafc",
    accent: "#22c55e",
  },
};

function renderFace(mood: StickMood, ink: string) {
  const eyeSize = mood === "surprised" ? 8 : mood === "happy" ? 4.5 : 5.5;
  const eyeY = mood === "surprised" ? -10 : mood === "angry" ? -6 : -8;

  return (
    <>
      <circle cx="-18" cy={eyeY} r={eyeSize} fill={ink} />
      <circle cx="18" cy={eyeY} r={eyeSize} fill={ink} />

      {mood === "happy" && (
        <path d="M -20 14 Q 0 34 20 14" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      )}
      {mood === "surprised" && (
        <>
          <circle cx="-18" cy={eyeY} r={10} fill="none" stroke={ink} strokeWidth="3" />
          <circle cx="18" cy={eyeY} r={10} fill="none" stroke={ink} strokeWidth="3" />
          <ellipse cx="0" cy="20" rx="12" ry="15" fill="none" stroke={ink} strokeWidth="6" />
        </>
      )}
      {mood === "thinking" && (
        <>
          <path d="M 10 -14 L 28 -10" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M -14 18 Q 4 14 18 20" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {mood === "determined" && (
        <>
          <path d="M -30 -20 L -10 -14" stroke={ink} strokeWidth="6" strokeLinecap="round" />
          <path d="M 30 -20 L 10 -14" stroke={ink} strokeWidth="6" strokeLinecap="round" />
          <path d="M -20 18 L 20 16" stroke={ink} strokeWidth="6" strokeLinecap="round" />
        </>
      )}
      {mood === "angry" && (
        <>
          <path d="M -28 -18 L -10 -8" stroke={ink} strokeWidth="6" strokeLinecap="round" />
          <path d="M 28 -18 L 10 -8" stroke={ink} strokeWidth="6" strokeLinecap="round" />
          <path d="M -18 22 Q 0 12 18 22" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {mood === "neutral" && (
        <path d="M -14 14 L 14 14" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      )}
    </>
  );
}

export const StickFigureComposition: React.FC<StickFigureProps> = ({
  title,
  script,
  audioFile,
  words,
  durationInSeconds,
  sceneTheme = "studio",
  beats = [],
  accentColor,
  scenes,
  watermark,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<StickScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    if (beats && beats.length > 0) {
      return beats.map((b, idx) => ({
        id: `beat-${idx}`,
        durationSec: (durationInSeconds || 8) / beats.length,
        text: b.text,
        badge: `ACTO ${idx + 1}`,
        theme: sceneTheme,
        cameraFraming: idx % 2 === 0 ? "wide" : "closeup",
        pose: idx % 2 === 0 ? "walking" : "celebrating",
        mood: b.mood,
        prop: b.prop,
      }));
    }
    return [
      {
        id: "stick-fallback",
        durationSec: durationInSeconds || 8,
        text: title,
        badge: "ACTO 1",
        theme: sceneTheme,
        cameraFraming: "wide",
        pose: "standing",
        mood: "happy",
        prop: "idea",
      },
    ];
  }, [beats, durationInSeconds, sceneTheme, scenes, title]);

  const { scene, sceneFrame, sceneDurationFrames, sceneProgress, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const palette = THEME_PALETTES[scene.theme] ?? THEME_PALETTES.studio;
  const activeAccent = accentColor || palette.accent;

  const beatPop = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 11, stiffness: 180 },
  });

  const isRunning = scene.pose === "running";
  const isJumping = scene.pose === "jumping" || scene.pose === "celebrating";
  const isDesk = scene.pose === "sitting-desk";

  const legSwing = isRunning
    ? Math.sin(sceneFrame * 0.45) * 34
    : scene.pose === "walking"
    ? Math.sin(sceneFrame * 0.25) * 20
    : isDesk
    ? 45
    : 8;

  const leftArmAngle = isJumping
    ? -145 + Math.sin(sceneFrame * 0.3) * 14
    : isRunning
    ? Math.sin(sceneFrame * 0.45) * 45 - 30
    : scene.mood === "determined"
    ? -55
    : -30 + Math.sin(sceneFrame * 0.15) * 18;

  const rightArmAngle = isJumping
    ? -145 - Math.sin(sceneFrame * 0.3) * 14
    : isRunning
    ? -Math.sin(sceneFrame * 0.45) * 45 + 30
    : scene.pose === "pointing"
    ? -100 + Math.sin(sceneFrame * 0.2) * 10
    : 35 + Math.cos(sceneFrame * 0.15) * 18;

  const jumpOffset = isJumping ? -Math.abs(Math.sin(sceneFrame * 0.24)) * 90 : 0;
  const xWalk =
    isRunning || scene.pose === "walking"
      ? interpolate(sceneProgress, [0, 1], [-120, 120])
      : 0;

  const camZoom =
    scene.cameraFraming === "closeup"
      ? 1.48
      : scene.cameraFraming === "low-angle"
      ? 1.24
      : scene.cameraFraming === "split"
      ? 1.12
      : 1.0;
  const camYOffset = scene.cameraFraming === "closeup" ? 190 : 0;

  const propEmoji =
    scene.prop === "idea"
      ? "💡"
      : scene.prop === "chart"
      ? "📈"
      : scene.prop === "warning"
      ? "⚠️"
      : scene.prop === "heart"
      ? "❤️"
      : scene.prop === "clock"
      ? "⏱️"
      : scene.prop === "checklist"
      ? "✅"
      : scene.prop === "trophy"
      ? "🏆"
      : "🚀";

  const isDarkTheme = scene.theme === "night" || scene.theme === "blueprint" || scene.theme === "city";

  return (
    <AbsoluteFill style={{ background: palette.bg, color: palette.ink, fontFamily: HF_FONT_SANS, overflow: "hidden" }}>
      <VoiceoverAudio audioFile={audioFile} />
      <VipAtmosphericOverlay
        variant={isDarkTheme ? "dark-luxury" : "cream-editorial"}
        accentColor={activeAccent}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="STORYBOARD STUDIO"
      />

      {/* Background Scenic Layer */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0 }}
      >
        {scene.theme === "city" ? (
          <>
            <rect x="70" y="640" width="180" height="860" fill={palette.hill1} rx="12" />
            <rect x="290" y="520" width="220" height="980" fill={palette.hill2} rx="12" />
            <rect x="570" y="590" width="200" height="910" fill={palette.hill1} rx="12" />
            <rect x="810" y="480" width="200" height="1020" fill={palette.hill2} rx="12" />
          </>
        ) : (
          <>
            <circle
              cx="840"
              cy="320"
              r={95 + Math.sin(sceneFrame * 0.08) * 6}
              fill={scene.theme === "night" ? "#fef08a" : "#ffffff"}
              opacity={scene.theme === "night" ? 0.85 : 0.65}
            />
            <path d="M 0 1320 Q 270 1180 560 1290 T 1080 1240 L 1080 1920 L 0 1920 Z" fill={palette.hill1} />
            <path d="M 0 1410 Q 340 1310 700 1420 T 1080 1380 L 1080 1920 L 0 1920 Z" fill={palette.hill2} />
          </>
        )}
        <rect x="0" y="1490" width="1080" height="430" fill={palette.floor} />
      </svg>

      {/* Top Narrative Card */}
      <div
        style={{
          position: "absolute",
          top: 98,
          left: 64,
          right: 64,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          zIndex: 10,
        }}
      >
        <HyperFramesSceneMotion
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          sceneIndex={sceneIndex}
          totalScenes={totalScenes}
          style={{ alignItems: "center", gap: 14 }}
        >
        <div
          style={{
            fontFamily: HF_FONT_MONO,
            backgroundColor: activeAccent,
            color: "#ffffff",
            padding: "8px 22px",
            borderRadius: 999,
            fontSize: 19,
            fontWeight: 700,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
          }}
        >
          {scene.badge} · {title}
        </div>
        <div
          style={{
            backgroundColor: "rgba(255,255,255,0.94)",
            border: "1px solid rgba(15, 23, 42, 0.12)",
            color: "#0f172a",
            padding: "18px 28px",
            borderRadius: 24,
            fontSize: scene.text.length > 64 ? 28 : 34,
            fontWeight: 800,
            textAlign: "center",
            lineHeight: 1.22,
            overflowWrap: "break-word",
            wordBreak: "normal",
            boxShadow: "0 18px 40px rgba(0,0,0,0.2)",
          }}
        >
          {scene.text}
        </div>
        {scene.semanticIcon && (
          <div style={{ marginTop: 8 }}>
            <SemanticVectorIcon
              icon={scene.semanticIcon as SemanticIconId}
              size={112}
              variant="sticker"
              accentColor={activeAccent}
            />
          </div>
        )}
        </HyperFramesSceneMotion>
      </div>

      {/* Character & Scene Props with Dynamic Camera Framing */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 15,
          transform: `translateY(${camYOffset}px) scale(${camZoom})`,
          transformOrigin: "540px 1040px",
        }}
      >
        {/* Contextual Office Desk Prop */}
        {isDesk && (
          <g transform="translate(680, 1260)">
            <rect x="-130" y="0" width="260" height="24" rx="8" fill="#78350f" />
            <rect x="-110" y="24" width="20" height="210" fill="#451a03" />
            <rect x="90" y="24" width="20" height="210" fill="#451a03" />
            <polygon points="-50,0 50,0 70,-80 -30,-80" fill="#334155" />
          </g>
        )}

        <ellipse cx={540 + xWalk} cy="1505" rx="125" ry="22" fill="rgba(0,0,0,0.25)" />

        <g transform={`translate(${540 + xWalk}, ${1140 + jumpOffset})`}>
          <g transform={`translate(-18, 85) rotate(${legSwing})`}>
            <line x1="0" y1="0" x2="-22" y2="145" stroke={palette.ink} strokeWidth="16" strokeLinecap="round" />
            <line x1="-22" y1="145" x2="-36" y2="275" stroke={palette.ink} strokeWidth="16" strokeLinecap="round" />
          </g>
          <g transform={`translate(18, 85) rotate(${-legSwing})`}>
            <line x1="0" y1="0" x2="22" y2="145" stroke={palette.ink} strokeWidth="16" strokeLinecap="round" />
            <line x1="22" y1="145" x2="38" y2="275" stroke={palette.ink} strokeWidth="16" strokeLinecap="round" />
          </g>

          <line
            x1="0"
            y1="-120"
            x2={isRunning ? 22 : 0}
            y2="95"
            stroke={palette.ink}
            strokeWidth="18"
            strokeLinecap="round"
          />

          <g transform={`translate(${isRunning ? 12 : 0}, -90) rotate(${leftArmAngle})`}>
            <line x1="0" y1="0" x2="-90" y2="65" stroke={palette.ink} strokeWidth="15" strokeLinecap="round" />
            <line x1="-90" y1="65" x2="-150" y2="20" stroke={palette.ink} strokeWidth="15" strokeLinecap="round" />
          </g>

          <g transform={`translate(${isRunning ? 12 : 0}, -90) rotate(${rightArmAngle})`}>
            <line x1="0" y1="0" x2="90" y2="65" stroke={palette.ink} strokeWidth="15" strokeLinecap="round" />
            <line x1="90" y1="65" x2="145" y2="15" stroke={palette.ink} strokeWidth="15" strokeLinecap="round" />
          </g>

          <g transform={`translate(${isRunning ? 26 : 0}, -195)`}>
            <circle
              cx="0"
              cy="0"
              r="72"
              fill={scene.theme === "night" || scene.theme === "blueprint" || scene.theme === "city" ? "#1e293b" : "#ffffff"}
              stroke={palette.ink}
              strokeWidth="12"
            />
            {renderFace(scene.mood, palette.ink)}
          </g>

          {scene.prop !== "none" && (
            <g transform={`translate(210, -240) scale(${beatPop})`}>
              <circle cx="0" cy="0" r="64" fill={activeAccent} />
              <text x="0" y="18" textAnchor="middle" fontSize="54" fill="#ffffff">
                {propEmoji}
              </text>
            </g>
          )}
        </g>
      </svg>

      <Subtitles
        words={words}
        script={script}
        durationInSeconds={durationInSeconds}
        variant="word-pop-bottom"
        accentColor="#facc15"
      />
      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
