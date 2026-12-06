import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Explainer3DCameraPreset,
  Explainer3DLayout,
  Explainer3DProps,
  Explainer3DScene,
  Explainer3DShape,
} from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { ThreeCameraRig } from "../components/ThreeCameraRig";
import { resolveActiveScene } from "../utils/sceneTimeline";
import {
  HF_FONT_MONO,
  HF_FONT_SANS,
  HyperFramesSceneMotion,
  VipAtmosphericOverlay,
} from "../components/HyperFramesPolish";

function getShapePosition(
  layout: Explainer3DLayout,
  index: number,
  total: number,
  sceneFrame: number
): [number, number, number] {
  const bob = Math.sin(sceneFrame * 0.08 + index * 1.3) * 0.22;
  switch (layout) {
    case "stacked-layers":
      return [0, (1 - index) * 1.55 + bob * 0.4, 0];
    case "aerial-radar": {
      const ang = sceneFrame * 0.04 + (index * Math.PI * 2) / Math.max(1, total);
      return [Math.cos(ang) * 2.1, bob, Math.sin(ang) * 2.1];
    }
    case "network-cluster":
      return [
        index === 0 ? -1.85 : index === 1 ? 0 : 1.85,
        index === 1 ? 1.15 + bob : -0.75 + bob,
        index === 1 ? -0.4 : 0.4,
      ];
    case "convergence": {
      const spread = Math.max(0.55, 2.2 - (sceneFrame % 90) * 0.015);
      return [(index - 1) * spread, bob, 0];
    }
    case "hero-closeup":
      return [(index - 1) * 2.6, bob, index === 1 ? 0.6 : -1.4];
    case "orbit-system":
    case "pipeline-flow":
    default:
      return [(index - 1) * 2.15, bob, 0];
  }
}

function getCameraForExplainer(
  preset: Explainer3DCameraPreset,
  focusPos: [number, number, number],
  sceneProgress: number,
  sceneFrame: number
): { position: [number, number, number]; target: [number, number, number] } {
  const sway = Math.sin(sceneFrame * 0.04) * 0.3;
  switch (preset) {
    case "closeup-hero":
      return {
        position: [focusPos[0] + sway * 0.5, focusPos[1] + 0.6, 3.8],
        target: focusPos,
      };
    case "aerial-top":
      return {
        position: [sway, 6.2, 3.2],
        target: [0, 0, 0],
      };
    case "low-angle":
      return {
        position: [sway, -1.35, 6.1],
        target: [0, 0.55, 0],
      };
    case "side-tracking":
      return {
        position: [interpolate(sceneProgress, [0, 1], [-3.2, 3.2]), 1.35, 6.1],
        target: [0, 0, 0],
      };
    case "push-in":
      return {
        position: [0.3, 1.4, interpolate(sceneProgress, [0, 1], [7.8, 4.4])],
        target: [0, 0, 0],
      };
    case "wide-orbit":
    default: {
      const ang = interpolate(sceneProgress, [0, 1], [-0.45, 0.45]);
      return {
        position: [Math.sin(ang) * 6.8, 1.65, Math.cos(ang) * 6.8],
        target: [0, 0, 0],
      };
    }
  }
}

const ShapeMesh: React.FC<{
  shape: Explainer3DShape;
  index: number;
  total: number;
  layout: Explainer3DLayout;
  isFocused: boolean;
  sceneFrame: number;
  fps: number;
}> = ({ shape, index, total, layout, isFocused, sceneFrame, fps }) => {
  const enter = spring({
    frame: Math.max(0, sceneFrame - index * 6),
    fps,
    config: { damping: 13, stiffness: 110 },
  });

  const pos = getShapePosition(layout, index, total, sceneFrame);
  const rotY = sceneFrame * 0.03 + index * 0.8;
  const rotX = sceneFrame * 0.018;
  const scale = Math.max(0.01, enter * (isFocused ? 1.18 : 0.88));

  return (
    <group position={pos} rotation={[rotX, rotY, 0]} scale={[scale, scale, scale]}>
      <mesh castShadow receiveShadow>
        {shape.kind === "torus" && <torusGeometry args={[0.72, 0.26, 24, 48]} />}
        {shape.kind === "icosahedron" && <icosahedronGeometry args={[0.85, 0]} />}
        {shape.kind === "octahedron" && <octahedronGeometry args={[0.9, 0]} />}
        {shape.kind === "cylinder" && <cylinderGeometry args={[0.65, 0.65, 1.35, 32]} />}
        {shape.kind === "box" && <boxGeometry args={[1.25, 1.25, 1.25]} />}
        <meshStandardMaterial
          color={shape.color}
          roughness={0.25}
          metalness={0.25}
          emissive={isFocused ? shape.color : "#000000"}
          emissiveIntensity={isFocused ? 0.25 : 0}
        />
      </mesh>
    </group>
  );
};

