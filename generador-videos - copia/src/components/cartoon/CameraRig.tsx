import React from "react";
import { AbsoluteFill, Easing, interpolate, spring } from "remotion";
import {
  CartoonCameraMotion,
  CartoonCameraZoom,
  CartoonFraming,
  CartoonSecondaryActor,
  CartoonSpeaker,
} from "../../types/video";

export interface CameraRigProps {
  cameraMotion?: CartoonCameraMotion;
  cameraZoom?: CartoonCameraZoom;
  framing?: CartoonFraming;
  speaker: CartoonSpeaker;
  secondaryActor: CartoonSecondaryActor;
  sceneFrame: number;
  durationInFrames: number;
  fps: number;
  farLayer: React.ReactNode;
  midLayer: React.ReactNode;
  characterLayer: React.ReactNode;
}

function resolveMotion(
  cameraMotion: CartoonCameraMotion | undefined,
  cameraZoom: CartoonCameraZoom | undefined
): CartoonCameraMotion {
  if (cameraMotion) return cameraMotion;
  if (cameraZoom === "shake") return "camera_shake";
  if (cameraZoom === "extreme_closeup") return "snap_zoom_in";
  if (cameraZoom === "zoom_in") return "push_in_tension";
  return "push_in_tension";
}

export const CameraRig: React.FC<CameraRigProps> = ({
  cameraMotion,
  cameraZoom,
  framing = "full_scene",
  speaker,
  secondaryActor,
  sceneFrame,
  durationInFrames,
  fps,
  farLayer,
  midLayer,
  characterLayer,
}) => {
  const progress = Math.max(0, Math.min(1, sceneFrame / Math.max(1, durationInFrames)));
  const activeMotion = resolveMotion(cameraMotion, cameraZoom);

  // Base framing zoom & speaker focal shift (waist-up ~65% height on medium_closeup)
  const isCloseup = framing === "medium_closeup" && activeMotion !== "pan_to_rival";
  const baseScale = isCloseup ? 1.56 : activeMotion === "pan_to_rival" ? 1.12 : 1.0;

  let focalShiftX = 0;
  if (isCloseup) {
    if (secondaryActor === "grandma") {
      focalShiftX = speaker === "grandma" ? 175 : -125;
    } else if (secondaryActor !== "none" && secondaryActor !== "board_4_members") {
      focalShiftX = speaker === "protagonist" ? 135 : -175;
    }
  }
  const baseShiftY = isCloseup ? -145 : 0;

  // Dynamic motion delta (before parallax layer multiplier)
  let deltaScale = 0;
  let deltaX = 0;
  let deltaY = 0;

  switch (activeMotion) {
    case "snap_zoom_in": {
      // Jumps from scale(1) to scale(1.22) within first 6 frames with firm spring settle
      const quickRamp = interpolate(sceneFrame, [0, 6], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      });
      const overshoot = spring({
        frame: sceneFrame,
        fps,
        config: { damping: 11, stiffness: 280, mass: 0.65 },
      });
      const combined = quickRamp * 0.55 + overshoot * 0.45;
      deltaScale = combined * 0.22 + progress * 0.03;
      deltaY = -combined * 42;
      break;
    }

    case "camera_shake": {
      // Rapid +/-14px oscillation decaying exponentially across 12 frames
      const decay = sceneFrame <= 14 ? Math.exp(-sceneFrame / 4.2) : 0;
      deltaX = Math.sin(sceneFrame * 2.55) * 14 * decay;
      deltaY = Math.cos(sceneFrame * 3.15) * 14 * decay;
      deltaScale = 0.08 * decay + interpolate(progress, [0, 1], [0.06, 0.02]);
      break;
    }

    case "pan_to_rival": {
      // Horizontal pan (+180px -> -180px) smoothly across protagonist <-> rival
      const easedPan = interpolate(progress, [0.06, 0.78], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.cubic),
      });
      deltaX = interpolate(easedPan, [0, 1], [180, -180]);
      deltaScale = 0.04;
      break;
    }

    case "pov_night_ride": {
      // Road bounce + forward rush toward horizon
      deltaY = Math.sin(sceneFrame * 0.65) * 4.5 - interpolate(progress, [0, 1], [0, 26]);
      deltaX = Math.cos(sceneFrame * 0.32) * 3;
      deltaScale = interpolate(progress, [0, 1], [0.02, 0.14]);
      break;
    }

    case "dramatic_pull_back": {
      const pull = interpolate(progress, [0, 1], [1, 0], {
        easing: Easing.out(Easing.quad),
      });
      deltaScale = pull * 0.26;
      deltaY = -pull * 46;
      break;
    }

    case "push_in_tension":
    default: {
      deltaScale = interpolate(progress, [0, 1], [0, 0.14], {
        easing: Easing.inOut(Easing.sin),
      });
      deltaY = interpolate(progress, [0, 1], [0, -24]);
      break;
    }
  }

  // Real 3-layer optical parallax speeds: far 0.3x, mid 0.7x, characters 1.0x
  const buildLayerTransform = (parallaxFactor: number) => {
    const s = baseScale + deltaScale * parallaxFactor;
    const x = focalShiftX + deltaX * parallaxFactor;
    const y = baseShiftY + deltaY * parallaxFactor;
    return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
  };

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: buildLayerTransform(0.3),
          transformOrigin: "50% 62%",
          willChange: "transform",
        }}
      >
        {farLayer}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          transform: buildLayerTransform(0.7),
          transformOrigin: "50% 62%",
          willChange: "transform",
        }}
      >
        {midLayer}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          transform: buildLayerTransform(1.0),
          transformOrigin: "50% 62%",
          willChange: "transform",
        }}
      >
        {characterLayer}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
