import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ChatMessage, ChatStoryProps } from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { HF_FONT_MONO, HF_FONT_SANS, HyperFramesFonts } from "../components/HyperFramesPolish";
import { stripMarkdown } from "../utils/semanticIcons";

const DefaultAvatarIllustration: React.FC = () => (
  <svg width="84" height="84" viewBox="0 0 84 84">
    <defs>
      <linearGradient id="avatarGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#6366F1" />
      </linearGradient>
    </defs>
    <circle cx="42" cy="42" r="42" fill="url(#avatarGrad)" />
    <circle cx="42" cy="34" r="15" fill="#FDE68A" stroke="#111111" strokeWidth="3" />
    <path d="M27 32 C29 18 55 18 57 32 C50 25 34 25 27 32 Z" fill="#1E293B" />
    <path d="M18 74 C20 54 64 54 66 74" fill="#1E293B" stroke="#111111" strokeWidth="3" />
    <circle cx="37" cy="34" r="2.2" fill="#111111" />
    <circle cx="47" cy="34" r="2.2" fill="#111111" />
    <path d="M37 40 Q42 44 47 40" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const DoubleCheckIcon: React.FC<{ color?: string }> = ({ color = "#38BDF8" }) => (
  <svg width="26" height="16" viewBox="0 0 26 16" style={{ flexShrink: 0 }}>
    <path
      d="M2 8.5 L6.2 12.5 L14.5 3.5"
      fill="none"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9 8.5 L13.2 12.5 L22.5 3.5"
      fill="none"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ChatStoryComposition: React.FC<ChatStoryProps> = ({
  title = "Chat Viral",
  script = "",
  audioFile,
  durationInSeconds = 18,
  contactName = "Álex (Trabajo)",
  contactStatus,
  avatarImage,
  themeMode = "dark",
  highContrast = false,
  messages,
  watermark,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const isDark = themeMode === "dark" || highContrast;

  const safeMessages = useMemo<ChatMessage[]>(() => {
    if (messages && messages.length > 0) return messages;
    const rawLines = stripMarkdown(script || "")
      .split(/\n+|(?<=[.!?])\s+/)
      .filter(Boolean);
    const lines = rawLines.length >= 2 ? rawLines.slice(0, 8) : [
      "Oye, ¿has visto lo que acaban de aprobar hoy?",
      "¿En serio? Cuéntamelo rápido que estoy saliendo.",
      "Suben los controles y cambian las condiciones desde este mes.",
      "Menos mal que me avisas, ¿tú qué vas a hacer?",
    ];
    const step = Math.max(2.2, (durationInSeconds - 1) / lines.length);
    return lines.map((txt, idx) => ({
      id: `msg-fallback-${idx}`,
      sender: idx % 2 === 0 ? "other" : "me",
      text: txt.replace(/^(t[uú]|yo|contacto)\s*:\s*/i, ""),
      timeLabel: `20:${String(12 + idx).padStart(2, "0")}`,
      startSec: Number((0.4 + idx * step).toFixed(2)),
      endSec: Number((0.4 + (idx + 1) * step).toFixed(2)),
      showTypingBefore: idx % 2 === 0 && idx > 0,
      readReceipt: true,
    }));
  }, [durationInSeconds, messages, script]);

  // Typing window is 0.6s right before an incoming "other" message starts
  const typingBeforeMsg = safeMessages.find(
    (m) =>
      m.sender === "other" &&
      (m.showTypingBefore ?? true) &&
      currentSec >= Math.max(0.05, m.startSec - 0.6) &&
      currentSec < m.startSec
  );

  const visibleMessages = safeMessages.filter((m) => currentSec >= m.startSec);

  // Estimate height of rendered bubbles to smoothly scroll upward once stack fills screen
  const estimatedStackHeight =
    visibleMessages.reduce((acc, m) => {
      const lines = Math.max(1, Math.ceil(m.text.length / 28));
      return acc + 72 + lines * 40 + 26;
    }, 0) + (typingBeforeMsg ? 96 : 0);

  const viewportHeight = 1320;
  const targetScrollY = Math.max(0, estimatedStackHeight - viewportHeight);
  const scrollSpring = spring({
    frame: Math.max(0, frame - Math.round((visibleMessages[visibleMessages.length - 1]?.startSec || 0) * fps)),
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  const scrollY = targetScrollY * (0.78 + 0.22 * scrollSpring);

  const resolvedAvatar =
    avatarImage &&
    (avatarImage.startsWith("data:") ||
      avatarImage.startsWith("http://") ||
      avatarImage.startsWith("https://"))
      ? avatarImage
      : avatarImage
      ? staticFile(avatarImage.replace(/^\/+/, ""))
      : null;

  const bgColor = isDark ? "#0B141A" : "#EFEAE2";
  const headerBg = isDark ? "#202C33" : "#075E54";
  const sentBg = isDark ? "#005C4B" : "#D9FDD3";
  const receivedBg = isDark ? "#202C33" : "#FFFFFF";
  const textPrimary = isDark ? "#E9EDEF" : "#111B21";
  const timeColor = isDark ? "rgba(233,237,239,0.68)" : "rgba(17,27,33,0.55)";

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        backgroundImage: isDark
          ? "radial-gradient(rgba(255,255,255,0.035) 1.5px, transparent 1.5px)"
          : "radial-gradient(rgba(17,27,33,0.06) 1.5px, transparent 1.5px)",
        backgroundSize: "28px 28px",
        fontFamily: HF_FONT_SANS,
        color: textPrimary,
        overflow: "hidden",
      }}
    >
      <HyperFramesFonts />
      <VoiceoverAudio audioFile={audioFile} />

      {/* Pop notification sound on each message arrival */}
      {safeMessages.map((msg) => {
        const startFrame = Math.max(0, Math.round(msg.startSec * fps));
        if (frame < startFrame || frame >= startFrame + 8) return null;
        return (
          <Sequence key={`pop-${msg.id}`} from={startFrame} durationInFrames={8} layout="none">
            <Audio src={staticFile("sfx/pop.wav")} volume={0.22} />
          </Sequence>
        );
      })}

      {/* Fixed WhatsApp / iMessage Style Header */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 210,
          padding: "56px 38px 24px",
          backgroundColor: headerBg,
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.28)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 40,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* Back Arrow */}
          <svg width="36" height="36" viewBox="0 0 36 36">
            <path
              d="M22 7 L11 18 L22 29"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Circular Avatar */}
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: "50%",
              overflow: "hidden",
              border: "3px solid rgba(255,255,255,0.3)",
              backgroundColor: "#1E293B",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {resolvedAvatar ? (
              <Img src={resolvedAvatar} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <DefaultAvatarIllustration />
            )}
          </div>

          {/* Contact Name & Dynamic Status */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 36, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.08 }}>
              {stripMarkdown(contactName)}
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 600,
                color: typingBeforeMsg ? "#4ADE80" : "rgba(255,255,255,0.82)",
              }}
            >
              {typingBeforeMsg ? "escribiendo..." : contactStatus || "en línea"}
            </div>
          </div>
        </div>

        {/* Call / Video Icons Chrome */}
        <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: 0.85 }}>
          <svg width="38" height="38" viewBox="0 0 38 38">
            <rect x="4" y="10" width="20" height="18" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="3.2" />
            <polygon points="24,15 34,10 34,28 24,23" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" />
          </svg>
          <svg width="32" height="32" viewBox="0 0 32 32">
            <circle cx="16" cy="7" r="3" fill="#FFFFFF" />
            <circle cx="16" cy="16" r="3" fill="#FFFFFF" />
            <circle cx="16" cy="25" r="3" fill="#FFFFFF" />
          </svg>
        </div>
      </div>

      {/* Optional Cover Title Banner for A/B Cover Rendering */}
      {coverHeadlineOverride && (
        <div
          style={{
            position: "absolute",
            top: 230,
            left: 56,
            right: 56,
            padding: "18px 26px",
            borderRadius: 20,
            backgroundColor: "#E63926",
            border: "4px solid #111111",
            boxShadow: "0 8px 0 #111111",
            color: "#FFFFFF",
            fontSize: 38,
            fontWeight: 950,
            textAlign: "center",
            zIndex: 55,
          }}
        >
          {coverHeadlineOverride}
        </div>
      )}

      {/* Scrolling Chat Thread Area */}
      <div
        style={{
          position: "absolute",
          top: 235,
          left: 0,
          right: 0,
          bottom: 240,
          padding: "20px 44px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            transform: `translateY(${-scrollY.toFixed(1)}px)`,
          }}
        >
          {/* Today Pill */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}>
            <span
              style={{
                padding: "8px 22px",
                borderRadius: 12,
                backgroundColor: isDark ? "rgba(32, 44, 51, 0.9)" : "rgba(255,255,255,0.86)",
                fontFamily: HF_FONT_MONO,
                fontSize: 19,
                fontWeight: 700,
                color: timeColor,
              }}
            >
              HOY · {stripMarkdown(title).slice(0, 34).toUpperCase()}
            </span>
          </div>

          {visibleMessages.map((msg) => {
            const enter = spring({
              frame: Math.max(0, frame - Math.round(msg.startSec * fps)),
              fps,
              config: { damping: 13, stiffness: 200, mass: 0.7 },
            });
            const isMe = msg.sender === "me";
            return (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  justifyContent: isMe ? "flex-end" : "flex-start",
                  opacity: enter,
                  transform: `translateY(${interpolate(enter, [0, 1], [26, 0])}px) scale(${0.92 + enter * 0.08})`,
                }}
              >
                <div
                  style={{
                    maxWidth: "82%",
                    backgroundColor: isMe ? sentBg : receivedBg,
                    color: textPrimary,
                    borderRadius: 24,
                    borderTopRightRadius: isMe ? 6 : 24,
                    borderTopLeftRadius: isMe ? 24 : 6,
                    padding: "22px 26px 16px",
                    boxShadow: "0 8px 22px rgba(0,0,0,0.18)",
                    border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      fontSize: 34,
                      fontWeight: 600,
                      lineHeight: 1.32,
                      overflowWrap: "break-word",
                      wordBreak: "normal",
                    }}
                  >
                    {stripMarkdown(msg.text)}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: 8,
                      fontFamily: HF_FONT_MONO,
                      fontSize: 19,
                      color: timeColor,
                    }}
                  >
                    <span>{msg.timeLabel}</span>
                    {isMe && <DoubleCheckIcon color={msg.readReceipt === false ? timeColor : "#38BDF8"} />}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Animated 3-dot Typing Indicator (0.6s before reply) */}
          {typingBeforeMsg && (
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <div
                style={{
                  backgroundColor: receivedBg,
                  borderRadius: 24,
                  borderTopLeftRadius: 6,
                  padding: "22px 28px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 12,
                  boxShadow: "0 8px 20px rgba(0,0,0,0.16)",
                }}
              >
                {[0, 1, 2].map((dot) => {
                  const dy = Math.sin(frame * 0.45 - dot * 1.1) * 7;
                  return (
                    <div
                      key={dot}
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: "50%",
                        backgroundColor: isDark ? "#8696A0" : "#667781",
                        transform: `translateY(${dy.toFixed(1)}px)`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Realistic Input Bar Chrome */}
      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 84,
          height: 98,
          borderRadius: 999,
          backgroundColor: isDark ? "#202C33" : "#FFFFFF",
          border: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(0,0,0,0.12)",
          boxShadow: "0 12px 32px rgba(0,0,0,0.22)",
          padding: "0 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 35,
        }}
      >
        <span style={{ fontSize: 28, color: timeColor, fontWeight: 500 }}>
          {typingBeforeMsg ? "Recibiendo mensaje..." : "Escribe un mensaje..."}
        </span>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            backgroundColor: "#00A884",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="#FFFFFF">
            <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
          </svg>
        </div>
      </div>

      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
