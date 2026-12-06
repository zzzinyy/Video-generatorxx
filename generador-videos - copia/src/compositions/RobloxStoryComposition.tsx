import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { RobloxAvatarConfig, RobloxCameraShot, RobloxScene, RobloxStoryProps } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { RobloxAvatar } from "./roblox/RobloxAvatar";
import { RobloxEnvironment } from "./roblox/RobloxEnvironments";
import { ThreeCameraRig } from "../components/ThreeCameraRig";
import { resolveActiveScene } from "../utils/sceneTimeline";
import { HF_FONT_MONO, HF_FONT_SANS, VipAtmosphericOverlay } from "../components/HyperFramesPolish";

function getCameraForShot(
  shot: RobloxCameraShot,
  focusAvatar: RobloxAvatarConfig | undefined,
  activeScene: RobloxScene | undefined,
  sceneFrame: number,
  sceneProgress: number
): { position: [number, number, number]; target: [number, number, number] } {
  const fx = focusAvatar?.position[0] ?? 0;
  const fy = focusAvatar?.position[1] ?? 0;
  const fz = focusAvatar?.position[2] ?? 0;
  const ry = focusAvatar?.rotationY ?? 0;
  const sway = Math.sin(sceneFrame * 0.04) * 0.25;
  const impactEnvelope = Math.exp(-sceneFrame / 18);
  const impactX = Math.sin(sceneFrame * 2.1) * 0.16 * impactEnvelope;
  const impactY = Math.cos(sceneFrame * 1.7) * 0.1 * impactEnvelope;
  const entityPresence = activeScene?.entityPresence ?? "none";
  const env = activeScene?.environment ?? "hill_town";

  // World position of protagonist's right hand holding a 3D prop (shoulder at [+0.74, 1.88, 0])
  const hx = fx + (0.74 * Math.cos(ry) + 0.87 * Math.sin(ry));
  const hy = fy + 1.6;
  const hz = fz + (-0.74 * Math.sin(ry) + 0.87 * Math.cos(ry));

  switch (shot) {
    case "wide_establishing":
      return {
        position: [
          interpolate(sceneProgress, [0, 1], [-1.4, 1.4]) + sway,
          6.4,
          interpolate(sceneProgress, [0, 1], [12.8, 11.2]),
        ],
        target: [0, 1.85, -3.6],
      };

    case "over_monster_shoulder": {
      if (entityPresence === "edge_giant_hands") {
        return {
          position: [-3.8 + sway * 0.35, 10.4, -18.8],
          target: [fx * 0.4, fy + 1.35, fz - 1.2],
        };
      }
      if (entityPresence === "hill_waver_entity" || entityPresence === "giant_reveal_eyes") {
        return {
          position: [3.35 + sway * 0.35, 10.8, -21.2],
          target: [fx * 0.35, fy + 1.4, fz - 1.5],
        };
      }
      return {
        position: [2.8 + sway * 0.4, 5.9, -9.8],
        target: [fx * 0.4, fy + 1.35, fz],
      };
    }

    case "character_back_looking_up": {
      const lookTargetY =
        entityPresence !== "none"
          ? interpolate(sceneProgress, [0, 1], [5.4, 8.2])
          : env === "crystal_temple" || env === "dark_cave"
          ? interpolate(sceneProgress, [0, 1], [3.2, 5.0])
          : interpolate(sceneProgress, [0, 1], [3.3, 4.8]);
      const lookTargetZ =
        entityPresence !== "none"
          ? -15.5
          : env === "crystal_temple" || env === "dark_cave"
          ? -7.0
          : -4.4;
      return {
        position: [fx + 0.85 + sway * 0.2, fy + 1.58, fz + 3.45],
        target: [0, lookTargetY, lookTargetZ],
      };
    }

    case "monster_closeup": {
      if (entityPresence === "giant_reveal_eyes") {
        return {
          position: [sway * 0.3 + impactX * 0.5, 8.45 + impactY * 0.4, interpolate(sceneProgress, [0, 1], [-7.6, -9.0])],
          target: [0, 8.45, -13.5],
        };
      }
      if (entityPresence === "edge_giant_hands") {
        return {
          position: [interpolate(sceneProgress, [0, 1], [-1.4, 1.4]), 6.85, -8.8],
          target: [0, 6.5, -15.2],
        };
      }
      if (entityPresence === "hill_waver_entity") {
        return {
          position: [sway * 0.35 + impactX * 0.4, 8.95 + impactY * 0.4, interpolate(sceneProgress, [0, 1], [-12.0, -13.4])],
          target: [0, 8.65, -17.8],
        };
      }
      return {
        position: [sway * 0.25, 3.05, interpolate(sceneProgress, [0, 1], [-1.8, -2.8])],
        target: [0, 2.95, -6.5],
      };
    }

    case "prop_focus": {
      const hasHeldProp =
        (focusAvatar?.heldItem && focusAvatar.heldItem !== "none") ||
        (focusAvatar?.heldProp && focusAvatar.heldProp !== "none");
      if (hasHeldProp) {
        return {
          position: [
            hx + 0.72 + sway * 0.1,
            hy + 0.32,
            hz + interpolate(sceneProgress, [0, 1], [2.1, 1.65]),
          ],
          target: [hx, hy + 0.12, hz],
        };
      }
      if (env === "crystal_temple" || env === "dark_cave") {
        return {
          position: [1.1 + sway * 0.2, 2.8, interpolate(sceneProgress, [0, 1], [-3.2, -4.1])],
          target: [0, 2.45, -6.8],
        };
      }
      return {
        position: [0.7 + sway * 0.2, 3.25, interpolate(sceneProgress, [0, 1], [-1.3, -2.0])],
        target: [0, 3.2, -4.4],
      };
    }

    case "hero_medium_front":
      return {
        position: [fx + sway * 0.3, fy + 2.15, fz + interpolate(sceneProgress, [0, 1], [4.15, 3.35])],
        target: [fx, fy + 1.95, fz],
      };

    case "closeup": {
      const zPull = interpolate(sceneProgress, [0, 1], [3.3, 2.55]);
      return {
        position: [fx + sway * 0.35, fy + 2.48, fz + zPull],
        target: [fx, fy + 2.38, fz],
      };
    }
    case "over-shoulder": {
      const dir = fx >= 0 ? -1 : 1;
      return {
        position: [fx + dir * 2.4, fy + 2.6, fz + 3.5],
        target: [fx * 0.3, fy + 1.95, fz - 0.5],
      };
    }
    case "aerial":
      return {
        position: [interpolate(sceneProgress, [0, 1], [-2.2, 2.2]), 6.8, 6.2],
        target: [0, 1.2, -0.8],
      };
    case "low-angle":
      return {
        position: [fx - 1.2 + sway, 0.85, fz + 3.4],
        target: [fx, fy + 2.25, fz],
      };
    case "hero_low_angle":
      return {
        position: [fx - 0.85 + sway, 0.32, fz + 2.9],
        target: [fx, fy + 2.35, fz],
      };
    case "giant_reveal_tilt":
      return {
        position: [fx + sway, interpolate(sceneProgress, [0, 1], [1.25, 5.2]), fz + 7.4],
        target: [0, interpolate(sceneProgress, [0, 1], [1.8, 8.8]), -10.5],
      };
    case "dramatic_zoom":
      return {
        position: [fx + sway * 0.4, fy + 2.5, fz + interpolate(sceneProgress, [0, 1], [6.8, 2.35])],
        target: [fx, fy + 2.15, fz],
      };
    case "shake_impact":
      return {
        position: [fx + impactX, fy + 2.2 + impactY, fz + 3.4],
        target: [fx - impactX * 0.35, fy + 1.9, fz],
      };
    case "side-track":
      return {
        position: [interpolate(sceneProgress, [0, 1], [-3.8, 3.8]), 2.25, 4.6],
        target: [fx * 0.4, fy + 1.8, fz],
      };
    case "wide":
    default:
      return {
        position: [sway, 3.15, interpolate(sceneProgress, [0, 1], [8.2, 6.9])],
        target: [0, 1.65, -0.8],
      };
  }
}

