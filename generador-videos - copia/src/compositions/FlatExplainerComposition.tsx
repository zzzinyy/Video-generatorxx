import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FlatExplainerProps, FlatExplainerScene } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { FlatAudioLayer } from "../components/flat/FlatAudioLayer";
import { FlatSceneStage, SunburstBackdrop, SunburstTransitionOverlay } from "../components/flat/FlatSceneStage";
import { resolveActiveScene } from "../utils/sceneTimeline";
import { stripMarkdown } from "../utils/semanticIcons";
import {
  HF_FONT_MONO,
  HF_FONT_SANS,
  HyperFramesSceneMotion,
  VipAtmosphericOverlay,
} from "../components/HyperFramesPolish";

function renderHighlightedHeadline(headline: string, keyword: string, enterSpring: number) {
  const safeHead = stripMarkdown(headline || "Explicación visual");
  const safeKey = stripMarkdown(keyword || "").trim();
  const lowerHead = safeHead.toLowerCase();
  const lowerKey = safeKey.toLowerCase();
  const idx = lowerKey ? lowerHead.indexOf(lowerKey) : -1;

  if (idx === -1 || !safeKey) {
    return (
      <span>
        {safeHead}
        {safeKey ? (
          <>
            {" "}
            <span
              style={{
                display: "inline-block",
                position: "relative",
                color: "#FFFFFF",
                backgroundColor: "#E63926",
                padding: "3px 18px",
                borderRadius: 12,
                boxShadow: "4px 5px 0 #111111",
                border: "3.5px solid #111111",
                transform: `rotate(-1.6deg) scale(${0.9 + enterSpring * 0.1})`,
              }}
            >
              {safeKey}
            </span>
          </>
        ) : null}
      </span>
    );
  }

  const before = safeHead.slice(0, idx);
  const match = safeHead.slice(idx, idx + safeKey.length);
  const after = safeHead.slice(idx + safeKey.length);

  return (
    <>
      {before}
      <span
        style={{
          display: "inline-block",
          position: "relative",
          color: "#FFFFFF",
          backgroundColor: "#E63926",
          padding: "2px 18px",
          margin: "0 4px",
          borderRadius: 12,
          border: "3.5px solid #111111",
          boxShadow: "4px 5px 0 #111111",
          transform: `rotate(-1.6deg) scale(${0.9 + enterSpring * 0.1})`,
        }}
      >
        {match}
      </span>
      {after}
    </>
  );
}

