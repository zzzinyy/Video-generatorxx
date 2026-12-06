import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { WatermarkConfig, WatermarkPosition } from "../types/video";

interface WatermarkOverlayProps {
  watermark?: WatermarkConfig;
}

function getBasePositionStyle(position: WatermarkPosition): {
  style: React.CSSProperties;
  baseTransform: string;
} {
  switch (position) {
    case "center":
      return {
        style: { top: "50%", left: "50%" },
        baseTransform: "translate(-50%, -50%)",
      };
    case "top-center":
      return {
        style: { top: 44, left: "50%" },
        baseTransform: "translateX(-50%)",
      };
    case "bottom-center":
      return {
        style: { bottom: 44, left: "50%" },
        baseTransform: "translateX(-50%)",
      };
    case "top-left":
      return {
        style: { top: 48, left: 48 },
        baseTransform: "",
      };
    case "top-right":
      return {
        style: { top: 48, right: 48 },
        baseTransform: "",
      };
    case "bottom-left":
      return {
        style: { bottom: 48, left: 48 },
        baseTransform: "",
      };
    case "bottom-right":
    default:
      return {
        style: { bottom: 48, right: 48 },
        baseTransform: "",
      };
  }
}

export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({ watermark }) => {
  const frame = useCurrentFrame();

  if (!watermark || !watermark.enabled) return null;

  const isImage = watermark.type === "image";
  if (isImage && !watermark.imageSrc) return null;
  if (!isImage && !watermark.text?.trim()) return null;

  const opacity = Math.min(1, Math.max(0.05, (watermark.opacity ?? 60) / 100));
  const scale = Math.min(2.5, Math.max(0.4, watermark.scale ?? 1));

  // Gentle deterministic anti-theft drift so cropping is harder without distracting
  const driftX = watermark.antiTheftMotion ? Math.sin(frame * 0.022) * 26 : 0;
  const driftY = watermark.antiTheftMotion ? Math.cos(frame * 0.017) * 18 : 0;

  const { style, baseTransform } = getBasePositionStyle(watermark.position);
  const fullTransform = `${baseTransform} translate(${driftX.toFixed(1)}px, ${driftY.toFixed(
    1
  )}px) scale(${scale})`.trim();

  const resolvedImgSrc =
    watermark.imageSrc &&
    (watermark.imageSrc.startsWith("data:") ||
      watermark.imageSrc.startsWith("http://") ||
      watermark.imageSrc.startsWith("https://"))
      ? watermark.imageSrc
      : watermark.imageSrc
      ? staticFile(watermark.imageSrc.replace(/^\/+/, ""))
      : "";

  return (
    <div
      style={{
        position: "absolute",
        ...style,
        transform: fullTransform,
        transformOrigin:
          watermark.position === "center"
            ? "center center"
            : watermark.position.includes("right")
            ? "right center"
            : watermark.position.includes("left")
            ? "left center"
            : "center center",
        opacity,
        pointerEvents: "none",
        zIndex: 95,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {isImage ? (
        <Img
          src={resolvedImgSrc}
          style={{
            maxWidth: 260,
            maxHeight: 160,
            objectFit: "contain",
            filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.45))",
          }}
        />
      ) : (
        <div
          style={{
            fontSize: watermark.position === "center" ? 56 : 38,
            fontWeight: 900,
            letterSpacing: "0.04em",
            color: "#ffffff",
            WebkitTextStroke: "2px rgba(0,0,0,0.65)",
            paintOrder: "stroke fill",
            textShadow: "0 4px 14px rgba(0,0,0,0.65)",
            whiteSpace: "nowrap",
            userSelect: "none",
          }}
        >
          {watermark.text}
        </div>
      )}
    </div>
  );
};