function getSkyColor(env: RobloxScene["environment"]): string {
  switch (env) {
    case "night-forest":
      return "#020617";
    case "night-town":
      return "#090d1e";
    case "basement":
      return "#09090b";
    case "hill_town":
      return "#26354b";
    case "dark_cave":
      return "#09051a";
    case "crystal_temple":
      return "#10142d";
    case "bank":
      return "#1e293b";
    case "cafe":
      return "#292524";
    case "school":
      return "#e0f2fe";
    case "house":
      return "#bae6fd";
    default:
      return "#38bdf8";
  }
}

export const RobloxStoryComposition: React.FC<RobloxStoryProps> = ({
  script,
  audioFile,
  words,
  durationInSeconds,
  showCounters = false,
  scenes = [],
  watermark,
  subgenre = "creepy_rules",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<RobloxScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "fallback",
        durationSec: durationInSeconds || 8,
        environment: "night-town",
        cameraShot: "wide",
        focusCharacterId: "hero",
        captionLine: script,
        avatars: [
          {
            id: "hero",
            name: "Alex",
            skinColor: "#fcd34d",
            shirtColor: "#2563eb",
            pantsColor: "#1e293b",
            hairColor: "#451a03",
            hairStyle: "spiky",
            outfitPattern: "hoodie",
            accessory: "none",
            expression: "happy",
            position: [0, 0, 0],
            rotationY: 0,
            action: "talk",
          },
        ],
      },
    ];
  }, [durationInSeconds, scenes, script]);

  const { scene: activeScene, sceneFrame, sceneProgress, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const focusAvatar =
    activeScene.avatars.find((a) => a.id === activeScene.focusCharacterId) ??
    activeScene.avatars[0];

  const cam = getCameraForShot(
    activeScene.cameraShot,
    focusAvatar,
    activeScene,
    sceneFrame,
    sceneProgress
  );
  const skyColor = getSkyColor(activeScene.environment);
  const isDarkEnv =
    activeScene.environment === "night-forest" ||
    activeScene.environment === "night-town" ||
    activeScene.environment === "basement" ||
    activeScene.environment === "hill_town" ||
    activeScene.environment === "dark_cave" ||
    activeScene.environment === "crystal_temple";
  const accentColor =
    activeScene.elementColor ?? (subgenre === "fantasy_powers" ? "#a855f7" : "#f8fafc");

  return (
    <AbsoluteFill style={{ backgroundColor: skyColor, fontFamily: HF_FONT_SANS }}>
      {/* Voiceover is ALWAYS English for Roblox Story */}
      <VoiceoverAudio audioFile={audioFile} />
      <VipAtmosphericOverlay
        variant={isDarkEnv ? "dark-luxury" : "cream-editorial"}
        accentColor={accentColor}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        showCornerChrome={false}
      />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{
          position: cam.position,
          fov: 48,
        }}
        shadows
      >
        <ThreeCameraRig position={cam.position} target={cam.target} />
        <color attach="background" args={[skyColor]} />
        <hemisphereLight
          args={[
            isDarkEnv ? "#1e1b4b" : "#e0f2fe",
            isDarkEnv ? "#0f291e" : "#94a3b8",
            isDarkEnv ? 0.45 : 0.85,
          ]}
        />
        <ambientLight intensity={isDarkEnv ? 0.3 : 0.62} />
        <directionalLight
          position={[6, 10, 8]}
          intensity={isDarkEnv ? 0.55 : 1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={50}
          shadow-bias={-0.0005}
        />

        <RobloxEnvironment
          type={activeScene.environment}
          sceneFrame={sceneFrame}
          entityPresence={activeScene.entityPresence}
          elementColor={activeScene.elementColor}
        />

        {activeScene.avatars.map((avatar) => (
          <RobloxAvatar
            key={`${activeScene.id}-${avatar.id}`}
            avatar={avatar}
            sceneFrame={sceneFrame}
            fps={fps}
          />
        ))}
      </ThreeCanvas>

      {/* OPTIONAL Overhead Floating Counters (HIDDEN by default; shown ONLY when showCounters === true) */}
      {showCounters && (
        <div
          style={{
            position: "absolute",
            top: 90,
            left: 56,
            right: 56,
            display: "flex",
            justifyContent: "center",
            gap: 18,
            flexWrap: "wrap",
            pointerEvents: "none",
            zIndex: 30,
          }}
        >
          {activeScene.avatars
            .filter((a) => Boolean(a.overheadCounter))
            .map((a) => (
              <div
                key={a.id}
                style={{
                  backgroundColor: "rgba(11, 15, 25, 0.82)",
                  backdropFilter: "blur(16px)",
                  WebkitBackdropFilter: "blur(16px)",
                  border: "2px solid #facc15",
                  borderRadius: 20,
                  padding: "10px 24px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  boxShadow: "0 14px 34px rgba(0,0,0,0.5)",
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 700, color: "#cbd5e1" }}>
                  {a.name}:
                </span>
                <span style={{ fontFamily: HF_FONT_MONO, fontSize: 30, fontWeight: 800, color: "#facc15" }}>
                  {a.overheadCounter}
                </span>
              </div>
            ))}
        </div>
      )}

      {/* Centered English 1-2 Word Bold Subtitles */}
      <Subtitles
        words={words}
        script={script}
        durationInSeconds={durationInSeconds}
        variant="roblox-pop"
        accentColor="#ffffff"
      />
      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
