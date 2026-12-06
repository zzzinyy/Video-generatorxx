import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Educational3DProps,
  EducationalArrow,
  EducationalCameraPreset,
  EducationalModelType,
  EducationalScene,
  EducationalVisualStage,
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

function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([70, 145, 215, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const ToonOutlineCone: React.FC<{
  args: [number, number, number, number?, boolean?, number?, number?];
  color: string;
  gradientMap: THREE.DataTexture;
  position?: [number, number, number];
  rotation?: [number, number, number];
  emissive?: string;
  emissiveIntensity?: number;
}> = ({
  args,
  color,
  gradientMap,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  emissive = "#000000",
  emissiveIntensity = 0,
}) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow receiveShadow>
      <coneGeometry args={args} />
      <meshToonMaterial
        color={color}
        gradientMap={gradientMap}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
    <mesh scale={[1.055, 1.035, 1.055]}>
      <coneGeometry args={args} />
      <meshBasicMaterial color="#09090b" side={THREE.BackSide} />
    </mesh>
  </group>
);

const ToonOutlineCylinder: React.FC<{
  args: [number, number, number, number?, number?, boolean?, number?, number?];
  color: string;
  gradientMap: THREE.DataTexture;
  position?: [number, number, number];
  rotation?: [number, number, number];
  emissive?: string;
  emissiveIntensity?: number;
}> = ({
  args,
  color,
  gradientMap,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  emissive = "#000000",
  emissiveIntensity = 0,
}) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow receiveShadow>
      <cylinderGeometry args={args} />
      <meshToonMaterial
        color={color}
        gradientMap={gradientMap}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
    <mesh scale={[1.055, 1.035, 1.055]}>
      <cylinderGeometry args={args} />
      <meshBasicMaterial color="#09090b" side={THREE.BackSide} />
    </mesh>
  </group>
);

const ToonOutlineSphere: React.FC<{
  args: [number, number, number, number?, number?, number?, number?];
  color: string;
  gradientMap: THREE.DataTexture;
  position?: [number, number, number];
  emissive?: string;
  emissiveIntensity?: number;
}> = ({
  args,
  color,
  gradientMap,
  position = [0, 0, 0],
  emissive = "#000000",
  emissiveIntensity = 0,
}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <sphereGeometry args={args} />
      <meshToonMaterial
        color={color}
        gradientMap={gradientMap}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
    <mesh scale={[1.06, 1.06, 1.06]}>
      <sphereGeometry args={args} />
      <meshBasicMaterial color="#09090b" side={THREE.BackSide} />
    </mesh>
  </group>
);