export const Explainer3DComposition: React.FC<Explainer3DProps> = ({
  title,
  kicker = "EXPLICACIÓN 3D",
  script,
  audioFile,
  words,
  durationInSeconds,
  shapes = [
    { kind: "icosahedron", label: "Entrada", color: "#38bdf8" },
    { kind: "torus", label: "Proceso", color: "#a855f7" },
    { kind: "octahedron", label: "Resultado", color: "#22c55e" },
  ],
  accentColor = "#38bdf8",
  scenes,
  watermark,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<Explainer3DScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "exp-fallback",
        durationSec: durationInSeconds || 8,
        kicker,
        headline: title,
        layout: "orbit-system",
        cameraPreset: "wide-orbit",
        focusIndex: 1,
        shapes,
      },
    ];
  }, [durationInSeconds, kicker, scenes, shapes, title]);

  const { scene, sceneFrame, sceneDurationFrames, sceneProgress, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const visibleShapes = (scene.shapes || shapes).slice(0, 3);
  const focusShapePos = getShapePosition(
    scene.layout,
    scene.focusIndex % visibleShapes.length,
    visibleShapes.length,
    sceneFrame
  );
  const cam = getCameraForExplainer(scene.cameraPreset, focusShapePos, sceneProgress, sceneFrame);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#080c18",
        color: "#ffffff",
        fontFamily: HF_FONT_SANS,
      }}
    >
      <VoiceoverAudio audioFile={audioFile} />
      <VipAtmosphericOverlay
        variant="dark-luxury"
        accentColor={accentColor}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="STUDIO 3D"
      />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: cam.position, fov: 44 }}
        shadows
      >
        <ThreeCameraRig position={cam.position} target={cam.target} />
        <ambientLight intensity={0.68} />
        <directionalLight position={[5, 8, 6]} intensity={1.6} castShadow />
        <pointLight position={[-5, 3, -3]} intensity={1.2} color="#38bdf8" />
        <pointLight position={[5, -2, 4]} intensity={0.9} color="#a855f7" />

        <mesh position={[0, -2.0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[8.5, 64]} />
          <meshStandardMaterial color="#111827" roughness={0.65} metalness={0.2} />
        </mesh>

        {visibleShapes.map((shape, idx) => (
          <ShapeMesh
            key={`${scene.id}-${idx}`}
            shape={shape}
            index={idx}
            total={visibleShapes.length}
            layout={scene.layout}
            isFocused={idx === scene.focusIndex % visibleShapes.length}
            sceneFrame={sceneFrame}
            fps={fps}
          />
        ))}
      </ThreeCanvas>

      {/* Top Overlay Header */}
      <div
        style={{
          position: "absolute",
          top: 102,
          left: 64,
          right: 64,
          textAlign: "center",
          pointerEvents: "none",
          zIndex: 30,
        }}
      >
        <HyperFramesSceneMotion
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          sceneIndex={sceneIndex}
          totalScenes={totalScenes}
          style={{ alignItems: "center" }}
        >
        <div
          style={{
            display: "inline-block",
            padding: "8px 22px",
            borderRadius: 999,
            backgroundColor: "rgba(15, 23, 42, 0.72)",
            backdropFilter: "blur(14px)",
            border: `1.5px solid ${accentColor}`,
            color: accentColor,
            fontFamily: HF_FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.2em",
            marginBottom: 16,
          }}
        >
          {scene.kicker} · {String(sceneIndex + 1).padStart(2, "0")}/{String(totalScenes).padStart(2, "0")}
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: scene.headline.length > 44 ? 42 : 54,
            fontWeight: 900,
            lineHeight: 1.12,
            letterSpacing: "-0.025em",
            overflowWrap: "break-word",
            wordBreak: "normal",
            textShadow: "0 12px 32px rgba(0,0,0,0.7)",
          }}
        >
          {scene.headline}
        </h1>
        </HyperFramesSceneMotion>
      </div>

      {/* Shape Legend Pills */}
      <div
        style={{
          position: "absolute",
          bottom: 332,
          left: 52,
          right: 52,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 14,
          pointerEvents: "none",
          zIndex: 30,
        }}
      >
        {visibleShapes.map((shape, idx) => {
          const isFocused = idx === scene.focusIndex % visibleShapes.length;
          return (
            <div
              key={idx}
              style={{
                backgroundColor: isFocused ? "rgba(15, 23, 42, 0.86)" : "rgba(11, 14, 22, 0.72)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                border: `1.5px solid ${isFocused ? shape.color : "rgba(255,255,255,0.2)"}`,
                borderRadius: 18,
                padding: "10px 18px",
                fontSize: 21,
                fontWeight: isFocused ? 800 : 600,
                color: "#ffffff",
                maxWidth: 320,
                textAlign: "center",
                overflowWrap: "break-word",
                boxShadow: isFocused ? `0 10px 28px ${shape.color}33` : "0 8px 20px rgba(0,0,0,0.35)",
                transform: isFocused ? "scale(1.05)" : "scale(0.96)",
              }}
            >
              {shape.label}
            </div>
          );
        })}
      </div>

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