export const FlatExplainerComposition: React.FC<FlatExplainerProps> = ({
  title = "Explicación Visual",
  script = "",
  audioFile,
  words = [],
  durationInSeconds = 18,
  scenes,
  watermark,
  highContrast = false,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<FlatExplainerScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "flat-fallback",
        durationSec: durationInSeconds || 8,
        stepNumber: 1,
        totalSteps: 5,
        headline: stripMarkdown(title),
        highlightedKeyword: stripMarkdown(title).split(/\s+/).pop() || "Clave",
        stickerIcon: "brain-idea",
        stickerBadge: "CLAVE",
        captionLine: stripMarkdown(script),
        cameraScale: "wide",
        layout: "multi-stage",
        showStepCircles: true,
        objects: [
          {
            kind: "document",
            label: "CLAVE",
            slot: "left",
            motion: "float",
          },
          {
            kind: "pawn-citizen",
            slot: "right",
            motion: "bob",
          },
        ],
      },
    ];
  }, [durationInSeconds, scenes, script, title]);

  const { scene, sceneIndex, sceneStartFrame, sceneFrame, sceneDurationFrames } =
    resolveActiveScene(safeScenes, frame, durationInFrames);

  const titleSpring = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 135 },
  });

  const isSunburst = scene.layout === "sunburst-intro";
  const isSummary = scene.layout === "summary-grid";
  const isClosing = scene.layout === "closing-card";
  const hasSunburstBurst = (sceneIndex === 1 || isSummary) && sceneFrame < 11;
  const showStepCircles = scene.showStepCircles ?? (!isSunburst && !isClosing && scene.layout !== "poll-card");

  const steppedFrame = Math.floor(frame / 5);
  const stopMotionJitterX = ((steppedFrame % 3) - 1) * 0.9;
  const stopMotionJitterY = (((steppedFrame * 7) % 3) - 1) * 0.9;

  const headlineText = stripMarkdown(
    coverHeadlineOverride && frame <= 24 ? coverHeadlineOverride : scene.headline || title
  );
  const headlineFontSize =
    headlineText.length > 46 ? 48 : headlineText.length > 28 ? 58 : 68;

  const totalProgress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));
  const remainingSec = Math.max(0, Math.ceil((durationInFrames - frame) / fps));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: highContrast ? "#FFFBEB" : "#FAF3DD",
        backgroundImage: highContrast
          ? "radial-gradient(rgba(17,17,17,0.09) 1.5px, transparent 1.5px)"
          : "radial-gradient(circle at 50% 45%, rgba(250, 243, 221, 0) 45%, rgba(226, 204, 152, 0.34) 100%), radial-gradient(rgba(17,17,17,0.065) 1.5px, transparent 1.5px)",
        backgroundSize: highContrast ? "22px 22px" : "100% 100%, 22px 22px",
        backgroundPosition: highContrast ? `${stopMotionJitterX}px ${stopMotionJitterY}px` : `0 0, ${stopMotionJitterX}px ${stopMotionJitterY}px`,
        filter: highContrast ? "contrast(1.08) saturate(1.1)" : undefined,
        color: "#111111",
        fontFamily: HF_FONT_SANS,
        // Márgenes seguros: nada de texto se corta por los bordes superior/inferior.
        // paddingTop 120px protege el titular de cabecera; paddingBottom 180px protege
        // subtítulos y barra de progreso al pie.
        padding: "120px 64px 180px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        overflow: "hidden",
      }}
    >
      {/* Subtle Stop-Motion Tactile SVG Paper & Stroke Filter (stepped every 5 frames) */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden>
        <defs>
          <filter id="flat-stopmotion-paper">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.032"
              numOctaves="2"
              seed={(steppedFrame % 12) + 1}
              result="noise"
            />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.35" />
          </filter>
        </defs>
      </svg>

      <VoiceoverAudio audioFile={audioFile} />
      <FlatAudioLayer
        sceneIndex={sceneIndex}
        sceneStartFrame={sceneStartFrame}
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        objectCount={scene.objects?.length || 1}
        isClosing={isClosing}
        hasSunburstBurst={sceneIndex === 1 || isSummary || isSunburst}
        hasImpactStamp={
          Boolean(scene.impactShake) ||
          Boolean(scene.objects?.some((o) => o.overlayBadge === "prohibited" || o.overlayBadge === "cross"))
        }
        isPollCard={scene.layout === "poll-card"}
        words={words}
      />
      <VipAtmosphericOverlay
        variant="cream-editorial"
        accentColor="#E63926"
        sceneIndex={sceneIndex}
        totalScenes={safeScenes.length}
        sceneFrame={sceneFrame}
        showProgressStrip={false}
        showCornerChrome={!isSunburst}
      />

      {isSunburst && <SunburstBackdrop sceneFrame={sceneFrame} />}
      {hasSunburstBurst && <SunburstTransitionOverlay sceneFrame={sceneFrame} durationFrames={11} />}

      {/* Fixed Top Block Header + Optional 1-5 Step Circles */}
      {!isClosing && (
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
            opacity: titleSpring,
            transform: `translateY(${interpolate(titleSpring, [0, 1], [18, 0])}px)`,
            zIndex: 20,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: headlineFontSize,
              fontWeight: 950,
              lineHeight: 1.2,
              letterSpacing: "-0.025em",
              textAlign: "center",
              color: "#111111",
              overflowWrap: "break-word",
              wordBreak: "normal",
              whiteSpace: "normal",
              maxWidth: "100%",
            }}
          >
            {renderHighlightedHeadline(headlineText, scene.highlightedKeyword, titleSpring)}
          </h1>

          {showStepCircles && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
              }}
            >
              {[1, 2, 3, 4, 5].map((step) => {
                const isCurrent = step === scene.stepNumber;
                const isDone = step < scene.stepNumber;
                const active = isCurrent || isDone;
                return (
                  <div
                    key={step}
                    style={{
                      width: isCurrent ? 64 : 54,
                      height: isCurrent ? 64 : 54,
                      borderRadius: "50%",
                      backgroundColor: isCurrent ? "#E63926" : isDone ? "#111111" : "#FFFFFF",
                      color: active ? "#FFFFFF" : "#111111",
                      border: "4px solid #111111",
                      boxShadow: isCurrent ? "0 5px 0 #111111" : "0 3px 0 #111111",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: HF_FONT_MONO,
                      fontSize: isCurrent ? 30 : 24,
                      fontWeight: 950,
                      transform: isCurrent ? `scale(${0.92 + titleSpring * 0.12})` : "scale(1)",
                    }}
                  >
                    {step}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Multi-Object Interactive Stage / Sunburst / Schedule / Summary / Poll / Closing */}
      <HyperFramesSceneMotion
        sceneFrame={sceneFrame}
        sceneDurationFrames={sceneDurationFrames}
        sceneIndex={sceneIndex}
        totalScenes={safeScenes.length}
        style={{
          flex: 1,
          width: "100%",
          minHeight: 0,
          alignItems: "center",
          justifyContent: "center",
          filter: "url(#flat-stopmotion-paper)",
        }}
      >
        <FlatSceneStage
          scene={scene}
          sceneIndex={sceneIndex}
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          fps={fps}
          watermark={watermark}
          renderHighlightedHeadline={renderHighlightedHeadline}
        />
      </HyperFramesSceneMotion>

      {/* Word-by-Word Highlighted Subtitles */}
      {!isClosing && (
        <Subtitles
          words={words}
          script={script}
          durationInSeconds={durationInSeconds}
          variant="flat-highlight"
          accentColor="#E63926"
        />
      )}

      {/* Bottom Progress Bar with Sliding Countdown Circle */}
      {!isSunburst && !isClosing && (
        <div
          style={{
            position: "absolute",
            left: 88,
            right: 88,
            bottom: 84,
            height: 68,
            display: "flex",
            alignItems: "center",
            pointerEvents: "none",
            zIndex: 60,
          }}
        >
          <div
            style={{
              width: "100%",
              height: 16,
              backgroundColor: "rgba(17,17,17,0.14)",
              border: "3px solid #111111",
              borderRadius: 999,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${totalProgress * 100}%`,
                height: "100%",
                backgroundColor: "#E63926",
              }}
            />
          </div>

          <div
            style={{
              position: "absolute",
              left: `calc(${totalProgress * 100}% - 34px)`,
              width: 68,
              height: 68,
              borderRadius: "50%",
              backgroundColor: "#FFFFFF",
              border: "4.5px solid #E63926",
              boxShadow: "0 5px 0 #111111",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#111111",
              fontFamily: HF_FONT_MONO,
              fontSize: 28,
              fontWeight: 950,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {remainingSec}
          </div>
        </div>
      )}

      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
