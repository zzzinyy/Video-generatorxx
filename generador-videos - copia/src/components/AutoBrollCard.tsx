import React, { useEffect, useState } from "react";
import { Img, interpolate, staticFile, useRemotionEnvironment } from "remotion";
import { HF_FONT_MONO } from "./HyperFramesPolish";

interface AutoBrollCardProps {
  src: string;
  label?: string;
  sceneFrame: number;
  sceneDurationFrames: number;
  variant?: "dark" | "sticker";
}

/**
 * Displays a real-world documentary B-Roll photo inside a floating rounded editorial frame
 * with smooth Ken Burns zoom/pan motion and automatic missing-file safety.
 */
export const AutoBrollCard: React.FC<AutoBrollCardProps> = ({
  src,
  label,
  sceneFrame,
  sceneDurationFrames,
  variant = "sticker",
}) => {
  const { isRendering } = useRemotionEnvironment();
  const resolved =
    src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")
      ? src
      : staticFile(src.replace(/^\/+/, ""));
  const [ready, setReady] = useState<boolean>(isRendering);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setFailed(false);
    if (isRendering || resolved.startsWith("data:")) {
      setReady(true);
      return;
    }
    let cancelled = false;
    fetch(resolved, { method: "HEAD" })
      .then((res) => {
        if (!cancelled) {
          if (res.ok) setReady(true);
          else setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [resolved, isRendering]);

  if (!src || failed || !ready) return null;

  const progress = Math.min(1, sceneFrame / Math.max(1, sceneDurationFrames - 1));
  const kbScale = interpolate(progress, [0, 1], [1.03, 1.16]);
  const kbX = interpolate(progress, [0, 1], [-12, 12]);
  const isSticker = variant === "sticker";

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 780,
        height: 360,
        borderRadius: 26,
        overflow: "hidden",
        position: "relative",
        border: isSticker ? "5px solid #111111" : "1.5px solid rgba(255,255,255,0.24)",
        boxShadow: isSticker
          ? "8px 10px 0 #111111, 0 22px 45px rgba(0,0,0,0.22)"
          : "0 24px 60px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.2)",
        backgroundColor: "#0f172a",
      }}
    >
      <Img
        src={resolved}
        onError={() => setFailed(true)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${kbScale.toFixed(3)}) translateX(${kbX.toFixed(1)}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, transparent 52%, rgba(0,0,0,0.72) 100%)",
          pointerEvents: "none",
        }}
      />
      {label && (
        <div
          style={{
            position: "absolute",
            left: 18,
            bottom: 16,
            padding: "6px 14px",
            borderRadius: 10,
            backgroundColor: isSticker ? "#E63926" : "rgba(15,23,42,0.85)",
            border: isSticker ? "3px solid #111111" : "1px solid rgba(255,255,255,0.25)",
            color: "#FFFFFF",
            fontFamily: HF_FONT_MONO,
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
