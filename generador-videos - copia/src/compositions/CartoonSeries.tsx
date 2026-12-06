import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CartoonCrowdShoutout,
  CartoonScene,
  CartoonSeriesProps,
  CartoonSfx,
} from "../types/video";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { GlobalVipAudio } from "../components/GlobalVipAudio";
import { buildCartoonParallaxLayers } from "../components/cartoon/CartoonStageSvg";
import { CameraRig } from "../components/cartoon/CameraRig";
import { HF_FONT_MONO, HF_FONT_SANS } from "../components/HyperFramesPolish";

const SFX_FILE_MAP: Record<Exclude<CartoonSfx, "none">, string> = {
  alarm_beep: "sfx/click.wav",
  bonk: "sfx/bass_drop.wav",
  splash_puke: "sfx/pop.wav",
  whistle: "sfx/whoosh.wav",
  lawnmower: "sfx/whoosh.wav",
  cash_register: "sfx/click.wav",
  glass_break: "sfx/bass_drop.wav",
  crowd_cheer: "sfx/pop.wav",
  level_up: "sfx/pop.wav",
};

const CartoonKaraokeSubtitles: React.FC<{
  words: CartoonSeriesProps["words"];
  fallbackLine: string;
}> = ({ words, fallbackLine }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  if (!words || words.length === 0) {
    return (
      <div
        style={{
          position: "absolute",
          left: 44,
          right: 44,
          bottom: 230,
          textAlign: "center",
          fontSize: 64,
          fontWeight: 950,
          textTransform: "uppercase",
          color: "#FFFFFF",
          WebkitTextStroke: "6px #000000",
          paintOrder: "stroke fill",
          textShadow: "0 7px 0 #000000",
          lineHeight: 1.15,
          overflowWrap: "break-word",
          zIndex: 42,
        }}
      >
        {fallbackLine}
      </div>
    );
  }

  let activeIdx = words.findIndex((w) => currentSec >= w.startSec && currentSec <= w.endSec);
  if (activeIdx === -1) {
    for (let i = words.length - 1; i >= 0; i--) {
      if (currentSec >= words[i].startSec) {
        activeIdx = i;
        break;
      }
    }
  }
  if (activeIdx === -1) activeIdx = 0;

  const chunkSize = 3;
  const groupStart = Math.floor(activeIdx / chunkSize) * chunkSize;
  const visible = words.slice(groupStart, groupStart + chunkSize);

  return (
    <div
      style={{
        position: "absolute",
        left: 40,
        right: 40,
        bottom: 230,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px 18px",
        zIndex: 42,
        pointerEvents: "none",
      }}
    >
      {visible.map((w, idx) => {
        const globalIdx = groupStart + idx;
        const isActive = globalIdx === activeIdx;
        return (
          <span
            key={`${globalIdx}-${w.word}`}
            style={{
              fontSize: isActive ? 74 : 66,
              fontWeight: 950,
              textTransform: "uppercase",
              color: isActive ? "#FACC15" : "#FFFFFF",
              WebkitTextStroke: "6px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 7px 0 #000000",
              transform: isActive ? "scale(1.09)" : "scale(1)",
              display: "inline-block",
              lineHeight: 1.08,
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

/* ============================================================================
 * REALISTIC ILLUSTRATED SMARTPHONE FRAME (NOTCH, SIDE BUTTONS, SPRING FROM BOTTOM)
 * ============================================================================ */
const RealisticPhoneFrame: React.FC<{
  slideUpY: number;
  scale: number;
  children: React.ReactNode;
}> = ({ slideUpY, scale, children }) => (
  <div
    style={{
      position: "absolute",
      top: 225,
      left: 0,
      right: 0,
      display: "flex",
      justifyContent: "center",
      zIndex: 35,
      pointerEvents: "none",
      transform: `translateY(${slideUpY}px) scale(${scale})`,
    }}
  >
    <div style={{ position: "relative", width: 730 }}>
      {/* Physical Side Buttons */}
      <div
        style={{
          position: "absolute",
          left: -10,
          top: 170,
          width: 10,
          height: 62,
          backgroundColor: "#1E293B",
          borderRadius: "6px 0 0 6px",
          border: "2.5px solid #000",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -10,
          top: 248,
          width: 10,
          height: 62,
          backgroundColor: "#1E293B",
          borderRadius: "6px 0 0 6px",
          border: "2.5px solid #000",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -10,
          top: 205,
          width: 10,
          height: 92,
          backgroundColor: "#1E293B",
          borderRadius: "0 6px 6px 0",
          border: "2.5px solid #000",
        }}
      />

      {/* Outer Phone Chassis */}
      <div
        style={{
          backgroundColor: "#0B0F19",
          border: "8px solid #111111",
          borderRadius: 48,
          padding: "16px",
          boxShadow: "0 24px 50px rgba(0,0,0,0.6), 0 12px 0 #000000",
        }}
      >
        {/* Inner Display */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 36,
            overflow: "hidden",
            border: "3px solid #1E293B",
            position: "relative",
          }}
        >
          {/* Top Notch / Dynamic Island */}
          <div
            style={{
              position: "absolute",
              top: 10,
              left: "50%",
              transform: "translateX(-50%)",
              width: 158,
              height: 30,
              backgroundColor: "#0B0F19",
              borderRadius: 999,
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              paddingRight: 14,
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#1D4ED8", opacity: 0.7 }} />
          </div>

          {children}
        </div>
      </div>
    </div>
  </div>
);

/* ============================================================================
 * ILLUSTRATED STORY OBJECTS (SMARTPHONE, PAPER W/ STAMP IMPACT, IOS PUSH)
 * ============================================================================ */
const CartoonInteractiveOverlay: React.FC<{
  prop: CartoonScene["interactiveProp"];
  crowdShoutout: CartoonCrowdShoutout;
  sceneFrame: number;
  fps: number;
}> = ({ prop, crowdShoutout, sceneFrame, fps }) => {
  if (!prop || prop.type === "none") return null;

  const pop = spring({ frame: sceneFrame, fps, config: { damping: 13, stiffness: 165 } });
  const phoneSlideY = interpolate(pop, [0, 1], [680, 0]);
  const scale = 0.76 + pop * 0.24;
  const ySlide = interpolate(pop, [0, 1], [-45, 0]);

  if (prop.type === "bank_phone") {
    const rows =
      prop.items && prop.items.length > 0
        ? prop.items
        : ["Propinas|+42,00 €", "Farmacia|-18,40 €", "Alquiler pendiente|-2.700,00 €"];
    return (
      <RealisticPhoneFrame slideUpY={phoneSlideY} scale={0.96}>
        <div
          style={{
            backgroundColor: "#1D4ED8",
            color: "#FFFFFF",
            padding: "54px 30px 20px",
            fontSize: 30,
            fontWeight: 950,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>{prop.title || "MI BANCO"}</span>
          <span>9:41</span>
        </div>
        <div style={{ padding: "24px 30px 30px", backgroundColor: "#F8FAFC" }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#64748B" }}>Saldo disponible</div>
          <div
            style={{
              fontFamily: HF_FONT_MONO,
              fontSize: 78,
              fontWeight: 950,
              color: "#DC2626",
              lineHeight: 1.08,
              marginBottom: 18,
            }}
          >
            {prop.value || "49,87 €"}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map((row, idx) => {
              const [lbl, amt] = row.includes("|") ? row.split("|") : [row, ""];
              const isPos = amt.includes("+");
              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: "#FFFFFF",
                    border: "2.5px solid #E2E8F0",
                    borderRadius: 14,
                    padding: "12px 18px",
                    fontSize: 23,
                    fontWeight: 800,
                    color: "#111111",
                    gap: 12,
                  }}
                >
                  <span style={{ overflowWrap: "break-word" }}>{lbl}</span>
                  <span
                    style={{
                      fontFamily: HF_FONT_MONO,
                      color: isPos ? "#16A34A" : "#DC2626",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {amt}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </RealisticPhoneFrame>
    );
  }

  if (prop.type === "viral_tiktok_phone") {
    const comments = prop.items || ["@pibe: menudo cono 😂", "@futbol: directo al poste"];
    return (
      <RealisticPhoneFrame slideUpY={phoneSlideY} scale={0.96}>
        <div
          style={{
            background: "linear-gradient(180deg, #0F172A 0%, #1E293B 100%)",
            padding: "56px 28px 28px",
            color: "#FFFFFF",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 28, fontWeight: 950, color: "#FACC15" }}>
              ▶ {prop.value || "6.0M visitas"}
            </span>
            <span style={{ fontSize: 24, fontWeight: 900, color: "#F43F5E" }}>
              ❤️ {prop.deltaText || "1.4M"}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {comments.slice(0, 3).map((c, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: "rgba(255,255,255,0.96)",
                  color: "#111111",
                  borderRadius: 18,
                  padding: "12px 16px",
                  fontSize: 23,
                  fontWeight: 800,
                  overflowWrap: "break-word",
                }}
              >
                💬 {c}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, fontSize: 22, fontWeight: 800, color: "#94A3B8" }}>
            {prop.title || "@dylan.rival"} · #portero #fail
          </div>
        </div>
      </RealisticPhoneFrame>
    );
  }

  if (prop.type === "official_document") {
    // Paper enters smoothly while red stamp slams from scale 2.0 -> 1.0
    const stampProgress = Math.min(1, Math.max(0, (sceneFrame - 6) / 7));
    const stampScale = interpolate(stampProgress, [0, 1], [2.1, 1.0]);
    const stampOpacity = sceneFrame < 5 ? 0 : interpolate(stampProgress, [0, 1], [0.2, 1]);

    return (
      <div
        style={{
          position: "absolute",
          top: 235,
          left: 64,
          right: 64,
          display: "flex",
          justifyContent: "center",
          zIndex: 35,
          pointerEvents: "none",
          transform: `translateY(${ySlide}px) rotate(-3deg) scale(${scale})`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 790,
            background: "linear-gradient(165deg, #FFFDF5 0%, #F7EFD8 100%)",
            border: "5.5px solid #111111",
            borderRadius: 12,
            padding: "36px 42px",
            boxShadow: "14px 18px 0 rgba(0,0,0,0.35), 0 8px 0 #111111",
            position: "relative",
          }}
        >
          {/* Folded Paper Corner */}
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 56,
              height: 56,
              background: "linear-gradient(225deg, #27272A 49%, #E5D9BA 50%)",
              borderLeft: "4px solid #111111",
              borderBottom: "4px solid #111111",
            }}
          />
          <div style={{ fontSize: 18, fontWeight: 900, color: "#64748B", letterSpacing: "0.09em" }}>
            JUZGADO DE PRIMERA INSTANCIA · REGISTRO
          </div>
          <div
            style={{
              fontSize: 50,
              fontWeight: 950,
              color: "#DC2626",
              lineHeight: 1.08,
              margin: "10px 0 16px",
              overflowWrap: "break-word",
            }}
          >
            {prop.title || "AVISO DE DESAHUCIO"}
          </div>
          {/* Subtle printed paper lines */}
          <div style={{ borderTop: "2.5px solid #CBD5E1", paddingTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#111111", overflowWrap: "break-word" }}>
              {prop.value}
            </div>
            {prop.deltaText && (
              <div style={{ fontSize: 24, fontWeight: 700, color: "#475569", overflowWrap: "break-word" }}>
                {prop.deltaText}
              </div>
            )}
            <div style={{ height: 4, width: "86%", backgroundColor: "#E2E8F0", borderRadius: 4, marginTop: 6 }} />
            <div style={{ height: 4, width: "68%", backgroundColor: "#E2E8F0", borderRadius: 4 }} />
          </div>

          {/* Slammed Red Stamp */}
          <div
            style={{
              marginTop: 22,
              display: "inline-block",
              border: "7px solid #DC2626",
              borderRadius: 14,
              padding: "8px 26px",
              fontSize: 40,
              fontWeight: 950,
              color: "#DC2626",
              opacity: stampOpacity,
              transform: `rotate(-7deg) scale(${stampScale})`,
            }}
          >
            {prop.stampText || "90 DÍAS"}
          </div>
        </div>
      </div>
    );
  }

  if (prop.type === "push_notification" || prop.type === "yesterday_poll_result") {
    return (
      <div
        style={{
          position: "absolute",
          top: 225,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "center",
          zIndex: 35,
          pointerEvents: "none",
          transform: `translateY(${ySlide}px) scale(${scale})`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 880,
            backgroundColor: "rgba(248, 250, 252, 0.94)",
            border: "4px solid rgba(17,17,17,0.85)",
            borderRadius: 34,
            padding: "18px 24px",
            boxShadow: "0 18px 34px rgba(0,0,0,0.32)",
            display: "flex",
            alignItems: "center",
            gap: 18,
          }}
        >
          {/* Rounded App Icon on Left */}
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              backgroundColor: "#E63926",
              border: "3.5px solid #111111",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
              fontWeight: 950,
              color: "#FACC15",
              flexShrink: 0,
            }}
          >
            ⚽
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 25, fontWeight: 950, color: "#0F172A" }}>{prop.title}</span>
              <span style={{ fontSize: 20, fontWeight: 700, color: "#64748B", whiteSpace: "nowrap" }}>
                {prop.deltaText || "ahora"}
              </span>
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 700,
                color: "#1E293B",
                lineHeight: 1.24,
                marginTop: 4,
                overflowWrap: "break-word",
              }}
            >
              {prop.value}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (prop.type === "alarm_clock") {
    const buzz = Math.sin(sceneFrame * 1.4) * 4;
    return (
      <div
        style={{
          position: "absolute",
          top: 245,
          left: 56,
          right: 56,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          zIndex: 35,
          pointerEvents: "none",
          transform: `translate(${buzz}px, ${ySlide}px) scale(${scale})`,
        }}
      >
        <div
          style={{
            backgroundColor: "#111827",
            color: "#FFFFFF",
            border: "5px solid #111111",
            borderRadius: 20,
            padding: "10px 28px",
            fontSize: 28,
            fontWeight: 950,
            marginBottom: 18,
            boxShadow: "0 6px 0 #000",
          }}
        >
          {prop.title || "HOY: A LAS 6"} ⏰
        </div>
        <div
          style={{
            width: "100%",
            maxWidth: 740,
            backgroundColor: "#090D16",
            border: "7px solid #111111",
            borderRadius: 34,
            padding: "28px 36px",
            boxShadow: "0 14px 36px rgba(239,68,68,0.45), 0 10px 0 #000",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 900, color: "#94A3B8", letterSpacing: "0.14em" }}>
            SNOOZE
          </div>
          <div
            style={{
              fontFamily: HF_FONT_MONO,
              fontSize: 136,
              fontWeight: 950,
              color: "#EF4444",
              lineHeight: 1.05,
              textShadow: "0 0 28px rgba(239,68,68,0.65)",
            }}
          >
            {prop.value || "06:00"}
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#EF4444", textAlign: "left" }}>
            {prop.deltaText || "LUN"}
          </div>
        </div>
      </div>
    );
  }

  if (prop.type === "community_scoreboard") {
    return (
      <div
        style={{
          position: "absolute",
          top: 215,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "center",
          zIndex: 35,
          pointerEvents: "none",
          transform: `translateY(${ySlide}px) scale(${scale})`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 920,
            backgroundColor: "#111827",
            border: "5px solid #111111",
            borderRadius: 26,
            padding: "22px 26px",
            boxShadow: "0 12px 0 #111111",
            color: "#FFFFFF",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div style={{ backgroundColor: "#1E293B", borderRadius: 16, padding: "12px 18px", textAlign: "center" }}>
              <div style={{ fontSize: 20, color: "#F43F5E", fontWeight: 900 }}>❤️ BALONES</div>
              <div style={{ fontFamily: HF_FONT_MONO, fontSize: 42, fontWeight: 950 }}>
                {crowdShoutout.countText}
              </div>
            </div>
            <div style={{ backgroundColor: "#1E293B", borderRadius: 16, padding: "12px 18px", textAlign: "center" }}>
              <div style={{ fontSize: 20, color: "#38BDF8", fontWeight: 900 }}>👥 META</div>
              <div style={{ fontSize: 26, fontWeight: 950, color: "#FACC15", overflowWrap: "break-word" }}>
                {crowdShoutout.milestoneGoal}
              </div>
            </div>
          </div>
          <div
            style={{
              backgroundColor: "#DC2626",
              borderRadius: 14,
              padding: "10px 18px",
              textAlign: "center",
              fontSize: 24,
              fontWeight: 950,
              overflowWrap: "break-word",
            }}
          >
            {prop.title || "Cada like = 1 punto | Cada follow = +1 en grada"}
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export const CartoonSeriesComposition: React.FC<CartoonSeriesProps> = ({
  handle = "@elmurodelfilial",
  protagonistName = "Axel",
  jerseyColor = "#84cc16",
  jerseyNumber = "13",
  dayBadge = "DÍA 1",
  progressLabel = "PRIMER EQUIPO",
  progressPercent = 22,
  script = "",
  audioFile,
  words = [],
  durationInSeconds = 56,
  scenes = [],
  finalVote = {
    optionA: "Colarse de noche a por el maletín",
    optionB: "Entrenar a muerte con Manolo",
    badgeA: "OPCIÓN A",
    badgeB: "OPCIÓN B",
    multiplierBanner: "¡COMENTA! · SÍGUEME PARA EL SIGUIENTE DÍA",
  },
  crowdShoutout = {
    countText: "+38.703",
    milestoneGoal: "Meta 50K: Manolo se afeita el bigote",
    sampleUsernames: ["@16.dvmian_", "@pablomf", "@ana_gol13", "@carlos_fut"],
  },
  watermark,
  coverHeadlineOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const safeScenes = useMemo<CartoonScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "cartoon-fallback-1",
        durationSec: durationInSeconds || 8,
        speaker: "narrator",
        narration: script || `${dayBadge}: ${protagonistName} arranca el reto.`,
        background: "stadium_pitch",
        cameraZoom: "normal",
        framing: "full_scene",
        protagonistState: {
          pose: "standing",
          expression: "determined",
          outfit: "jersey",
          props: ["new_gloves"],
        },
        secondaryActor: "mentor_normal",
        interactiveProp: { type: "none", title: "", value: "", deltaText: "" },
        comicOnomatopoeia: "none",
        sfx: "none",
      },
    ];
  }, [dayBadge, durationInSeconds, protagonistName, scenes, script]);

  const voteScreenFrames = Math.min(Math.round(fps * 2.4), Math.floor(durationInFrames * 0.16));
  const storyDurationFrames = Math.max(30, durationInFrames - voteScreenFrames);

  const sceneTimeline = useMemo(() => {
    const hasExactTimings = safeScenes.every(
      (s) => typeof s.startSec === "number" && typeof s.endSec === "number"
    );
    if (hasExactTimings) {
      return safeScenes.map((s, idx) => {
        const startFrame = Math.min(storyDurationFrames - 15, Math.round((s.startSec || 0) * fps));
        const nextStart =
          idx < safeScenes.length - 1
            ? Math.round((safeScenes[idx + 1].startSec || 0) * fps)
            : storyDurationFrames;
        const durationFrames = Math.max(15, nextStart - startFrame);
        return { scene: s, index: idx, startFrame, durationFrames };
      });
    }

    const totalRaw = safeScenes.reduce((acc, s) => acc + Math.max(1.2, s.durationSec || 2.8), 0);
    let cursor = 0;
    return safeScenes.map((s, idx) => {
      const startFrame = cursor;
      const dur =
        idx === safeScenes.length - 1
          ? Math.max(15, storyDurationFrames - cursor)
          : Math.max(
              15,
              Math.round((Math.max(1.2, s.durationSec || 2.8) / Math.max(1, totalRaw)) * storyDurationFrames)
            );
      cursor += dur;
      return { scene: s, index: idx, startFrame, durationFrames: dur };
    });
  }, [fps, safeScenes, storyDurationFrames]);

  const isVoteScreen = frame >= storyDurationFrames;
  const activeEntry =
    sceneTimeline.find(
      (item) => frame >= item.startFrame && frame < item.startFrame + item.durationFrames
    ) || sceneTimeline[sceneTimeline.length - 1];

  const scene = activeEntry.scene;
  const sceneFrame = Math.max(0, frame - activeEntry.startFrame);
  const popSpring = spring({ frame: sceneFrame, fps, config: { damping: 12, stiffness: 190 } });
  const voteSpring = spring({
    frame: Math.max(0, frame - storyDurationFrames),
    fps,
    config: { damping: 13, stiffness: 165 },
  });

  const { farLayer, midLayer, characterLayer } = buildCartoonParallaxLayers({
    background: scene.background,
    pose: scene.protagonistState.pose,
    expression: scene.protagonistState.expression,
    outfit: scene.protagonistState.outfit,
    props: scene.protagonistState.props,
    bruisedEye: scene.protagonistState.bruisedEye,
    jerseyColor,
    jerseyNumber,
    secondaryActor: scene.secondaryActor,
    speaker: scene.speaker,
    interactivePropType: scene.interactiveProp?.type,
    crowdShoutout,
    sceneFrame,
    fps,
  });

  const sfxFile = scene.sfx !== "none" ? SFX_FILE_MAP[scene.sfx] || "sfx/pop.wav" : null;
  const blinkHighlight = Math.sin(frame * 0.35) > 0;

  const optAFont = finalVote.optionA.length > 34 ? 32 : 38;
  const optBFont = finalVote.optionB.length > 34 ? 32 : 38;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0F172A",
        fontFamily: HF_FONT_SANS,
        color: "#FFFFFF",
        overflow: "hidden",
      }}
    >
      <VoiceoverAudio audioFile={audioFile} />
      <GlobalVipAudio
        musicStyle="ambient"
        words={words}
        sceneStartFrame={activeEntry.startFrame}
        sceneFrame={sceneFrame}
      />
      {sfxFile && sceneFrame < 12 && (
        <Sequence from={activeEntry.startFrame} durationInFrames={14} layout="none">
          <Audio src={staticFile(sfxFile)} volume={0.24} />
        </Sequence>
      )}

      {/* 100% FULL-SCREEN 1080x1920 PARALLAX CAMERA RIG (0.3x FAR / 0.7x MID / 1.0x CHAR) */}
      <CameraRig
        cameraMotion={isVoteScreen ? "push_in_tension" : scene.cameraMotion}
        cameraZoom={isVoteScreen ? "normal" : scene.cameraZoom}
        framing={isVoteScreen ? "full_scene" : scene.framing}
        speaker={scene.speaker}
        secondaryActor={scene.secondaryActor}
        sceneFrame={sceneFrame}
        durationInFrames={activeEntry.durationFrames}
        fps={fps}
        farLayer={farLayer}
        midLayer={midLayer}
        characterLayer={characterLayer}
      />

      {/* SUBTLE CINEMATOGRAPHIC EDGE VIGNETTE */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.34) 100%)",
          pointerEvents: "none",
          zIndex: 20,
        }}
      />

      {/* TOP FIXED HUD (top: 80px) */}
      <div
        style={{
          position: "absolute",
          top: 80,
          left: 44,
          right: 44,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          zIndex: 55,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.85)",
              border: "3.5px solid #111111",
              borderRadius: 999,
              padding: "6px 20px",
              fontSize: 24,
              fontWeight: 900,
              color: "#FFFFFF",
              boxShadow: "0 4px 0 #000",
            }}
          >
            {handle}
          </div>

          <div
            style={{
              backgroundColor: "#FACC15",
              color: "#111111",
              border: "4px solid #111111",
              borderRadius: 16,
              padding: "6px 22px",
              fontSize: 30,
              fontWeight: 950,
              boxShadow: "0 5px 0 #111111",
            }}
          >
            {dayBadge}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            border: "4px solid #111111",
            borderRadius: 20,
            padding: "10px 18px",
            boxShadow: "0 5px 0 #000",
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 950, color: "#FFFFFF", whiteSpace: "nowrap" }}>
            ⚽ {progressLabel}
          </span>
          <div
            style={{
              flex: 1,
              height: 20,
              backgroundColor: "#334155",
              border: "3px solid #111111",
              borderRadius: 999,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.max(5, Math.min(100, progressPercent))}%`,
                height: "100%",
                backgroundColor: "#84CC16",
              }}
            />
          </div>
          <span
            style={{
              fontFamily: HF_FONT_MONO,
              fontSize: 24,
              fontWeight: 950,
              color: "#FACC15",
            }}
          >
            {progressPercent}%
          </span>
        </div>
      </div>

      {/* ILLUSTRATED OVERLAY CARDS (PHONE, PAPER+STAMP, IOS PUSH, ALARM, SCOREBOARD) */}
      {!isVoteScreen && (
        <CartoonInteractiveOverlay
          prop={scene.interactiveProp}
          crowdShoutout={crowdShoutout}
          sceneFrame={sceneFrame}
          fps={fps}
        />
      )}

      {/* COMIC ONOMATOPOEIA POP */}
      {!isVoteScreen && scene.comicOnomatopoeia !== "none" && (
        <div
          style={{
            position: "absolute",
            right: 52,
            top: 430,
            backgroundColor: "#FFFFFF",
            color: "#DC2626",
            border: "6px solid #111111",
            borderRadius: 24,
            padding: "12px 30px",
            fontSize: 58,
            fontWeight: 950,
            boxShadow: "8px 9px 0 #111111",
            transform: `rotate(-8deg) scale(${0.65 + popSpring * 0.4})`,
            zIndex: 38,
          }}
        >
          {scene.comicOnomatopoeia}
        </div>
      )}

      {/* BOLD KARAOKE SUBTITLES AT bottom: 230px */}
      {!isVoteScreen && (
        <CartoonKaraokeSubtitles words={words} fallbackLine={scene.narration} />
      )}

      {/* FINAL SPLIT VOTE OPCIÓN A vs OPCIÓN B (BOUNDED & CENTERED ABOVE PROTAGONIST) */}
      {isVoteScreen && (
        <AbsoluteFill
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.25)",
            padding: "240px 44px 0",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-start",
            alignItems: "center",
            gap: 24,
            zIndex: 50,
            opacity: interpolate(voteSpring, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 22,
            }}
          >
            <div
              style={{
                backgroundColor: "#2563EB",
                border: "7px solid #111111",
                borderRadius: 30,
                padding: "32px 44px 32px 24px",
                minHeight: 330,
                boxShadow: "0 12px 0 #111111",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                overflow: "hidden",
                transform: `scale(${0.92 + voteSpring * 0.08})`,
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 950, color: "#FACC15", marginBottom: 14 }}>
                {finalVote.badgeA}
              </div>
              <div
                style={{
                  fontSize: optAFont,
                  fontWeight: 950,
                  lineHeight: 1.18,
                  color: "#FFFFFF",
                  overflowWrap: "break-word",
                  wordBreak: "normal",
                }}
              >
                {finalVote.optionA}
              </div>
            </div>

            <div
              style={{
                backgroundColor: "#EA580C",
                border: "7px solid #111111",
                borderRadius: 30,
                padding: "32px 24px 32px 44px",
                minHeight: 330,
                boxShadow: "0 12px 0 #111111",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                overflow: "hidden",
                transform: `scale(${0.92 + voteSpring * 0.08})`,
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 950, color: "#FACC15", marginBottom: 14 }}>
                {finalVote.badgeB}
              </div>
              <div
                style={{
                  fontSize: optBFont,
                  fontWeight: 950,
                  lineHeight: 1.18,
                  color: "#FFFFFF",
                  overflowWrap: "break-word",
                  wordBreak: "normal",
                }}
              >
                {finalVote.optionB}
              </div>
            </div>

            {/* VS Circle centered cleanly between A & B */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                transform: "translate(-50%, -50%)",
                backgroundColor: "#FFFFFF",
                color: "#111111",
                border: "6px solid #111111",
                borderRadius: "50%",
                width: 98,
                height: 98,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 38,
                fontWeight: 950,
                boxShadow: "0 8px 0 #111111",
                zIndex: 5,
              }}
            >
              VS
            </div>
          </div>

          <div
            style={{
              width: "100%",
              backgroundColor: blinkHighlight ? "#FACC15" : "#EF4444",
              color: blinkHighlight ? "#111111" : "#FFFFFF",
              border: "7px solid #111111",
              borderRadius: 28,
              padding: "20px 24px",
              textAlign: "center",
              fontSize: 34,
              fontWeight: 950,
              boxShadow: "0 10px 0 #111111",
              overflowWrap: "break-word",
            }}
          >
            👇 {finalVote.multiplierBanner || "¡COMENTA! — SÍGUEME PARA EL SIGUIENTE DÍA"}
          </div>
        </AbsoluteFill>
      )}

      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
