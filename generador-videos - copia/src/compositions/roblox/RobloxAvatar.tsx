import React, { useMemo } from "react";
import { extend } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RobloxAvatarConfig, RobloxExpression, RobloxOutfitPattern } from "../../types/video";

extend({ RoundedBoxGeometry });

declare module "@react-three/fiber" {
  interface ThreeElements {
    roundedBoxGeometry: {
      args?: [width?: number, height?: number, depth?: number, segments?: number, radius?: number];
    };
  }
}

interface RobloxAvatarProps {
  avatar: RobloxAvatarConfig;
  sceneFrame: number;
  fps: number;
}

/**
 * Classic beveled Roblox R6 cylindrical head built with LatheGeometry.
 */
function createR6HeadGeometry(): THREE.LatheGeometry {
  const r = 0.39;
  const h = 0.41;
  const b = 0.11;
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0, -h),
    new THREE.Vector2(r - b, -h),
    new THREE.Vector2(r - b * 0.3, -h + b * 0.28),
    new THREE.Vector2(r, -h + b),
    new THREE.Vector2(r, h - b),
    new THREE.Vector2(r - b * 0.3, h - b * 0.28),
    new THREE.Vector2(r - b, h),
    new THREE.Vector2(0, h),
  ];
  const geo = new THREE.LatheGeometry(points, 28);
  geo.computeVertexNormals();
  return geo;
}