const ToonOutlineBox: React.FC<{
  args: [number, number, number];
  color: string;
  gradientMap: THREE.DataTexture;
  position?: [number, number, number];
  rotation?: [number, number, number];
}> = ({ args, color, gradientMap, position = [0, 0, 0], rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshToonMaterial color={color} gradientMap={gradientMap} />
    </mesh>
    <mesh scale={[1.06, 1.06, 1.06]}>
      <boxGeometry args={args} />
      <meshBasicMaterial color="#09090b" side={THREE.BackSide} />
    </mesh>
  </group>
);

function getCameraForEducationalPreset(
  preset: EducationalCameraPreset,
  sceneProgress: number,
  sceneFrame: number
): { position: [number, number, number]; target: [number, number, number] } {
  const sway = Math.sin(sceneFrame * 0.04) * 0.25;
  switch (preset) {
    case "exterior-wide":
      return {
        position: [interpolate(sceneProgress, [0, 1], [-1.4, 1.1]), 1.75, 8.6],
        target: [0, 0.1, 0],
      };
    case "cutaway-front":
      return {
        position: [0.25 + sway * 0.6, 0.9, 6.2],
        target: [0.15, 0.0, 0],
      };
    case "closeup-detail":
      return {
        position: [interpolate(sceneProgress, [0, 1], [-0.4, 0.5]), 0.45, 4.35],
        target: [0.1, -0.1, 0],
      };
    case "side-profile":
      return {
        position: [4.6, 1.25, interpolate(sceneProgress, [0, 1], [4.8, 3.6])],
        target: [0, -0.15, 0],
      };
    case "aerial-top":
      return {
        position: [sway * 1.2, 5.4, 3.8],
        target: [0, -0.2, 0],
      };
    case "low-dramatic":
      return {
        position: [-1.4 + sway, -0.65, 5.5],
        target: [0, 0.75, 0],
      };
    case "orbit-sweep":
    default: {
      const ang = interpolate(sceneProgress, [0, 1], [-0.65, 0.65]);
      return {
        position: [Math.sin(ang) * 6.4, 1.45, Math.cos(ang) * 6.4],
        target: [0, 0.05, 0],
      };
    }
  }
}

const CutawayModel: React.FC<{
  modelType: EducationalModelType;
  cutawayAmount: number;
  stage: EducationalVisualStage;
  sceneFrame: number;
  sceneProgress: number;
  gradientMap: THREE.DataTexture;
}> = ({ modelType, cutawayAmount, stage, sceneFrame, sceneProgress, gradientMap }) => {
  const effectiveDir = stage === "rewind-fix" ? -1 : 1;
  const t = sceneFrame * 0.1 * effectiveDir;
  const thetaLen =
    cutawayAmount <= 0.05
      ? Math.PI * 2
      : Math.PI * (2 - Math.min(1.08, Math.max(0.2, cutawayAmount * 0.92)));

  const shake =
    stage === "pressure-cracks" || stage === "failure-alert"
      ? Math.sin(sceneFrame * 0.9) * 0.045
      : 0;

  if (modelType === "submarine") {
    const propRot = sceneFrame * 0.42 * effectiveDir;
    const isDamaged = stage === "failure-alert";
    const isReinforced = stage === "rewind-fix" || stage === "success-result";
    const ballastWaterH =
      stage === "cutaway-rise"
        ? interpolate(sceneProgress, [0, 1], [0.15, 0.85])
        : stage === "success-result"
        ? 0.4
        : 0.7;

    return (
      <group position={[shake, Math.sin(sceneFrame * 0.06) * 0.08, 0]} rotation={[0.08, -0.35, 0]}>
        {/* Outer Cutaway Hull */}
        <ToonOutlineCylinder
          args={[1.28, 1.28, 3.9, 28, 1, false, 0.35, thetaLen]}
          color={isDamaged ? "#f97316" : "#facc15"}
          gradientMap={gradientMap}
          rotation={[0, 0, Math.PI / 2]}
        />
        {/* Nose Cone & Tail Cone */}
        <ToonOutlineSphere
          args={[1.26, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.5]}
          color="#eab308"
          gradientMap={gradientMap}
          position={[1.95, 0, 0]}
        />
        {/* Conning Tower & Periscope */}
        <ToonOutlineCylinder
          args={[0.42, 0.54, 1.05, 20]}
          color="#eab308"
          gradientMap={gradientMap}
          position={[0.1, 1.38, 0]}
        />
        <ToonOutlineCylinder
          args={[0.08, 0.08, 0.7, 12]}
          color="#94a3b8"
          gradientMap={gradientMap}
          position={[0.15, 2.05, 0]}
        />

        {/* Titanium reinforcement rings when fixed */}
        {isReinforced &&
          [-1.1, -0.35, 0.4, 1.15].map((x, idx) => (
            <mesh key={idx} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[1.22, 0.09, 12, 28]} />
              <meshToonMaterial color="#38bdf8" gradientMap={gradientMap} />
            </mesh>
          ))}

        {/* Internal Compartments visible when cutaway is open */}
        {cutawayAmount > 0.1 && (
          <>
            {/* Ballast Tank */}
            <ToonOutlineCylinder
              args={[0.58, 0.58, 1.3, 20]}
              color="#0284c7"
              gradientMap={gradientMap}
              position={[-0.95, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            />
            {/* Rising water inside ballast */}
            <ToonOutlineBox
              args={[1.1, ballastWaterH * 0.8, 0.7]}
              color="#38bdf8"
              gradientMap={gradientMap}
              position={[-0.95, -0.35 + ballastWaterH * 0.35, 0.15]}
            />
            {/* Reactor Core */}
            <ToonOutlineSphere
              args={[0.56 + Math.sin(t * 1.4) * 0.05, 20, 20]}
              color={isDamaged ? "#dc2626" : "#ef4444"}
              gradientMap={gradientMap}
              position={[0.55, 0.05, 0]}
              emissive="#ef4444"
              emissiveIntensity={0.35}
            />
            {/* Internal Cooling Pipes */}
            <ToonOutlineCylinder
              args={[0.12, 0.12, 1.9, 14]}
              color="#22c55e"
              gradientMap={gradientMap}
              position={[0.1, 0.65, 0.15]}
              rotation={[0, 0, Math.PI / 2]}
            />
          </>
        )}

        {/* Propeller */}
        <group position={[-2.2, 0, 0]} rotation={[propRot, 0, 0]}>
          <ToonOutlineBox args={[0.16, 1.5, 0.24]} color="#cbd5e1" gradientMap={gradientMap} />
          <ToonOutlineBox
            args={[0.16, 1.5, 0.24]}
            color="#cbd5e1"
            gradientMap={gradientMap}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>

        {/* Cartoon Bubbles */}
        {[0, 1, 2, 3].map((i) => {
          const bx = -2.5 - ((sceneFrame * 0.08 + i * 0.8) % 2.4);
          const by = -0.3 + i * 0.28 + Math.sin(t + i) * 0.18;
          return (
            <ToonOutlineSphere
              key={i}
              args={[0.14, 12, 12]}
              color="#bae6fd"
              gradientMap={gradientMap}
              position={[bx, by, 0.2]}
            />
          );
        })}

        {/* Ocean Floor Rocks in final stage */}
        {stage === "success-result" && (
          <group position={[0, -2.0, -0.5]}>
            <ToonOutlineBox args={[8.5, 0.45, 5.5]} color="#1e293b" gradientMap={gradientMap} />
            <ToonOutlineCone
              args={[0.7, 1.1, 8]}
              color="#334155"
              gradientMap={gradientMap}
              position={[-2.2, 0.6, -0.8]}
            />
            <ToonOutlineCone
              args={[0.55, 0.9, 8]}
              color="#475569"
              gradientMap={gradientMap}
              position={[2.4, 0.5, -0.4]}
            />
          </group>
        )}
      </group>
    );
  }

  if (modelType === "engine") {
    const speed = stage === "failure-alert" ? 0.08 : 0.28 * effectiveDir;
    const pistonY = Math.sin(sceneFrame * speed) * 0.58;
    const sparkScale = Math.max(0.08, Math.sin(sceneFrame * speed) * 0.65);

    return (
      <group position={[shake, 0, 0]} rotation={[0.12, -0.35, 0]}>
        {/* Outer Engine Cylinder Sleeve */}
        <ToonOutlineCylinder
          args={[1.4, 1.4, 3.3, 28, 1, false, 0.45, thetaLen]}
          color="#64748b"
          gradientMap={gradientMap}
        />
        {/* Top Valve Head */}
        <ToonOutlineBox
          args={[3.1, 0.42, 2.8]}
          color="#475569"
          gradientMap={gradientMap}
          position={[0, 1.82, 0]}
        />
        {/* Moving Piston */}
        <ToonOutlineCylinder
          args={[0.96, 0.96, 0.78, 24]}
          color="#38bdf8"
          gradientMap={gradientMap}
          position={[0, pistonY + 0.25, 0]}
        />
        {/* Connecting Rod */}
        <ToonOutlineBox
          args={[0.28, 1.4, 0.28]}
          color="#facc15"
          gradientMap={gradientMap}
          position={[0, pistonY - 0.65, 0]}
        />
        {/* Rotating Crankshaft */}
        <ToonOutlineCylinder
          args={[0.55, 0.55, 2.2, 18]}
          color="#94a3b8"
          gradientMap={gradientMap}
          position={[0, -1.65, 0]}
          rotation={[0, 0, Math.PI / 2]}
        />
        {/* Combustion Spark */}
        {cutawayAmount > 0.1 && (
          <ToonOutlineSphere
            args={[0.38 + sparkScale * 0.35, 16, 16]}
            color={stage === "failure-alert" ? "#dc2626" : "#f97316"}
            gradientMap={gradientMap}
            position={[0, 1.25, 0]}
            emissive="#ef4444"
            emissiveIntensity={0.45}
          />
        )}
      </group>
    );
  }

  if (modelType === "cell") {
    return (
      <group position={[shake, 0, 0]} rotation={[0.15, sceneFrame * 0.018 * effectiveDir, 0]}>
        <ToonOutlineSphere
          args={[1.85, 28, 28, 0.3, thetaLen]}
          color={stage === "failure-alert" ? "#65a30d" : "#22c55e"}
          gradientMap={gradientMap}
        />
        {cutawayAmount > 0.1 && (
          <>
            {/* Inner Cytoplasm Cushion */}
            <ToonOutlineSphere
              args={[1.65, 24, 24, 0.35, thetaLen * 0.96]}
              color="#86efac"
              gradientMap={gradientMap}
            />
            {/* Nucleus */}
            <ToonOutlineSphere
              args={[0.66, 24, 24]}
              color="#a855f7"
              gradientMap={gradientMap}
              position={[0, 0.1, 0]}
              emissive="#9333ea"
              emissiveIntensity={0.25}
            />
            {/* Mitochondria */}
            <ToonOutlineCylinder
              args={[0.26, 0.26, 0.78, 16]}
              color="#f97316"
              gradientMap={gradientMap}
              position={[0.88, -0.45 + Math.sin(t) * 0.12, 0.42]}
              rotation={[0.4, 0.2, 0.8]}
            />
            <ToonOutlineCylinder
              args={[0.24, 0.24, 0.7, 16]}
              color="#f97316"
              gradientMap={gradientMap}
              position={[-0.85, 0.55 + Math.cos(t) * 0.12, 0.35]}
              rotation={[-0.4, 0.3, 0.4]}
            />
            {/* Floating ATP Energy Orbs */}
            {[0, 1, 2].map((i) => (
              <ToonOutlineSphere
                key={i}
                args={[0.16, 12, 12]}
                color="#facc15"
                gradientMap={gradientMap}
                position={[
                  Math.cos(t + i * 2) * 1.1,
                  Math.sin(t * 1.2 + i) * 0.8,
                  0.65,
                ]}
              />
            ))}
          </>
        )}
      </group>
    );
  }

  if (modelType === "earth-core") {
    return (
      <group position={[shake, 0, 0]} rotation={[0.2, -0.45 + sceneFrame * 0.015 * effectiveDir, 0]}>
        {/* Outer Blue Ocean & Green Land Crust */}
        <ToonOutlineSphere
          args={[1.92, 28, 28, 0.35, thetaLen]}
          color="#2563eb"
          gradientMap={gradientMap}
        />
        {cutawayAmount > 0.1 && (
          <>
            {/* Mantle */}
            <ToonOutlineSphere
              args={[1.5, 24, 24, 0.45, thetaLen * 0.92]}
              color="#ea580c"
              gradientMap={gradientMap}
            />
            {/* Outer Liquid Core */}
            <ToonOutlineSphere
              args={[0.98, 24, 24, 0.5, thetaLen * 0.88]}
              color="#facc15"
              gradientMap={gradientMap}
            />
            {/* Solid Glowing Inner Core */}
            <ToonOutlineSphere
              args={[0.52 + Math.sin(t) * 0.04, 20, 20]}
              color="#fef08a"
              gradientMap={gradientMap}
              emissive="#facc15"
              emissiveIntensity={0.5}
            />
          </>
        )}
        {/* Magnetic Field Shield Rings */}
        {(stage === "rewind-fix" || stage === "success-result") && (
          <>
            <mesh rotation={[Math.PI / 3, 0, 0]}>
              <torusGeometry args={[2.45, 0.05, 12, 48]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
            <mesh rotation={[-Math.PI / 3, 0.4, 0]}>
              <torusGeometry args={[2.55, 0.05, 12, 48]} />
              <meshBasicMaterial color="#60a5fa" />
            </mesh>
          </>
        )}
      </group>
    );
  }

  // VOLCANO MULTI-STAGE MODEL (Default)
  const magmaRise =
    stage === "cutaway-rise"
      ? interpolate(sceneProgress, [0, 1], [-0.9, 1.35])
      : stage === "exterior"
      ? -1.2
      : 1.35;

  const isErupting = stage === "eruption-action" || stage === "flow-advance";
  const isCooled = stage === "success-result";

  return (
    <group position={[shake, 0, 0]} rotation={[0.08, -0.3 + Math.sin(sceneFrame * 0.02) * 0.08, 0]}>
      {/* Valley Base & Surrounding Green Terrain */}
      <ToonOutlineBox
        args={[7.5, 0.55, 6.0]}
        color={isCooled ? "#334155" : "#15803d"}
        gradientMap={gradientMap}
        position={[0, -1.75, 0]}
      />
      {/* Valley Hills / Trees in Scene 1 Exterior */}
      {stage === "exterior" && (
        <>
          <ToonOutlineCone
            args={[0.45, 1.1, 10]}
            color="#166534"
            gradientMap={gradientMap}
            position={[-2.4, -0.95, 1.1]}
          />
          <ToonOutlineCone
            args={[0.4, 0.95, 10]}
            color="#166534"
            gradientMap={gradientMap}
            position={[2.3, -1.0, 1.3]}
          />
        </>
      )}

      {/* Underground Rock Strata visible in cutaway */}
      {cutawayAmount > 0.1 && (
        <ToonOutlineBox
          args={[5.2, 1.1, 2.6]}
          color="#451a03"
          gradientMap={gradientMap}
          position={[0, -1.15, -0.25]}
        />
      )}

      {/* Cutaway Volcano Cone */}
      <ToonOutlineCone
        args={[2.2, 3.3, 28, 1, false, 0.45, thetaLen]}
        color={isCooled ? "#475569" : "#78350f"}
        gradientMap={gradientMap}
        position={[0, 0.15, 0]}
      />

      {/* Magma Chamber & Conduit inside Cutaway */}
      {cutawayAmount > 0.1 && (
        <>
          <ToonOutlineSphere
            args={[0.92 + Math.sin(t) * 0.08, 22, 22]}
            color="#ef4444"
            gradientMap={gradientMap}
            position={[0, -1.15, 0]}
            emissive="#dc2626"
            emissiveIntensity={0.45}
          />
          <ToonOutlineCylinder
            args={[0.28, 0.44, Math.max(0.4, 1.6 + magmaRise), 18]}
            color="#f97316"
            gradientMap={gradientMap}
            position={[0, -0.9 + (1.6 + magmaRise) * 0.5, 0]}
            emissive="#ea580c"
            emissiveIntensity={0.35}
          />
        </>
      )}

      {/* Glowing Pressure Cracks in Scene 3 */}
      {(stage === "pressure-cracks" || stage === "rewind-fix") && (
        <>
          <ToonOutlineBox
            args={[0.95, 0.12, 0.18]}
            color="#facc15"
            gradientMap={gradientMap}
            position={[-0.75, 0.15, 0.85]}
            rotation={[0, 0, 0.55]}
          />
          <ToonOutlineBox
            args={[0.85, 0.12, 0.18]}
            color="#ef4444"
            gradientMap={gradientMap}
            position={[0.72, -0.25, 0.85]}
            rotation={[0, 0, -0.45]}
          />
        </>
      )}

      {/* Erupting Rocks & Smoke Plumes */}
      {isErupting && (
        <>
          {[0, 1, 2, 3, 4].map((i) => {
            const phase = ((sceneFrame * 0.045 + i * 0.22) % 1);
            const rx = (i - 2) * 0.65 * phase;
            const ry = 1.7 + Math.sin(phase * Math.PI) * 1.9;
            const rz = ((i % 2 === 0 ? 1 : -1) * 0.35) * phase;
            return (
              <ToonOutlineSphere
                key={i}
                args={[0.26 - phase * 0.1, 14, 14]}
                color={i % 2 === 0 ? "#facc15" : "#ef4444"}
                gradientMap={gradientMap}
                position={[rx, ry, rz]}
                emissive="#f97316"
                emissiveIntensity={0.4}
              />
            );
          })}
          {/* Cartoon Smoke Puffs */}
          <ToonOutlineSphere
            args={[0.68, 16, 16]}
            color="#94a3b8"
            gradientMap={gradientMap}
            position={[-0.35, 2.75 + Math.sin(t) * 0.18, -0.2]}
          />
          <ToonOutlineSphere
            args={[0.56, 16, 16]}
            color="#cbd5e1"
            gradientMap={gradientMap}
            position={[0.42, 3.05 + Math.cos(t) * 0.18, 0.1]}
          />
        </>
      )}

      {/* Advancing Lava River down the slope */}
      {stage === "flow-advance" && (
        <group>
          <ToonOutlineBox
            args={[0.42, 0.16, 2.5 * Math.max(0.2, sceneProgress)]}
            color="#f97316"
            gradientMap={gradientMap}
            position={[0.65, -0.55, 0.95]}
            rotation={[0.68, 0.32, 0]}
          />
          <ToonOutlineSphere
            args={[0.38, 16, 16]}
            color="#facc15"
            gradientMap={gradientMap}
            position={[0.9, -1.35, 1.75]}
            emissive="#f97316"
            emissiveIntensity={0.4}
          />
        </group>
      )}
    </group>
  );
};

const InfographicArrowOverlay: React.FC<{
  arrow: EducationalArrow;
  sceneFrame: number;
  fps: number;
}> = ({ arrow, sceneFrame, fps }) => {
  const pulse = spring({
    frame: Math.max(0, sceneFrame - 6),
    fps,
    config: { damping: 12, stiffness: 150 },
  });
  const bounce = Math.sin(sceneFrame * 0.18) * 8;
  const fill = arrow.color === "red" ? "#ef4444" : "#38bdf8";

  let rotationDeg = 0;
  if (arrow.direction === "down") rotationDeg = 180;
  else if (arrow.direction === "right") rotationDeg = 90;
  else if (arrow.direction === "left") rotationDeg = -90;
  else if (arrow.direction === "inward") rotationDeg = 135;
  else if (arrow.direction === "outward") rotationDeg = -45;

  return (
    <div
      style={{
        position: "absolute",
        left: `${arrow.xPct}%`,
        top: `${arrow.yPct}%`,
        transform: `translate(-50%, -50%) translateY(${bounce}px) scale(${pulse})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        pointerEvents: "none",
        zIndex: 28,
      }}
    >
      <svg
        width="76"
        height="76"
        viewBox="0 0 64 64"
        style={{
          transform: `rotate(${rotationDeg}deg)`,
          filter: "drop-shadow(0 6px 0 #09090b)",
        }}
      >
        <path
          d="M32 6 L56 30 L42 30 L42 58 L22 58 L22 30 L8 30 Z"
          fill={fill}
          stroke="#09090b"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </svg>
      <div
        style={{
          backgroundColor: "#09090b",
          color: "#ffffff",
          border: `3px solid ${fill}`,
          borderRadius: 10,
          padding: "4px 12px",
          fontSize: 20,
          fontWeight: 900,
          whiteSpace: "nowrap",
        }}
      >
        {arrow.label}
      </div>
    </div>
  );
};

export const Educational3DComposition: React.FC<Educational3DProps> = ({
  bannerTopRed = "DATO IMPACTANTE",
  bannerTopYellow = "ASÍ FUNCIONA POR DENTRO",
  script,
  audioFile,
  words,
  durationInSeconds,
  modelType = "volcano",
  cutawayAmount = 0.75,
  gauge = {
    label: "TEMPERATURA",
    unit: "°C",
    minValue: 200,
    maxValue: 1200,
    targetValue: 1120,
    color: "#ef4444",
  },
  callouts = [
    { label: "Salida superior", yOffset: 1.5, color: "#facc15" },
    { label: "Conducto interno", yOffset: 0.2, color: "#fb923c" },
    { label: "Cámara de energía", yOffset: -1.1, color: "#ef4444" },
  ],
  scenes,
  watermark,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const gradientMap = useMemo(() => createToonGradientMap(), []);

  const safeScenes = useMemo<EducationalScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "fallback-edu",
        durationSec: durationInSeconds || 8,
        bannerTopRed,
        bannerTopYellow,
        stepBadge: "ESCENA 1",
        cameraPreset: "cutaway-front",
        visualStage: "cutaway-rise",
        cutawayAmount,
        statusBadge: "none",
        gaugeStartValue: gauge.minValue,
        gaugeEndValue: gauge.targetValue,
        arrows: [{ direction: "up", color: "red", label: gauge.label, xPct: 50, yPct: 58 }],
        callouts,
        captionLine: script,
      },
    ];
  }, [bannerTopRed, bannerTopYellow, callouts, cutawayAmount, durationInSeconds, gauge, scenes, script]);

  const { scene, sceneFrame, sceneDurationFrames, sceneProgress, sceneIndex, totalScenes } = resolveActiveScene(
    safeScenes,
    frame,
    durationInFrames
  );

  const introSpring = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 13, stiffness: 140 },
  });

  const easedProgress = interpolate(
    sceneFrame,
    [0, Math.max(12, sceneDurationFrames * 0.88)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    }
  );

  const currentGaugeValue = Math.round(
    scene.gaugeStartValue + (scene.gaugeEndValue - scene.gaugeStartValue) * easedProgress
  );
  const gaugeRatio = Math.min(
    1,
    Math.max(
      0.06,
      (currentGaugeValue - gauge.minValue) / Math.max(1, gauge.maxValue - gauge.minValue)
    )
  );

  const cam = getCameraForEducationalPreset(scene.cameraPreset, sceneProgress, sceneFrame);
  const isRewind = scene.statusBadge === "rewind";

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isRewind ? "#13112c" : "#0a101d",
        color: "#ffffff",
        fontFamily: HF_FONT_SANS,
      }}
    >
      <VoiceoverAudio audioFile={audioFile} />
      <VipAtmosphericOverlay
        variant="dark-luxury"
        accentColor={isRewind ? "#38bdf8" : "#facc15"}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="INFOGRAFÍA 3D"
      />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: cam.position, fov: 44 }}
        shadows
      >
        <ThreeCameraRig position={cam.position} target={cam.target} />
        <ambientLight intensity={1.0} />
        <directionalLight position={[5, 9, 6]} intensity={1.4} castShadow />
        <pointLight position={[-4, 2, 4]} intensity={0.85} color="#facc15" />

        <group position={[-0.25, -0.1, 0]}>
          <CutawayModel
            modelType={modelType}
            cutawayAmount={scene.cutawayAmount}
            stage={scene.visualStage}
            sceneFrame={sceneFrame}
            sceneProgress={sceneProgress}
            gradientMap={gradientMap}
          />
        </group>
      </ThreeCanvas>

      {/* Rewind VHS Cartoon Scanline Effect */}
      {isRewind && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "repeating-linear-gradient(0deg, rgba(56,189,248,0.09) 0px, rgba(56,189,248,0.09) 4px, transparent 4px, transparent 10px)",
            pointerEvents: "none",
            zIndex: 15,
          }}
        />
      )}

      {/* Top Bold Red & Yellow Infographic Banners */}
      <div
        style={{
          position: "absolute",
          top: 84,
          left: 52,
          right: 52,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          pointerEvents: "none",
          zIndex: 20,
        }}
      >
        <HyperFramesSceneMotion
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          sceneIndex={sceneIndex}
          totalScenes={totalScenes}
          style={{ alignItems: "center", gap: 12 }}
        >
        <div
          style={{
            backgroundColor: "#dc2626",
            border: "3px solid #09090b",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45), 0 5px 0 #09090b",
            padding: "8px 24px",
            borderRadius: 14,
            fontFamily: HF_FONT_MONO,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "#ffffff",
            transform: "rotate(-1.2deg)",
          }}
        >
          {scene.bannerTopRed}
        </div>
        <div
          style={{
            backgroundColor: "#facc15",
            border: "4px solid #09090b",
            boxShadow: "0 14px 32px rgba(0,0,0,0.45), 0 7px 0 #09090b",
            padding: "14px 28px",
            borderRadius: 18,
            fontSize: 42,
            fontWeight: 950,
            lineHeight: 1.06,
            letterSpacing: "-0.02em",
            textAlign: "center",
            textTransform: "uppercase",
            color: "#09090b",
          }}
        >
          {scene.bannerTopYellow}
        </div>
        <div
          style={{
            backgroundColor: "rgba(9, 11, 18, 0.85)",
            backdropFilter: "blur(12px)",
            border: "1.5px solid rgba(255,255,255,0.28)",
            borderRadius: 999,
            padding: "5px 18px",
            fontFamily: HF_FONT_MONO,
            fontSize: 17,
            fontWeight: 700,
            color: "#38bdf8",
            letterSpacing: "0.14em",
          }}
        >
          {scene.stepBadge}
        </div>
        </HyperFramesSceneMotion>
      </div>

      {/* Fail (✗) / Success (✓) / Rewind (⏪) Cartoon Stamp */}
      {scene.statusBadge !== "none" && (
        <div
          style={{
            position: "absolute",
            top: 345,
            left: "50%",
            transform: `translateX(-50%) scale(${introSpring})`,
            zIndex: 32,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor:
                scene.statusBadge === "fail"
                  ? "#dc2626"
                  : scene.statusBadge === "success"
                  ? "#16a34a"
                  : "#0284c7",
              border: "5px solid #09090b",
              boxShadow: "0 8px 0 #09090b",
              borderRadius: 22,
              padding: "12px 30px",
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 42,
              fontWeight: 950,
              color: "#ffffff",
            }}
          >
            <span>
              {scene.statusBadge === "fail"
                ? "✗"
                : scene.statusBadge === "success"
                ? "✓"
                : "⏪"}
            </span>
            <span style={{ fontSize: 28, letterSpacing: "0.06em" }}>
              {scene.statusBadge === "fail"
                ? "FALLO CRÍTICO"
                : scene.statusBadge === "success"
                ? "PROBLEMA RESUELTO"
                : "REBOBINANDO"}
            </span>
          </div>
        </div>
      )}

      {/* Animated Red / Blue Force & Flow Arrows */}
      {scene.arrows.map((arrow, idx) => (
        <InfographicArrowOverlay
          key={`${scene.id}-arrow-${idx}`}
          arrow={arrow}
          sceneFrame={sceneFrame}
          fps={fps}
        />
      ))}

      {/* Animated Side Gauge Meter */}
      <div
        style={{
          position: "absolute",
          right: 42,
          top: 470,
          width: 148,
          backgroundColor: "rgba(10, 14, 22, 0.82)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          border: "1.5px solid rgba(255,255,255,0.22)",
          borderRadius: 24,
          padding: "18px 14px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          boxShadow: "0 18px 42px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.14)",
          zIndex: 25,
        }}
      >
        <div
          style={{
            fontFamily: HF_FONT_MONO,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: "0.1em",
            color: "#facc15",
            textAlign: "center",
          }}
        >
          {gauge.label}
        </div>
        <div
          style={{
            width: 46,
            height: 440,
            backgroundColor: "#1e293b",
            borderRadius: 999,
            border: "3px solid #64748b",
            padding: 4,
            display: "flex",
            alignItems: "flex-end",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              width: "100%",
              height: `${gaugeRatio * 100}%`,
              borderRadius: 999,
              background:
                gaugeRatio > 0.8
                  ? "linear-gradient(180deg, #facc15 0%, #ef4444 100%)"
                  : `linear-gradient(180deg, #38bdf8 0%, ${gauge.color} 100%)`,
            }}
          />
        </div>
        <div
          style={{
            fontSize: 30,
            fontWeight: 900,
            fontVariantNumeric: "tabular-nums",
            color: "#ffffff",
          }}
        >
          {currentGaugeValue}
          <span style={{ fontSize: 20, color: gauge.color }}>{gauge.unit}</span>
        </div>
      </div>

      {/* Left Callout Labels */}
      <div
        style={{
          position: "absolute",
          left: 36,
          top: 520,
          display: "flex",
          flexDirection: "column",
          gap: 120,
          pointerEvents: "none",
          zIndex: 25,
        }}
      >
        {scene.callouts.slice(0, 3).map((c, idx) => {
          const pop = spring({
            frame: Math.max(0, sceneFrame - (8 + idx * 8)),
            fps,
            config: { damping: 14, stiffness: 130 },
          });
          return (
            <div
              key={`${scene.id}-callout-${idx}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                opacity: pop,
                transform: `translateX(${interpolate(pop, [0, 1], [-28, 0])}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: c.color,
                  color: "#09090b",
                  border: "3px solid #09090b",
                  boxShadow: "0 5px 0 #09090b",
                  borderRadius: 12,
                  padding: "9px 16px",
                  fontSize: 22,
                  fontWeight: 900,
                }}
              >
                {c.label}
              </div>
              <div style={{ width: 52, height: 4, backgroundColor: c.color, border: "1px solid #09090b" }} />
            </div>
          );
        })}
      </div>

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