function createFaceDecalTexture(expression: RobloxExpression): THREE.Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const eyeY = size * 0.41;
  const mouthY = size * 0.68;

  ctx.fillStyle = "#0f172a";
  ctx.strokeStyle = "#0f172a";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (expression === "smile" || expression === "happy") {
    // Arched cheerful Roblox eyes + sweet curved smile (Ref. 2 00:04 / 00:15)
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx - 42, eyeY + 6, 17, 1.12 * Math.PI, 1.88 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 42, eyeY + 6, 17, 1.12 * Math.PI, 1.88 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = "rgba(244, 63, 94, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx - 64, eyeY + 24, 13, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 64, eyeY + 24, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, mouthY - 8, 28, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
  } else if (expression === "worried") {
    // Worried eyes + inner raised brows + sad mouth (Ref. 2 00:17 / 00:18)
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(cx - 42, eyeY + 2, 13, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, eyeY + 2, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 45, eyeY - 4, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 39, eyeY - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 64, eyeY - 20);
    ctx.lineTo(cx - 22, eyeY - 32);
    ctx.moveTo(cx + 64, eyeY - 20);
    ctx.lineTo(cx + 22, eyeY - 32);
    ctx.stroke();

    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(cx, mouthY + 24, 24, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
  } else if (expression === "crying") {
    // Crying pinched worried brows + vivid cyan vertical tears (Ref. 2 00:22 / 01:15)
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(cx - 56, eyeY + 10, 26, 54);
    ctx.fillRect(cx + 30, eyeY + 10, 26, 54);

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 60, eyeY - 2);
    ctx.quadraticCurveTo(cx - 42, eyeY + 10, cx - 24, eyeY - 2);
    ctx.moveTo(cx + 24, eyeY - 2);
    ctx.quadraticCurveTo(cx + 42, eyeY + 10, cx + 60, eyeY - 2);
    ctx.stroke();

    // Inner raised brows
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 62, eyeY - 18);
    ctx.lineTo(cx - 22, eyeY - 34);
    ctx.moveTo(cx + 62, eyeY - 18);
    ctx.lineTo(cx + 22, eyeY - 34);
    ctx.stroke();

    // Quivering open sad mouth
    ctx.fillStyle = "#7f1d1d";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 16, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (
    expression === "terrified" ||
    expression === "scared" ||
    expression === "shocked"
  ) {
    // Wide trembling sclera circles + tiny pupils + tense brows (Ref. 2 00:39 / 00:44)
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(cx - 42, eyeY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 42, eyeY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx - 42, eyeY + 2, 7.5, 0, Math.PI * 2);
    ctx.arc(cx + 42, eyeY + 2, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 64, eyeY - 28);
    ctx.quadraticCurveTo(cx - 42, eyeY - 48, cx - 20, eyeY - 32);
    ctx.moveTo(cx + 64, eyeY - 28);
    ctx.quadraticCurveTo(cx + 42, eyeY - 48, cx + 20, eyeY - 32);
    ctx.stroke();

    if (expression === "terrified" || expression === "scared") {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(cx + 76, eyeY - 26);
      ctx.quadraticCurveTo(cx + 90, eyeY - 4, cx + 76, eyeY + 4);
      ctx.quadraticCurveTo(cx + 62, eyeY - 4, cx + 76, eyeY - 26);
      ctx.fill();
    }

    ctx.fillStyle = "#7f1d1d";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (expression === "terrified") {
      ctx.moveTo(cx - 26, mouthY + 8);
      ctx.quadraticCurveTo(cx - 12, mouthY - 8, cx, mouthY + 6);
      ctx.quadraticCurveTo(cx + 12, mouthY - 8, cx + 26, mouthY + 8);
      ctx.quadraticCurveTo(cx, mouthY + 24, cx - 26, mouthY + 8);
    } else {
      ctx.ellipse(cx, mouthY + 4, expression === "shocked" ? 18 : 24, 16, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  } else if (expression === "screaming") {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx - 44, eyeY - 4, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 44, eyeY - 4, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx - 44, eyeY - 4, 6, 0, Math.PI * 2);
    ctx.arc(cx + 44, eyeY - 4, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#7f1d1d";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 8, 34, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 26, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === "glowing_eyes") {
    // Dark eerie eye sockets (3D glowing spheres + pointLight added on mesh!)
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    ctx.ellipse(cx - 42, eyeY, 20, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, eyeY, 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 64, eyeY - 26);
    ctx.lineTo(cx - 20, eyeY - 12);
    ctx.moveTo(cx + 64, eyeY - 26);
    ctx.lineTo(cx + 20, eyeY - 12);
    ctx.stroke();

    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 24, mouthY + 6);
    ctx.quadraticCurveTo(cx, mouthY + 14, cx + 24, mouthY + 6);
    ctx.stroke();
  } else if (expression === "angry") {
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(cx - 42, eyeY + 4, 15, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, eyeY + 4, 15, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(cx - 40, eyeY + 2, 5, 0, Math.PI * 2);
    ctx.arc(cx + 44, eyeY + 2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 68, eyeY - 26);
    ctx.lineTo(cx - 18, eyeY - 8);
    ctx.moveTo(cx + 68, eyeY - 26);
    ctx.lineTo(cx + 18, eyeY - 8);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, mouthY + 24, 28, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else if (expression === "sad") {
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(cx - 42, eyeY + 4, 13, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, eyeY + 4, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.ellipse(cx - 42, eyeY + 24, 5, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, eyeY + 24, 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, mouthY + 22, 22, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(cx - 42, eyeY, 13, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, eyeY, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 46, eyeY - 6, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 38, eyeY - 6, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, mouthY - 4, 24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createShirtTexture(baseColor: string, pattern: RobloxOutfitPattern = "hoodie"): THREE.Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  if (pattern === "striped_sweater") {
    // High-contrast alternating black stripes (Ref. 2 iconic striped sweater!)
    ctx.fillStyle = "#0f172a";
    for (let y = 16; y < size; y += 42) {
      ctx.fillRect(0, y, size, 19);
    }
  } else if (pattern === "striped") {
    ctx.fillStyle = "rgba(15,23,42,0.72)";
    for (let y = 20; y < size; y += 40) {
      ctx.fillRect(0, y, size, 16);
    }
  } else if (pattern === "jacket") {
    ctx.fillStyle = "rgba(15,23,42,0.45)";
    ctx.fillRect(size / 2 - 6, 0, 12, size);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(size / 2 - 2, 16, 4, size - 32);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(28, 155, 58, 52);
    ctx.fillRect(size - 86, 155, 58, 52);
  } else if (pattern === "uniform" || pattern === "vest") {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(size * 0.28, 0);
    ctx.lineTo(size * 0.5, 48);
    ctx.lineTo(size * 0.72, 0);
    ctx.fill();
    ctx.fillStyle = pattern === "vest" ? "#0f172a" : "#ef4444";
    ctx.fillRect(size * 0.34, 0, 14, size);
    ctx.fillRect(size * 0.6, 0, 14, size);
  } else {
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.roundRect(48, 145, size - 96, 68, 16);
    ctx.fill();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(size * 0.42, 10);
    ctx.lineTo(size * 0.42, 74);
    ctx.moveTo(size * 0.58, 10);
    ctx.lineTo(size * 0.58, 74);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
  ctx.fillRect(0, size - 24, size, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSleeveTexture(baseColor: string, pattern?: RobloxOutfitPattern): THREE.Texture | null {
  if (pattern !== "striped_sweater" && pattern !== "striped") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#0f172a";
  for (let y = 10; y < size; y += 26) {
    ctx.fillRect(0, y, size, 12);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createPantsTexture(baseColor: string): THREE.Texture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fillRect(size / 2 - 2, 0, 4, size - 28);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, size - 28, size, 16);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, size - 12, size, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createTornPageTexture(): THREE.Texture {
  const w = 192;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fefce8";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 3;
  for (let y = 44; y < h - 20; y += 22) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(w - 18, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#dc2626";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("RULE #9", 24, 34);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText("NEVER LOOK", 24, 82);
  ctx.fillText("BEHIND YOU", 24, 108);
  ctx.fillText("AFTER NINE", 24, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const WhiteGloveHand: React.FC = () => (
  <group position={[0, -0.78, 0]}>
    <mesh castShadow>
      <roundedBoxGeometry args={[0.45, 0.3, 0.48, 3, 0.08]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.45} />
    </mesh>
    {/* Iconic 3 black dorsal seams from Ref. 2 white gloves */}
    {[-0.1, 0, 0.1].map((gx) => (
      <mesh key={gx} position={[gx, 0.02, 0.24]}>
        <boxGeometry args={[0.032, 0.16, 0.02]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
    ))}
  </group>
);

export const RobloxAvatar: React.FC<RobloxAvatarProps> = ({
  avatar,
  sceneFrame,
  fps,
}) => {
  const t = sceneFrame / fps;

  const headGeo = useMemo(() => createR6HeadGeometry(), []);
  const faceTexture = useMemo(() => createFaceDecalTexture(avatar.expression), [avatar.expression]);
  const shirtTexture = useMemo(
    () => createShirtTexture(avatar.shirtColor, avatar.outfitPattern ?? "hoodie"),
    [avatar.shirtColor, avatar.outfitPattern]
  );
  const sleeveTexture = useMemo(
    () => createSleeveTexture(avatar.shirtColor, avatar.outfitPattern),
    [avatar.shirtColor, avatar.outfitPattern]
  );
  const pantsTexture = useMemo(() => createPantsTexture(avatar.pantsColor), [avatar.pantsColor]);
  const tornPageTexture = useMemo(() => createTornPageTexture(), []);

  let posX = avatar.position[0];
  let posY = avatar.position[1];
  let posZ = avatar.position[2];
  const rotY = avatar.rotationY;

  let leftArmRot = 0;
  let rightArmRot = 0;
  let rightArmRoll = -0.08;
  let leftLegRot = 0;
  let rightLegRot = 0;
  let headRotY = 0;
  let headRotX = 0;
  let bodyTiltX = 0;
  let bodyTiltZ = 0;
  let headBob = 0;

  switch (avatar.action) {
    case "waving": {
      // Classic Ref. 2 high wave (arm overhead swinging left-right!)
      rightArmRot = -2.75;
      rightArmRoll = -0.25 + Math.sin(t * 8.2) * 0.36;
      leftArmRot = Math.sin(t * 2.4) * 0.08;
      headBob = Math.sin(t * 4.5) * 0.025;
      break;
    }
    case "kneeling": {
      posY -= 0.42;
      bodyTiltX = 0.22;
      leftLegRot = 1.25;
      rightLegRot = -0.85;
      leftArmRot = -0.45 + Math.sin(t * 3) * 0.08;
      rightArmRot = -0.45 - Math.sin(t * 3) * 0.08;
      headRotX = -0.24;
      break;
    }
    case "trembling":
    case "scared": {
      const tremble = Math.sin(t * 28) * 0.065;
      posX += tremble;
      bodyTiltX = -0.14;
      bodyTiltZ = Math.sin(t * 20) * 0.05;
      leftArmRot = -1.6 + Math.sin(t * 16) * 0.16;
      rightArmRot = -1.6 - Math.sin(t * 16) * 0.16;
      leftLegRot = 0.15;
      rightLegRot = -0.15;
      headRotY = Math.sin(t * 14) * 0.2;
      break;
    }
    case "floating_power": {
      // Levitates with elemental aura & glowing energy rings (Ref. 1!)
      posY += 0.58 + Math.sin(t * 3.6) * 0.16;
      bodyTiltX = -0.1;
      leftArmRot = -0.75 + Math.sin(t * 4) * 0.12;
      rightArmRot = -0.75 - Math.sin(t * 4) * 0.12;
      rightArmRoll = -0.42;
      leftLegRot = 0.24;
      rightLegRot = -0.18;
      headRotX = -0.16;
      break;
    }
    case "walk": {
      const cycle = t * 6.5;
      leftLegRot = Math.sin(cycle) * 0.62;
      rightLegRot = -Math.sin(cycle) * 0.62;
      leftArmRot = -Math.sin(cycle) * 0.52;
      rightArmRot = Math.sin(cycle) * 0.52;
      posY += Math.abs(Math.sin(cycle)) * 0.08;
      posZ += Math.sin(t * 1.8) * 0.45;
      headBob = Math.sin(cycle * 2) * 0.03;
      break;
    }
    case "run":
    case "running": {
      const cycle = t * 13.5;
      leftLegRot = Math.sin(cycle) * 1.15;
      rightLegRot = -Math.sin(cycle) * 1.15;
      leftArmRot = -Math.sin(cycle) * 1.1;
      rightArmRot = Math.sin(cycle) * 1.1;
      bodyTiltX = 0.3;
      posY += Math.abs(Math.sin(cycle)) * 0.24;
      posZ += Math.sin(t * 2.8) * 0.85;
      headBob = Math.sin(cycle) * 0.06;
      break;
    }
    case "jump":
    case "cheer": {
      const jumpWave = Math.abs(Math.sin(t * 4.5));
      posY += jumpWave * 0.95;
      leftArmRot = -2.35 * jumpWave - 0.35;
      rightArmRot = -2.35 * jumpWave - 0.35;
      leftLegRot = jumpWave * 0.45;
      rightLegRot = -jumpWave * 0.35;
      headRotX = -0.12 * jumpWave;
      break;
    }
    case "surprised": {
      const recoil = Math.min(1, t * 4.2);
      posY += Math.sin(Math.min(1, t * 3.5) * Math.PI) * 0.42;
      leftArmRot = -2.1 * recoil + Math.sin(t * 10) * 0.1;
      rightArmRot = -2.1 * recoil - Math.sin(t * 10) * 0.1;
      bodyTiltX = -0.2 * recoil;
      headRotX = -0.15 * recoil;
      break;
    }
    case "turnHead": {
      headRotY = Math.sin(t * 3.2) * 0.95;
      leftArmRot = Math.sin(t * 2) * 0.16;
      rightArmRot = -Math.sin(t * 2) * 0.16;
      headBob = Math.sin(t * 2) * 0.025;
      break;
    }
    case "talk": {
      rightArmRot = -0.95 + Math.sin(t * 8.5) * 0.42;
      leftArmRot = -0.45 + Math.cos(t * 6.5) * 0.25;
      headRotX = Math.sin(t * 9) * 0.1;
      headRotY = Math.sin(t * 3.5) * 0.18;
      headBob = Math.sin(t * 4.5) * 0.03;
      break;
    }
    default: {
      leftArmRot = Math.sin(t * 2.2) * 0.09;
      rightArmRot = -Math.sin(t * 2.2) * 0.09;
      headBob = Math.sin(t * 2) * 0.02;
      break;
    }
  }

  const activeHeld =
    avatar.heldItem && avatar.heldItem !== "none"
      ? avatar.heldItem
      : avatar.heldProp || "none";

  // Present held clue forward clearly when walking/talking/idle
  if (
    activeHeld !== "none" &&
    avatar.action !== "waving" &&
    avatar.action !== "running" &&
    avatar.action !== "run"
  ) {
    rightArmRot = Math.min(rightArmRot, -0.82);
  }

  const hasWhiteGloves =
    Boolean(avatar.whiteGloves) || avatar.accessory === "white_gloves";
  const auraColor = avatar.auraColor || "#a855f7";
  const hasPowerAura =
    avatar.action === "floating_power" || avatar.expression === "glowing_eyes";

  return (
    <group position={[posX, posY, posZ]} rotation={[0, rotY, 0]}>
      {/* Elemental Rising Power Aura Rings & Particles */}
      {hasPowerAura && (
        <group>
          <pointLight position={[0, 1.8, 0.8]} intensity={3.5} color={auraColor} distance={9} />
          {[0, 1, 2].map((ringIdx) => {
            const rise = ((t * 1.6 + ringIdx * 0.33) % 1) * 2.4;
            return (
              <mesh
                key={ringIdx}
                position={[0, 0.35 + rise, 0]}
                rotation={[Math.PI / 2, 0, t * (2.5 + ringIdx)]}
              >
                <torusGeometry args={[0.85 - rise * 0.12, 0.04, 8, 28]} />
                <meshBasicMaterial color={auraColor} transparent opacity={0.85 - rise * 0.3} />
              </mesh>
            );
          })}
          {[0, 1, 2, 3, 4, 5].map((pIdx) => {
            const ang = t * 3 + pIdx * ((Math.PI * 2) / 6);
            const py = ((t * 2.1 + pIdx * 0.25) % 1) * 2.8;
            return (
              <mesh
                key={`orb-${pIdx}`}
                position={[Math.cos(ang) * 0.9, 0.2 + py, Math.sin(ang) * 0.9]}
              >
                <octahedronGeometry args={[0.1, 0]} />
                <meshBasicMaterial color={auraColor} />
              </mesh>
            );
          })}
        </group>
      )}

      <group rotation={[bodyTiltX, 0, bodyTiltZ]}>
        {/* R6 Torso */}
        <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
          <roundedBoxGeometry args={[1.0, 1.04, 0.52, 4, 0.08]} />
          <meshStandardMaterial map={shirtTexture} roughness={0.55} metalness={0.05} />
        </mesh>

        {/* Left Leg */}
        <group position={[-0.255, 0.98, 0]} rotation={[leftLegRot, 0, 0]}>
          <mesh position={[0, -0.49, 0]} castShadow receiveShadow>
            <roundedBoxGeometry args={[0.47, 0.98, 0.49, 4, 0.07]} />
            <meshStandardMaterial map={pantsTexture} roughness={0.65} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group position={[0.255, 0.98, 0]} rotation={[rightLegRot, 0, 0]}>
          <mesh position={[0, -0.49, 0]} castShadow receiveShadow>
            <roundedBoxGeometry args={[0.47, 0.98, 0.49, 4, 0.07]} />
            <meshStandardMaterial map={pantsTexture} roughness={0.65} />
          </mesh>
        </group>

        {/* Left Arm */}
        <group position={[-0.74, 1.88, 0]} rotation={[leftArmRot, 0, 0.08]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <roundedBoxGeometry args={[0.44, 0.72, 0.46, 4, 0.07]} />
            <meshStandardMaterial
              color={sleeveTexture ? "#ffffff" : avatar.shirtColor}
              map={sleeveTexture || undefined}
              roughness={0.55}
            />
          </mesh>
          {hasWhiteGloves ? (
            <WhiteGloveHand />
          ) : (
            <mesh position={[0, -0.78, 0]} castShadow>
              <roundedBoxGeometry args={[0.42, 0.24, 0.44, 4, 0.06]} />
              <meshStandardMaterial color={avatar.skinColor} roughness={0.5} />
            </mesh>
          )}
        </group>

        {/* Right Arm + Held Props */}
        <group position={[0.74, 1.88, 0]} rotation={[rightArmRot, 0, rightArmRoll]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <roundedBoxGeometry args={[0.44, 0.72, 0.46, 4, 0.07]} />
            <meshStandardMaterial
              color={sleeveTexture ? "#ffffff" : avatar.shirtColor}
              map={sleeveTexture || undefined}
              roughness={0.55}
            />
          </mesh>
          {hasWhiteGloves ? (
            <WhiteGloveHand />
          ) : (
            <mesh position={[0, -0.78, 0]} castShadow>
              <roundedBoxGeometry args={[0.42, 0.24, 0.44, 4, 0.06]} />
              <meshStandardMaterial color={avatar.skinColor} roughness={0.5} />
            </mesh>
          )}

          {activeHeld === "flashlight" && (
            <group position={[0, -0.84, 0.34]} rotation={[Math.PI * 0.62, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.08, 0.1, 0.48, 12]} />
                <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.25, 0]}>
                <cylinderGeometry args={[0.13, 0.09, 0.09, 12]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
              {/* Volumetric cone beam + spotLight illuminating ground */}
              <mesh position={[0, 1.35, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.85, 2.2, 16, 1, true]} />
                <meshBasicMaterial color="#fef08a" transparent opacity={0.14} side={THREE.DoubleSide} />
              </mesh>
              <spotLight
                position={[0, 0.3, 0]}
                intensity={4.2}
                angle={0.6}
                penumbra={0.45}
                distance={14}
                color="#fef08a"
              />
            </group>
          )}
          {(activeHeld === "glowing_crystal" || activeHeld === "crystal") && (
            <group position={[0, -0.88, 0.3]} rotation={[t * 2.2, t * 2.8, 0]}>
              <mesh>
                <octahedronGeometry args={[0.26, 0]} />
                <meshStandardMaterial
                  color={auraColor}
                  emissive={auraColor}
                  emissiveIntensity={1.8}
                />
              </mesh>
              <pointLight intensity={2.4} color={auraColor} distance={6} />
            </group>
          )}
          {activeHeld === "torn_page" && (
            <group position={[0, -0.84, 0.34]} rotation={[-0.35, 0.15, -0.08]}>
              <mesh castShadow>
                <boxGeometry args={[0.42, 0.54, 0.03]} />
                <meshStandardMaterial map={tornPageTexture} roughness={0.85} />
              </mesh>
            </group>
          )}
          {(activeHeld === "golden_key" || activeHeld === "key") && (
            <group position={[0, -0.86, 0.32]} rotation={[0.45, 0, 0]}>
              <mesh position={[0, 0, -0.14]}>
                <torusGeometry args={[0.12, 0.032, 8, 18]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#ca8a04"
                  emissiveIntensity={0.35}
                  metalness={0.65}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.032, 0.032, 0.42, 10]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#ca8a04"
                  emissiveIntensity={0.35}
                  metalness={0.65}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0.07, 0, 0.25]}>
                <boxGeometry args={[0.11, 0.035, 0.12]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#ca8a04"
                  emissiveIntensity={0.35}
                  metalness={0.65}
                  roughness={0.22}
                />
              </mesh>
            </group>
          )}
          {activeHeld === "pickaxe" && (
            <group position={[0, -0.86, 0.3]} rotation={[0.45, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.08, 0.08, 0.86]} />
                <meshStandardMaterial color="#78350f" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0, 0.38]}>
                <boxGeometry args={[0.64, 0.11, 0.14]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.22} />
              </mesh>
            </group>
          )}
          {activeHeld === "white_glove" && (
            <group position={[0, -0.86, 0.34]} rotation={[-0.25, 0.2, 0.12]}>
              <mesh castShadow>
                <roundedBoxGeometry args={[0.38, 0.46, 0.16, 3, 0.06]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.45} />
              </mesh>
              {[-0.08, 0, 0.08].map((gx) => (
                <mesh key={gx} position={[gx, 0.02, 0.09]}>
                  <boxGeometry args={[0.026, 0.22, 0.015]} />
                  <meshBasicMaterial color="#0f172a" />
                </mesh>
              ))}
            </group>
          )}
          {activeHeld === "phone" && (
            <mesh position={[0, -0.84, 0.22]} rotation={[-0.4, 0, 0]}>
              <roundedBoxGeometry args={[0.18, 0.3, 0.04, 2, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.6} />
            </mesh>
          )}
          {activeHeld === "book" && (
            <mesh position={[0, -0.84, 0.22]}>
              <roundedBoxGeometry args={[0.28, 0.36, 0.1, 2, 0.02]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.6} />
            </mesh>
          )}
        </group>

        {/* Backpack */}
        {avatar.accessory === "backpack" && (
          <mesh position={[0, 1.52, -0.4]} castShadow>
            <roundedBoxGeometry args={[0.78, 0.84, 0.32, 4, 0.08]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.45} metalness={0.1} />
          </mesh>
        )}

        {/* Neck */}
        <mesh position={[0, 2.06, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.14, 16]} />
          <meshStandardMaterial color={avatar.skinColor} roughness={0.5} />
        </mesh>

        {/* Classic R6 Beveled Cylindrical Head + Top Stud + Curved Face Decal */}
        <group position={[0, 2.46 + headBob, 0]} rotation={[headRotX, headRotY, 0]}>
          <mesh geometry={headGeo} castShadow receiveShadow>
            <meshStandardMaterial color={avatar.skinColor} roughness={0.45} />
          </mesh>

          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.06, 16]} />
            <meshStandardMaterial color={avatar.skinColor} roughness={0.45} />
          </mesh>

          <mesh>
            <cylinderGeometry
              args={[0.398, 0.398, 0.62, 24, 1, true, -Math.PI * 0.34, Math.PI * 0.68]}
            />
            <meshStandardMaterial map={faceTexture} transparent alphaTest={0.05} />
          </mesh>

          {/* Emissive 3D Glowing Eye Orbs when glowing_eyes active */}
          {avatar.expression === "glowing_eyes" && (
            <group position={[0, 0.06, 0.38]}>
              {[-0.14, 0.14].map((ex) => (
                <mesh key={ex} position={[ex, 0, 0]}>
                  <sphereGeometry args={[0.068, 12, 12]} />
                  <meshBasicMaterial color={auraColor === "#a855f7" ? "#ffffff" : auraColor} />
                </mesh>
              ))}
              <pointLight position={[0, 0, 0.2]} intensity={1.8} color={auraColor} distance={4} />
            </group>
          )}

          {/* Volumetric 3D Hair */}
          <group>
            <mesh position={[0, 0.34, -0.02]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.18, 24]} />
              <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.08, -0.29]} castShadow>
              <roundedBoxGeometry
                args={[0.76, avatar.hairStyle === "long" || avatar.hairStyle === "bob" ? 0.86 : 0.48, 0.28, 3, 0.07]}
              />
              <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
            </mesh>
            <mesh position={[-0.36, 0.15, -0.04]} castShadow>
              <roundedBoxGeometry args={[0.14, 0.42, 0.32, 3, 0.04]} />
              <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
            </mesh>
            <mesh position={[0.36, 0.15, -0.04]} castShadow>
              <roundedBoxGeometry args={[0.14, 0.42, 0.32, 3, 0.04]} />
              <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
            </mesh>

            {(avatar.hairStyle === "spiky" || avatar.hairStyle === "messy") && (
              <>
                <mesh position={[-0.22, 0.48, 0.08]} rotation={[0.18, 0, 0.3]} castShadow>
                  <roundedBoxGeometry args={[0.22, 0.28, 0.22, 3, 0.06]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.22, 0.5, 0.04]} rotation={[-0.15, 0, -0.28]} castShadow>
                  <roundedBoxGeometry args={[0.24, 0.3, 0.24, 3, 0.06]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0, 0.54, 0.14]} rotation={[-0.22, 0, 0]} castShadow>
                  <roundedBoxGeometry args={[0.22, 0.26, 0.22, 3, 0.06]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
                {/* Front bangs tufts like Ref. 2 */}
                <mesh position={[-0.14, 0.34, 0.36]} rotation={[0.45, 0, 0.2]} castShadow>
                  <roundedBoxGeometry args={[0.14, 0.24, 0.12, 2, 0.04]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.14, 0.34, 0.36]} rotation={[0.45, 0, -0.2]} castShadow>
                  <roundedBoxGeometry args={[0.14, 0.24, 0.12, 2, 0.04]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
              </>
            )}

            {(avatar.hairStyle === "long" || avatar.hairStyle === "ponytail" || avatar.hairStyle === "bob") && (
              <>
                <mesh position={[0, -0.18, -0.34]} castShadow>
                  <roundedBoxGeometry args={[0.78, 0.85, 0.22, 3, 0.07]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[-0.36, -0.05, -0.14]} castShadow>
                  <roundedBoxGeometry args={[0.16, 0.65, 0.24, 3, 0.05]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.36, -0.05, -0.14]} castShadow>
                  <roundedBoxGeometry args={[0.16, 0.65, 0.24, 3, 0.05]} />
                  <meshStandardMaterial color={avatar.hairColor} roughness={0.68} />
                </mesh>
              </>
            )}
          </group>

          {/* Accessories */}
          {avatar.accessory === "miner_helmet" && (
            <group position={[0, 0.4, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.44, 0.47, 0.26, 20]} />
                <meshStandardMaterial color="#facc15" roughness={0.35} metalness={0.15} />
              </mesh>
              <mesh position={[0, -0.1, 0.42]}>
                <roundedBoxGeometry args={[0.72, 0.07, 0.32, 2, 0.02]} />
                <meshStandardMaterial color="#eab308" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.04, 0.46]}>
                <cylinderGeometry args={[0.11, 0.11, 0.08, 12]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
              <pointLight position={[0, 0.04, 0.6]} intensity={2.4} color="#fef08a" distance={10} />
            </group>
          )}

          {avatar.accessory === "cap" && (
            <group position={[0, 0.38, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.43, 0.43, 0.22, 24]} />
                <meshStandardMaterial color="#ef4444" roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.06, 0.42]} castShadow>
                <roundedBoxGeometry args={[0.7, 0.08, 0.36, 3, 0.03]} />
                <meshStandardMaterial color="#dc2626" roughness={0.45} />
              </mesh>
            </group>
          )}

          {avatar.accessory === "crown" && (
            <mesh position={[0, 0.52, 0]} castShadow>
              <cylinderGeometry args={[0.34, 0.28, 0.22, 8]} />
              <meshStandardMaterial color="#facc15" metalness={0.75} roughness={0.2} />
            </mesh>
          )}

          {avatar.accessory === "glasses" && (
            <group position={[0, 0.06, 0.4]}>
              <mesh position={[-0.17, 0, 0]}>
                <roundedBoxGeometry args={[0.28, 0.19, 0.06, 2, 0.02]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.15} />
              </mesh>
              <mesh position={[0.17, 0, 0]}>
                <roundedBoxGeometry args={[0.28, 0.19, 0.06, 2, 0.02]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.15} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.14, 0.05, 0.05]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>
            </group>
          )}

          {avatar.accessory === "headphones" && (
            <group>
              <mesh position={[0, 0.46, 0]}>
                <roundedBoxGeometry args={[0.88, 0.1, 0.18, 3, 0.03]} />
                <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.3} />
              </mesh>
              <mesh position={[-0.43, 0.04, 0]} castShadow>
                <roundedBoxGeometry args={[0.14, 0.34, 0.34, 3, 0.05]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.4} />
              </mesh>
              <mesh position={[0.43, 0.04, 0]} castShadow>
                <roundedBoxGeometry args={[0.14, 0.34, 0.34, 3, 0.05]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.4} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
