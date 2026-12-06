import React from "react";
import { FlatStickerKind, FlatStickerOverlay } from "../../types/video";
import { renderExtraFlatSticker } from "./FlatStickerLibraryExtra";

const INK = "#111111";
const RED = "#E63926";
const GOLD = "#FACC15";
const BLUE = "#2563EB";
const SKY = "#38BDF8";
const GREEN = "#22C55E";
const DARK_GREEN = "#16A34A";
const PINK = "#EC4899";
const ORANGE = "#F97316";
const CREAM = "#FAF3DD";

interface StickerProps {
  kind: FlatStickerKind;
  size?: number;
  label?: string;
  sublabel?: string;
  color?: string;
  regionIds?: string[];
  overlayBadge?: FlatStickerOverlay;
  overlayText?: string;
  mood?: "alert" | "positive" | "neutral";
  sceneFrame?: number;
  progress?: number;
}

const PawnFigure: React.FC<{
  cx: number;
  cy: number;
  scale?: number;
  shirt?: string;
  skin?: string;
  isWorker?: boolean;
  isElder?: boolean;
  hasHairBow?: boolean;
  mood?: "alert" | "positive" | "neutral";
  sceneFrame?: number;
}> = ({
  cx,
  cy,
  scale = 1,
  shirt = BLUE,
  skin = "#F3C39D",
  isWorker = false,
  isElder = false,
  hasHairBow = false,
  mood = "neutral",
  sceneFrame = 0,
}) => {
  const sparkleScale = 0.8 + Math.sin(sceneFrame * 0.25) * 0.22;
  const alertBob = Math.sin(sceneFrame * 0.35) * 2.5;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {/* Capsule Torso */}
      <rect x="-24" y="-6" width="48" height="62" rx="22" fill={shirt} stroke={INK} strokeWidth="5" />
      {isWorker && (
        <>
          <rect x="-15" y="4" width="30" height="44" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <rect x="-8" y="14" width="16" height="8" rx="3" fill={GOLD} stroke={INK} strokeWidth="2.5" />
        </>
      )}
      {/* Head */}
      <circle cx="0" cy="-28" r="22" fill={skin} stroke={INK} strokeWidth="5" />
      {isElder && (
        <path
          d="M-21 -32 C-18 -50 18 -50 21 -32"
          fill="#E2E8F0"
          stroke={INK}
          strokeWidth="4"
        />
      )}
      {!isElder && (
        <path
          d="M-20 -34 C-15 -50 15 -50 20 -34 C12 -40 -12 -40 -20 -34 Z"
          fill="#27272A"
          stroke={INK}
          strokeWidth="3.5"
        />
      )}
      {hasHairBow && <circle cx="16" cy="-44" r="7" fill={GOLD} stroke={INK} strokeWidth="3.5" />}

      {/* Micro-expressions based on tone */}
      {mood === "alert" ? (
        <>
          {/* Worried raised brows */}
          <path d="M-13 -37 L-4 -34" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M13 -37 L4 -34" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="-8" cy="-29" r="3.4" fill={INK} />
          <circle cx="8" cy="-29" r="3.4" fill={INK} />
          {/* Surprised / worried mouth */}
          <ellipse cx="0" cy="-17" rx="5.5" ry="6.2" fill="#7F1D1D" stroke={INK} strokeWidth="3" />
          {/* Red exclamation mark badge */}
          <g transform={`translate(28, ${-52 + alertBob})`}>
            <circle cx="0" cy="0" r="12" fill={RED} stroke={INK} strokeWidth="3.2" />
            <rect x="-2" y="-7" width="4" height="8" rx="2" fill="#FFFFFF" />
            <circle cx="0" cy="5.2" r="2.2" fill="#FFFFFF" />
          </g>
        </>
      ) : mood === "positive" ? (
        <>
          {/* Cheerful eyes & wide smile */}
          <path d="M-11 -29 Q-8 -33 -5 -29" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M5 -29 Q8 -33 11 -29" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M-10 -21 Q0 -10 10 -21 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {/* Green sparkles */}
          <g transform={`translate(28, -48) scale(${sparkleScale})`}>
            <path d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z" fill={GREEN} stroke={INK} strokeWidth="2" />
          </g>
          <g transform={`translate(-28, -42) scale(${(1.6 - sparkleScale).toFixed(2)})`}>
            <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill={GOLD} stroke={INK} strokeWidth="1.8" />
          </g>
        </>
      ) : (
        <>
          <circle cx="-8" cy="-29" r="3.2" fill={INK} />
          <circle cx="8" cy="-29" r="3.2" fill={INK} />
          <path d="M-9 -20 Q0 -13 9 -20" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        </>
      )}

      {isElder && (
        <path d="M32 -2 L32 54 M32 -2 C32 -10 42 -10 42 -2" fill="none" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
      )}
    </g>
  );
};

const SpainMiniFlag: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({
  x,
  y,
  w = 46,
  h = 30,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect x="0" y="0" width={w} height={h} rx="4" fill="#DC2626" stroke={INK} strokeWidth="3.5" />
    <rect x="2" y={h * 0.27} width={w - 4} height={h * 0.46} fill={GOLD} />
    <circle cx={w * 0.32} cy={h * 0.5} r={h * 0.14} fill="#B45309" />
  </g>
);

const SpainMapVector: React.FC<{ regionIds?: string[]; sceneFrame: number }> = ({
  regionIds = [],
  sceneFrame,
}) => {
  const normalized = regionIds.map((r) => r.toLowerCase());
  const highlightAll = normalized.includes("all") || normalized.includes("espana");
  const pulse = 0.85 + Math.sin(sceneFrame * 0.14) * 0.15;

  const fillFor = (id: string, fallback = "#FDE68A") => {
    if (highlightAll) {
      const palette: Record<string, string> = {
        galicia: "#38BDF8",
        "castilla-leon": "#FACC15",
        aragon: "#F97316",
        cataluna: "#A855F7",
        madrid: "#E63926",
        extremadura: "#22C55E",
        "castilla-mancha": "#FB923C",
        valencia: "#60A5FA",
        andalucia: "#EF4444",
        murcia: "#EC4899",
        baleares: "#FACC15",
        canarias: "#38BDF8",
      };
      return palette[id] || fallback;
    }
    if (normalized.includes(id)) return id === "madrid" ? RED : GOLD;
    return "#FEF3C7";
  };

  // Unified smooth organic Iberian Peninsula silhouette for clipping & outer contour
  const peninsulaOutline =
    "M26 32 C34 22, 54 22, 76 26 C100 28, 120 30, 140 36 C164 42, 188 46, 208 52 C214 58, 208 72, 194 82 C178 92, 174 106, 172 122 C170 138, 164 152, 150 164 C132 178, 108 186, 86 184 C68 182, 52 172, 46 156 C42 142, 44 122, 46 102 C48 82, 34 74, 24 64 C18 54, 18 40, 26 32 Z";

  const regions: Array<{ id: string; d: string }> = [
    { id: "galicia", d: "M12 20 H56 L58 62 L14 68 Z" },
    { id: "asturias-cantabria", d: "M54 20 H108 L106 46 L54 46 Z" },
    { id: "pais-vasco", d: "M106 24 H142 L134 54 L104 46 Z" },
    { id: "castilla-leon", d: "M54 44 Q88 44 126 50 L126 88 Q94 98 50 90 Z" },
    { id: "aragon", d: "M124 44 H172 L166 96 L124 90 Z" },
    { id: "cataluna", d: "M168 44 H222 L212 94 L164 94 Z" },
    { id: "madrid", d: "M94 85 Q107 79 120 85 Q122 98 115 107 Q102 108 93 102 Z" },
    { id: "extremadura", d: "M42 88 H84 L84 136 H40 Z" },
    { id: "castilla-mancha", d: "M82 88 H148 L148 136 H82 Z" },
    { id: "valencia", d: "M146 90 H184 L170 142 L144 134 Z" },
    { id: "andalucia", d: "M36 134 H142 L138 192 H36 Z" },
    { id: "murcia", d: "M138 134 H172 L162 170 L132 162 Z" },
  ];

  return (
    <g>
      <defs>
        <clipPath id="spain-peninsula-clip">
          <path d={peninsulaOutline} />
        </clipPath>
      </defs>

      {/* Smooth base fill */}
      <path d={peninsulaOutline} fill="#FEF3C7" />

      {/* Clipped internal autonomous communities with clean shared borders */}
      <g clipPath="url(#spain-peninsula-clip)">
        {regions.map((r) => {
          const isHot = normalized.includes(r.id) || highlightAll;
          return (
            <path
              key={r.id}
              d={r.d}
              fill={fillFor(r.id)}
              stroke={INK}
              strokeWidth={isHot ? "2.8" : "2.1"}
              strokeLinejoin="round"
              opacity={isHot ? pulse : 1}
            />
          );
        })}
      </g>

      {/* Crisp unified Iberian Peninsula outer outline */}
      <path
        d={peninsulaOutline}
        fill="none"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Baleares */}
      <g>
        <path
          d="M188 116 C194 108, 206 108, 209 115 C210 122, 198 126, 190 122 Z"
          fill={fillFor("baleares")}
          stroke={INK}
          strokeWidth="3.6"
        />
        <ellipse cx="217" cy="109" rx="5.5" ry="4" fill={fillFor("baleares")} stroke={INK} strokeWidth="3.2" />
        <ellipse cx="180" cy="127" rx="5" ry="3.8" fill={fillFor("baleares")} stroke={INK} strokeWidth="3.2" />
      </g>

      {/* Canarias inset */}
      <path
        d="M10 154 Q44 150 76 154 L76 196"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeDasharray="6 5"
        strokeLinecap="round"
      />
      <g>
        <ellipse cx="24" cy="176" rx="6.5" ry="4.5" fill={fillFor("canarias")} stroke={INK} strokeWidth="3" />
        <ellipse cx="43" cy="172" rx="9" ry="5.8" fill={fillFor("canarias")} stroke={INK} strokeWidth="3" />
        <ellipse cx="62" cy="177" rx="7.5" ry="5" fill={fillFor("canarias")} stroke={INK} strokeWidth="3" />
      </g>

      {/* Ceuta / Melilla marker */}
      {normalized.includes("ceuta") && (
        <circle cx="96" cy="194" r="9" fill={RED} stroke={INK} strokeWidth="3.5" />
      )}
    </g>
  );
};

export const FlatStickerGraphic: React.FC<StickerProps> = ({
  kind,
  size = 240,
  label,
  sublabel,
  color,
  regionIds,
  overlayBadge,
  overlayText,
  mood = "neutral",
  sceneFrame = 0,
  progress = 0.5,
}) => {
  const renderGraphic = () => {
    const extra = renderExtraFlatSticker({
      kind,
      label,
      sublabel,
      color,
      mood,
      sceneFrame,
    });
    if (extra) return extra;

    switch (kind) {
      case "pawn-citizen":
        return <PawnFigure cx={110} cy={128} scale={1.38} shirt={color || BLUE} mood={mood} sceneFrame={sceneFrame} />;

      case "pawn-worker":
        return <PawnFigure cx={110} cy={128} scale={1.38} shirt={color || BLUE} isWorker mood={mood} sceneFrame={sceneFrame} />;

      case "pawn-elder":
        return <PawnFigure cx={110} cy={128} scale={1.35} shirt={color || "#94A3B8"} isElder mood={mood} sceneFrame={sceneFrame} />;

      case "pawn-group":
        return (
          <g>
            <PawnFigure cx={42} cy={128} scale={0.92} shirt={GOLD} mood={mood} sceneFrame={sceneFrame} />
            <PawnFigure cx={90} cy={128} scale={0.92} shirt={BLUE} mood={mood} sceneFrame={sceneFrame} />
            <PawnFigure cx={138} cy={128} scale={0.92} shirt={DARK_GREEN} mood={mood} sceneFrame={sceneFrame} />
            <PawnFigure cx={184} cy={128} scale={0.92} shirt={PINK} hasHairBow mood={mood} sceneFrame={sceneFrame} />
          </g>
        );

      case "pawn-family":
        return (
          <g>
            <PawnFigure cx={52} cy={122} scale={1.0} shirt={DARK_GREEN} mood={mood} sceneFrame={sceneFrame} />
            <PawnFigure cx={104} cy={122} scale={1.0} shirt={PINK} hasHairBow mood={mood} sceneFrame={sceneFrame} />
            <PawnFigure cx={152} cy={138} scale={0.68} shirt={GOLD} mood={mood} sceneFrame={sceneFrame} />
            <PawnFigure cx={188} cy={138} scale={0.68} shirt={BLUE} mood={mood} sceneFrame={sceneFrame} />
          </g>
        );

      case "spain-map":
        return <SpainMapVector regionIds={regionIds} sceneFrame={sceneFrame} />;

      case "world-route":
        return (
          <g>
            <rect x="16" y="26" width="188" height="156" rx="20" fill="#DBEAFE" stroke={INK} strokeWidth="5" />
            <path d="M30 84 Q65 44 102 68 T182 54 L182 128 Q130 144 92 120 T30 142 Z" fill="#86EFAC" stroke={INK} strokeWidth="4" />
            <path d="M52 124 Q108 60 166 78" fill="none" stroke={RED} strokeWidth="5.5" strokeDasharray="10 8" strokeLinecap="round" />
            <circle cx="52" cy="124" r="10" fill={GOLD} stroke={INK} strokeWidth="4" />
            <circle cx="166" cy="78" r="11" fill={RED} stroke={INK} strokeWidth="4" />
          </g>
        );

      case "gibraltar-rock":
        return (
          <g>
            <polygon points="24,174 68,86 112,72 152,118 196,174" fill="#94A3B8" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <polygon points="68,86 112,72 126,120 88,128" fill="#CBD5E1" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <line x1="112" y1="32" x2="112" y2="74" stroke={INK} strokeWidth="5" />
            <SpainMiniFlag x={112} y={32} w={46} h={28} />
          </g>
        );

      case "cargo-ship": {
        const waveShift = Math.sin(sceneFrame * 0.12) * 8;
        const rock = Math.sin(sceneFrame * 0.08) * 2.5;
        return (
          <g>
            <g transform={`rotate(${rock} 110 120)`}>
              {/* Smokestack & Bridge */}
              <rect x="42" y="42" width="20" height="36" rx="4" fill={RED} stroke={INK} strokeWidth="4.5" />
              <rect x="34" y="64" width="44" height="36" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
              <rect x="42" y="72" width="28" height="12" rx="3" fill={SKY} stroke={INK} strokeWidth="3.5" />
              {/* Shipping Containers */}
              <rect x="82" y="74" width="38" height="26" rx="4" fill={GOLD} stroke={INK} strokeWidth="4" />
              <rect x="122" y="74" width="38" height="26" rx="4" fill={BLUE} stroke={INK} strokeWidth="4" />
              <rect x="96" y="48" width="38" height="26" rx="4" fill={DARK_GREEN} stroke={INK} strokeWidth="4" />
              {/* Hull */}
              <polygon points="22,100 198,100 176,144 38,144" fill="#334155" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
              <line x1="34" y1="116" x2="188" y2="116" stroke={RED} strokeWidth="6" />
            </g>
            {/* Animated Sea Waves */}
            <path
              d={`M12 152 Q${42 + waveShift} 138 72 152 T132 152 T192 152 L208 182 L12 182 Z`}
              fill={SKY}
              stroke={INK}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </g>
        );
      }

      case "airplane":
        return (
          <g transform={`rotate(-18 110 110) translate(0, ${Math.sin(sceneFrame * 0.12) * 5})`}>
            <polygon points="104,24 128,90 74,90" fill={BLUE} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="104,196 128,130 74,130" fill={BLUE} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="26,80 54,104 26,114" fill={RED} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <rect x="24" y="92" width="166" height="34" rx="17" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <path d="M164 96 Q186 109 164 122" fill={SKY} stroke={INK} strokeWidth="3.5" />
            <circle cx="80" cy="109" r="5" fill={SKY} stroke={INK} strokeWidth="2.5" />
            <circle cx="104" cy="109" r="5" fill={SKY} stroke={INK} strokeWidth="2.5" />
            <circle cx="128" cy="109" r="5" fill={SKY} stroke={INK} strokeWidth="2.5" />
          </g>
        );

      case "car":
        return (
          <g transform={`translate(0, ${Math.sin(sceneFrame * 0.2) * 2})`}>
            <path d="M44 102 L68 64 L148 64 L170 102 Z" fill={color || RED} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <polygon points="74,72 104,72 104,100 58,100" fill="#DBEAFE" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <polygon points="114,72 142,72 156,100 114,100" fill="#DBEAFE" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <rect x="22" y="100" width="176" height="44" rx="14" fill={color || RED} stroke={INK} strokeWidth="5" />
            <circle cx="62" cy="146" r="20" fill="#334155" stroke={INK} strokeWidth="5" />
            <circle cx="62" cy="146" r="8" fill="#E2E8F0" stroke={INK} strokeWidth="3" />
            <circle cx="158" cy="146" r="20" fill="#334155" stroke={INK} strokeWidth="5" />
            <circle cx="158" cy="146" r="8" fill="#E2E8F0" stroke={INK} strokeWidth="3" />
          </g>
        );

      case "fuel-pump":
        return (
          <g>
            <rect x="52" y="34" width="96" height="148" rx="14" fill={RED} stroke={INK} strokeWidth="5" />
            <rect x="68" y="52" width="64" height="42" rx="8" fill={CREAM} stroke={INK} strokeWidth="4" />
            <path d="M148 76 Q178 76 178 118 Q178 156 154 156" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <rect x="166" y="56" width="18" height="32" rx="5" fill="#334155" stroke={INK} strokeWidth="4" />
            <rect x="42" y="176" width="116" height="16" rx="6" fill="#334155" stroke={INK} strokeWidth="4.5" />
          </g>
        );

      case "house":
        return (
          <g>
            <polygon points="110,32 192,98 28,98" fill={color || GOLD} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <rect x="42" y="98" width="136" height="84" rx="8" fill="#FEF3C7" stroke={INK} strokeWidth="5" />
            <rect x="92" y="128" width="36" height="54" rx="5" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <rect x="56" y="114" width="24" height="24" rx="4" fill={SKY} stroke={INK} strokeWidth="4" />
            <rect x="140" y="114" width="24" height="24" rx="4" fill={SKY} stroke={INK} strokeWidth="4" />
            {label === "ES" && <SpainMiniFlag x={144} y={24} w={42} h={26} />}
          </g>
        );

      case "key":
        return (
          <g transform="rotate(-18 110 110)">
            <circle cx="62" cy="110" r="32" fill={GOLD} stroke={INK} strokeWidth="5" />
            <circle cx="62" cy="110" r="12" fill={CREAM} stroke={INK} strokeWidth="4" />
            <rect x="92" y="100" width="96" height="20" rx="8" fill={GOLD} stroke={INK} strokeWidth="5" />
            <rect x="148" y="118" width="14" height="22" rx="4" fill={GOLD} stroke={INK} strokeWidth="4" />
            <rect x="170" y="118" width="14" height="16" rx="4" fill={GOLD} stroke={INK} strokeWidth="4" />
          </g>
        );

      case "door":
        return (
          <g>
            <rect x="56" y="24" width="108" height="170" rx="10" fill="#B45309" stroke={INK} strokeWidth="5" />
            <rect x="72" y="42" width="76" height="54" rx="6" fill="#D97706" stroke={INK} strokeWidth="4" />
            <rect x="72" y="110" width="76" height="62" rx="6" fill="#D97706" stroke={INK} strokeWidth="4" />
            <circle cx="144" cy="108" r="8" fill={GOLD} stroke={INK} strokeWidth="3.5" />
          </g>
        );

      case "school-building":
        return (
          <g>
            <line x1="110" y1="16" x2="110" y2="48" stroke={INK} strokeWidth="4.5" />
            <SpainMiniFlag x={110} y={14} w={44} h={26} />
            <polygon points="110,42 198,84 22,84" fill="#FEF3C7" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <rect x="34" y="84" width="152" height="96" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            {[50, 82, 138, 168].map((x) => (
              <rect key={x} x={x - 6} y="96" width="12" height="72" rx="4" fill="#E2E8F0" stroke={INK} strokeWidth="3.5" />
            ))}
            <rect x="94" y="126" width="32" height="54" rx="4" fill={GOLD} stroke={INK} strokeWidth="4" />
            <rect x="60" y="64" width="100" height="22" rx="5" fill="#FEF3C7" stroke={INK} strokeWidth="3.5" />
            <text x="110" y="80" textAnchor="middle" fill={INK} fontSize="14" fontWeight="900">
              {label || "COLEGIO"}
            </text>
          </g>
        );

      case "hospital":
        return (
          <g>
            <rect x="36" y="54" width="148" height="128" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <rect x="86" y="28" width="48" height="36" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <rect x="103" y="34" width="14" height="24" rx="2" fill={RED} />
            <rect x="98" y="39" width="24" height="14" rx="2" fill={RED} />
            <rect x="54" y="80" width="32" height="28" rx="5" fill={SKY} stroke={INK} strokeWidth="4" />
            <rect x="134" y="80" width="32" height="28" rx="5" fill={SKY} stroke={INK} strokeWidth="4" />
            <rect x="90" y="124" width="40" height="58" rx="6" fill="#334155" stroke={INK} strokeWidth="4.5" />
          </g>
        );

      case "ballot-box": {
        const dropY = Math.min(0, -34 + (sceneFrame % 45) * 1.4);
        return (
          <g>
            <g transform={`translate(0, ${dropY})`}>
              <rect x="74" y="28" width="72" height="44" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
              <path d="M74 30 L110 56 L146 30" fill="none" stroke={INK} strokeWidth="4" />
            </g>
            <rect x="44" y="76" width="132" height="106" rx="14" fill="#DBEAFE" stroke={INK} strokeWidth="5" />
            <rect x="34" y="64" width="152" height="22" rx="8" fill="#EFF6FF" stroke={INK} strokeWidth="5" />
            <rect x="72" y="72" width="76" height="7" rx="3" fill={INK} />
            <rect x="70" y="106" width="80" height="38" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <text x="110" y="131" textAnchor="middle" fill={INK} fontSize="20" fontWeight="900">
              {label || "VOTO"}
            </text>
          </g>
        );
      }

      case "electoral-table":
        return (
          <g>
            <PawnFigure cx={48} cy={88} scale={0.78} shirt={BLUE} />
            <PawnFigure cx={110} cy={88} scale={0.78} shirt={PINK} hasHairBow />
            <PawnFigure cx={172} cy={88} scale={0.78} shirt={DARK_GREEN} />
            <rect x="16" y="114" width="188" height="60" rx="10" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <rect x="136" y="84" width="48" height="38" rx="6" fill="#DBEAFE" stroke={INK} strokeWidth="4" />
            <text x="108" y="150" textAnchor="middle" fill={INK} fontSize="18" fontWeight="900">
              {label || "MESA"}
            </text>
          </g>
        );

      case "analog-clock": {
        const handAngle = (sceneFrame * 5) % 360;
        return (
          <g>
            <circle cx="110" cy="110" r="78" fill="#FFFFFF" stroke={INK} strokeWidth="5.5" />
            <path d="M110 110 L110 38 A72 72 0 0 1 174 146 Z" fill={GOLD} stroke={INK} strokeWidth="3.5" />
            <circle cx="110" cy="110" r="7" fill={INK} />
            <line x1="110" y1="110" x2="110" y2="56" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <line
              x1="110"
              y1="110"
              x2="152"
              y2="132"
              stroke={RED}
              strokeWidth="5.5"
              strokeLinecap="round"
              transform={`rotate(${handAngle} 110 110)`}
            />
          </g>
        );
      }

      case "calendar":
        return (
          <g>
            <rect x="34" y="34" width="152" height="148" rx="18" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <path d="M34 52 C34 40 42 34 52 34 H168 C178 34 186 40 186 52 V76 H34 Z" fill={RED} stroke={INK} strokeWidth="5" />
            <text x="110" y="63" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="900">
              {sublabel || "PLAZO"}
            </text>
            <text x="110" y="146" textAnchor="middle" fill={INK} fontSize="64" fontWeight="950">
              {label || "29"}
            </text>
          </g>
        );

      case "piggy-bank":
        return (
          <g transform={`translate(0, ${Math.sin(sceneFrame * 0.14) * 4})`}>
            <rect x="64" y="148" width="22" height="28" rx="6" fill="#F472B6" stroke={INK} strokeWidth="4.5" />
            <rect x="130" y="148" width="22" height="28" rx="6" fill="#F472B6" stroke={INK} strokeWidth="4.5" />
            <ellipse cx="110" cy="110" rx="68" ry="50" fill="#F9A8D4" stroke={INK} strokeWidth="5" />
            <polygon points="74,66 90,42 104,64" fill="#F472B6" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <ellipse cx="174" cy="112" rx="14" ry="18" fill="#F472B6" stroke={INK} strokeWidth="4.5" />
            <rect x="92" y="72" width="36" height="8" rx="4" fill={INK} />
            <circle cx="144" cy="96" r="5" fill={INK} />
          </g>
        );

      case "banknote":
        return (
          <g transform="rotate(-6 110 110)">
            <rect x="26" y="58" width="168" height="100" rx="14" fill="#86EFAC" stroke={INK} strokeWidth="5" />
            <rect x="40" y="72" width="140" height="72" rx="8" fill="#BBF7D0" stroke={INK} strokeWidth="3.5" />
            <circle cx="110" cy="108" r="24" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <text x="110" y="118" textAnchor="middle" fill={DARK_GREEN} fontSize="30" fontWeight="900">
              €
            </text>
          </g>
        );

      case "coin":
        return (
          <g>
            <circle cx="110" cy="110" r="66" fill={GOLD} stroke={INK} strokeWidth="5.5" />
            <circle cx="110" cy="110" r="48" fill="#FDE047" stroke={INK} strokeWidth="3.5" />
            <text x="110" y="128" textAnchor="middle" fill={INK} fontSize="54" fontWeight="950">
              €
            </text>
          </g>
        );

      case "document":
        return (
          <g>
            <rect x="44" y="24" width="132" height="168" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            {color ? (
              <rect x="44" y="24" width="132" height="44" rx="10" fill={color} stroke={INK} strokeWidth="5" />
            ) : (
              <rect x="44" y="24" width="132" height="24" rx="10" fill="#1E293B" stroke={INK} strokeWidth="5" />
            )}
            {label && (
              <rect x="54" y="34" width="112" height="26" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
            )}
            {label && (
              <text
                x="110"
                y="53"
                textAnchor="middle"
                fill={color || INK}
                fontSize={label.length > 9 ? "13.5" : "17"}
                fontWeight="950"
              >
                {label.slice(0, 13)}
              </text>
            )}
            <line x1="66" y1="88" x2="154" y2="88" stroke="#94A3B8" strokeWidth="7" strokeLinecap="round" />
            <line x1="66" y1="112" x2="154" y2="112" stroke="#94A3B8" strokeWidth="7" strokeLinecap="round" />
            <line x1="66" y1="136" x2="128" y2="136" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
            <line x1="66" y1="160" x2="142" y2="160" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          </g>
        );

      case "passport":
        return (
          <g>
            <rect x="52" y="28" width="116" height="160" rx="14" fill="#7F1D1D" stroke={INK} strokeWidth="5" />
            <circle cx="110" cy="96" r="28" fill="none" stroke={GOLD} strokeWidth="4.5" />
            <ellipse cx="110" cy="96" rx="12" ry="28" fill="none" stroke={GOLD} strokeWidth="3.5" />
            <line x1="82" y1="96" x2="138" y2="96" stroke={GOLD} strokeWidth="3.5" />
            <line x1="76" y1="150" x2="144" y2="150" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
          </g>
        );

      case "id-card":
        return (
          <g>
            <rect x="24" y="52" width="172" height="114" rx="16" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <rect x="38" y="68" width="46" height="58" rx="8" fill="#E2E8F0" stroke={INK} strokeWidth="3.5" />
            <circle cx="61" cy="88" r="10" fill={INK} />
            <path d="M46 118 C46 104 76 104 76 118" fill={INK} />
            <SpainMiniFlag x={136} y={66} w={46} h={28} />
            <line x1="98" y1="112" x2="178" y2="112" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
            <line x1="98" y1="132" x2="162" y2="132" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          </g>
        );

      case "gavel": {
        const hit = Math.sin(sceneFrame * 0.25) * 14;
        return (
          <g transform={`rotate(${hit - 18} 120 120)`}>
            <rect x="44" y="156" width="132" height="22" rx="8" fill="#E2E8F0" stroke={INK} strokeWidth="5" />
            <rect x="98" y="88" width="22" height="80" rx="8" fill="#D97706" stroke={INK} strokeWidth="4.5" transform="rotate(-35 109 128)" />
            <rect x="64" y="42" width="84" height="44" rx="12" fill="#92400E" stroke={INK} strokeWidth="5" transform="rotate(-35 106 64)" />
          </g>
        );
      }

      case "magnifying-glass": {
        const scanX = Math.sin(sceneFrame * 0.1) * 10;
        return (
          <g transform={`translate(${scanX}, 0)`}>
            <line x1="136" y1="136" x2="184" y2="184" stroke={INK} strokeWidth="14" strokeLinecap="round" />
            <line x1="136" y1="136" x2="184" y2="184" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
            <circle cx="96" cy="96" r="56" fill="rgba(186, 230, 253, 0.55)" stroke={INK} strokeWidth="6" />
            <path d="M68 74 A36 36 0 0 1 112 62" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          </g>
        );
      }

      case "padlock":
        return (
          <g>
            <path d="M72 92 V64 C72 40 148 40 148 64 V92" fill="none" stroke={INK} strokeWidth="16" strokeLinecap="round" />
            <path d="M72 92 V64 C72 40 148 40 148 64 V92" fill="none" stroke="#CBD5E1" strokeWidth="8" strokeLinecap="round" />
            <rect x="52" y="88" width="116" height="96" rx="18" fill={GOLD} stroke={INK} strokeWidth="5.5" />
            <circle cx="110" cy="128" r="12" fill={INK} />
            <rect x="104" y="134" width="12" height="24" rx="5" fill={INK} />
          </g>
        );

      case "megaphone":
        return (
          <g>
            <polygon points="36,92 140,46 140,158 36,118" fill={GOLD} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <rect x="138" y="40" width="18" height="124" rx="8" fill="#E2E8F0" stroke={INK} strokeWidth="5" />
            <rect x="54" y="120" width="22" height="46" rx="7" fill="#334155" stroke={INK} strokeWidth="4.5" />
            <path d="M170 76 Q190 102 170 128" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <path d="M186 60 Q212 102 186 144" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
          </g>
        );

      case "hemicycle-seats": {
        const rows = [
          { r: 46, count: 7 },
          { r: 72, count: 11 },
        ];
        const partyCols = [RED, "#E51C55", BLUE, DARK_GREEN, GOLD];
        return (
          <g>
            <path d="M22 152 A88 88 0 0 1 198 152 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            {rows.map((row, rIdx) =>
              Array.from({ length: row.count }).map((_, i) => {
                const ang = Math.PI + ((i + 0.5) / row.count) * Math.PI;
                const cx = 110 + Math.cos(ang) * row.r;
                const cy = 148 + Math.sin(ang) * row.r;
                const c = partyCols[Math.floor((i / row.count) * partyCols.length)];
                return <circle key={`${rIdx}-${i}`} cx={cx} cy={cy} r="7.5" fill={c} stroke={INK} strokeWidth="2.5" />;
              })
            )}
            <rect x="92" y="138" width="36" height="18" rx="4" fill="#334155" stroke={INK} strokeWidth="3.5" />
          </g>
        );
      }

      case "bar-chart": {
        const heights = [48, 86, 122];
        const cols = [SKY, GOLD, RED];
        return (
          <g>
            <rect x="26" y="34" width="168" height="150" rx="18" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            {heights.map((h, i) => {
              const animH = h * (0.4 + 0.6 * Math.min(1, progress * 1.4));
              return (
                <rect
                  key={i}
                  x={48 + i * 44}
                  y={162 - animH}
                  width="32"
                  height={Math.max(12, animH)}
                  rx="7"
                  fill={cols[i]}
                  stroke={INK}
                  strokeWidth="4"
                />
              );
            })}
            <line x1="38" y1="164" x2="182" y2="164" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
          </g>
        );
      }

      case "factory":
        return (
          <g>
            <rect x="132" y="34" width="26" height="68" rx="4" fill="#94A3B8" stroke={INK} strokeWidth="4.5" />
            <ellipse cx="148" cy="24" rx="22" ry="12" fill="#E2E8F0" stroke={INK} strokeWidth="3.5" />
            <polygon points="34,174 34,94 82,72 82,94 130,72 130,94 186,94 186,174" fill="#CBD5E1" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            {[52, 92, 134].map((x) => (
              <rect key={x} x={x} y="114" width="24" height="24" rx="4" fill={SKY} stroke={INK} strokeWidth="3.5" />
            ))}
          </g>
        );

      case "nuclear-plant":
        return (
          <g>
            <path d="M74 28 C58 28 54 44 64 52 C56 64 78 70 96 62 C112 70 144 66 150 52 C164 46 156 26 138 30 C124 14 90 14 74 28 Z" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <path d="M74 74 Q84 128 54 180 L166 180 Q136 128 146 74 Z" fill="#D6D3D1" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          </g>
        );

      case "lightbulb-bolt":
        return (
          <g>
            <path d="M90 30 C64 30 48 50 48 76 C48 94 60 108 70 118 V136 H110 V118 C120 108 132 94 132 76 C132 50 116 30 90 30 Z" fill={GOLD} stroke={INK} strokeWidth="5" />
            <rect x="72" y="138" width="36" height="20" rx="6" fill="#94A3B8" stroke={INK} strokeWidth="4.5" />
            <polygon points="168,54 138,100 160,100 150,144 188,92 164,92" fill={GOLD} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
        );

      case "shopping-basket":
        return (
          <g>
            <polygon points="32,88 188,88 168,168 52,168" fill="#B45309" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <line x1="68" y1="88" x2="90" y2="48" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <line x1="152" y1="88" x2="130" y2="48" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <rect x="76" y="54" width="32" height="34" rx="6" fill={GOLD} stroke={INK} strokeWidth="4" />
            <rect x="114" y="60" width="30" height="28" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          </g>
        );

      case "stroller":
        return (
          <g>
            <path d="M56 102 C56 54 114 54 120 102 Z" fill={SKY} stroke={INK} strokeWidth="5" />
            <path d="M56 102 H164 C164 134 138 148 110 148 C78 148 56 134 56 102 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <path d="M164 102 L182 64 H196" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <circle cx="78" cy="166" r="16" fill="#334155" stroke={INK} strokeWidth="4.5" />
            <circle cx="144" cy="166" r="16" fill="#334155" stroke={INK} strokeWidth="4.5" />
          </g>
        );

      case "briefcase":
        return (
          <g>
            <path d="M84 62 V44 H136 V62" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <rect x="34" y="62" width="152" height="114" rx="16" fill="#B45309" stroke={INK} strokeWidth="5" />
            <line x1="34" y1="104" x2="186" y2="104" stroke={INK} strokeWidth="5" />
            <rect x="96" y="96" width="28" height="18" rx="5" fill={GOLD} stroke={INK} strokeWidth="4" />
          </g>
        );

      case "bookshelf":
        return (
          <g>
            <rect x="20" y="162" width="180" height="16" rx="6" fill="#92400E" stroke={INK} strokeWidth="4.5" />
            <rect x="34" y="54" width="44" height="108" rx="8" fill={BLUE} stroke={INK} strokeWidth="4.5" />
            <rect x="88" y="48" width="44" height="114" rx="8" fill={GOLD} stroke={INK} strokeWidth="4.5" />
            <rect x="142" y="58" width="44" height="104" rx="8" fill={DARK_GREEN} stroke={INK} strokeWidth="4.5" />
          </g>
        );

      case "calculator":
        return (
          <g>
            <rect x="48" y="26" width="124" height="164" rx="18" fill="#E2E8F0" stroke={INK} strokeWidth="5" />
            <rect x="64" y="44" width="92" height="36" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={66 + c * 32}
                  y={94 + r * 28}
                  width="24"
                  height="20"
                  rx="5"
                  fill={r === 2 && c === 2 ? RED : "#FFFFFF"}
                  stroke={INK}
                  strokeWidth="3.5"
                />
              ))
            )}
          </g>
        );

      case "prison-bars":
        return (
          <g>
            <rect x="36" y="42" width="148" height="134" rx="8" fill="#CBD5E1" stroke={INK} strokeWidth="5" />
            {[62, 94, 126, 158].map((x) => (
              <line key={x} x1={x} y1="42" x2={x} y2="176" stroke={INK} strokeWidth="8" />
            ))}
          </g>
        );

      case "border-fence":
        return (
          <g>
            <rect x="24" y="138" width="172" height="44" rx="8" fill={SKY} stroke={INK} strokeWidth="4.5" />
            {[36, 74, 112, 150, 184].map((x) => (
              <line key={x} x1={x} y1="44" x2={x} y2="138" stroke="#64748B" strokeWidth="7" strokeLinecap="round" />
            ))}
            <line x1="26" y1="68" x2="194" y2="68" stroke={INK} strokeWidth="5" />
            <line x1="26" y1="104" x2="194" y2="104" stroke={INK} strokeWidth="5" />
          </g>
        );

      case "heart":
        return (
          <path
            d="M110 176 C48 134 30 92 30 66 C30 42 50 28 72 28 C90 28 102 38 110 50 C118 38 130 28 148 28 C170 28 190 42 190 66 C190 92 172 134 110 176 Z"
            fill={RED}
            stroke={INK}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
        );

      case "flower":
        return (
          <g>
            <line x1="110" y1="98" x2="110" y2="180" stroke={DARK_GREEN} strokeWidth="8" strokeLinecap="round" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <circle
                key={deg}
                cx={110 + Math.cos((deg * Math.PI) / 180) * 28}
                cy={76 + Math.sin((deg * Math.PI) / 180) * 28}
                r="18"
                fill="#FFFFFF"
                stroke={INK}
                strokeWidth="4.5"
              />
            ))}
            <circle cx="110" cy="76" r="18" fill={GOLD} stroke={INK} strokeWidth="4.5" />
          </g>
        );

      case "plant-sprout":
        return (
          <g>
            <line x1="26" y1="130" x2="194" y2="130" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="110" y1="74" x2="110" y2="130" stroke={DARK_GREEN} strokeWidth="7" strokeLinecap="round" />
            <path d="M110 92 C74 86 64 56 88 46 C106 40 110 72 110 92 Z" fill={GREEN} stroke={INK} strokeWidth="4.5" />
            <path d="M110 80 C146 74 156 44 132 34 C114 28 110 60 110 80 Z" fill={GREEN} stroke={INK} strokeWidth="4.5" />
            <path d="M110 130 Q92 154 74 166 M110 130 Q128 156 144 168 M110 130 V174" fill="none" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
          </g>
        );

      case "magnet":
        return (
          <g transform="rotate(24 110 110)">
            <path d="M62 46 V118 C62 154 158 154 158 118 V46" fill="none" stroke={INK} strokeWidth="36" strokeLinecap="butt" />
            <path d="M62 46 V118 C62 154 158 154 158 118 V46" fill="none" stroke={RED} strokeWidth="26" strokeLinecap="butt" />
            <rect x="44" y="42" width="36" height="24" fill="#E2E8F0" stroke={INK} strokeWidth="4.5" />
            <rect x="140" y="42" width="36" height="24" fill="#E2E8F0" stroke={INK} strokeWidth="4.5" />
          </g>
        );

      case "shield-check":
        return (
          <g>
            <path
              d="M110 22 L176 46 V98 C176 144 142 172 110 190 C78 172 44 144 44 98 V46 L110 22 Z"
              fill={BLUE}
              stroke={INK}
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <path d="M78 104 L102 128 L146 80" fill="none" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      case "prohibited-stamp":
        return (
          <g>
            <circle cx="110" cy="110" r="68" fill="none" stroke={INK} strokeWidth="22" />
            <circle cx="110" cy="110" r="68" fill="none" stroke={RED} strokeWidth="14" />
            <line x1="62" y1="62" x2="158" y2="158" stroke={INK} strokeWidth="22" strokeLinecap="round" />
            <line x1="62" y1="62" x2="158" y2="158" stroke={RED} strokeWidth="14" strokeLinecap="round" />
          </g>
        );

      case "envelope":
        return (
          <g>
            <rect x="30" y="54" width="160" height="106" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
            <path d="M32 58 L110 116 L188 58" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          </g>
        );

      case "youtube-card":
      default:
        return (
          <g>
            <rect x="26" y="48" width="168" height="114" rx="26" fill={RED} stroke={INK} strokeWidth="5.5" />
            <polygon points="94,80 94,130 140,105" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
        );
    }
  };

  const renderOverlay = () => {
    if (!overlayBadge) return null;
    // Impact stamp slam animation over frames 5..14
    const stampT = Math.min(1, Math.max(0, (sceneFrame - 5) / 8));
    const stampScale = 1 + (1 - stampT) * 0.95;
    const stampOpacity = Math.min(1, Math.max(0, (sceneFrame - 4) / 5));

    if (overlayBadge === "prohibited") {
      return (
        <g
          opacity={stampOpacity}
          transform={`translate(110, 110) scale(${stampScale.toFixed(3)}) translate(-110, -110)`}
        >
          <circle cx="110" cy="110" r="62" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="18" />
          <circle cx="110" cy="110" r="62" fill="none" stroke={RED} strokeWidth="11" />
          <line x1="66" y1="66" x2="154" y2="154" stroke={INK} strokeWidth="18" strokeLinecap="round" />
          <line x1="66" y1="66" x2="154" y2="154" stroke={RED} strokeWidth="11" strokeLinecap="round" />
          <g transform="translate(110, 112) rotate(-11)">
            <rect x="-78" y="-22" width="156" height="44" rx="9" fill={RED} stroke={INK} strokeWidth="4.8" />
            <text x="0" y="8" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="950" letterSpacing="1.6">
              {overlayText ? overlayText.slice(0, 11) : "PROHIBIDO"}
            </text>
          </g>
        </g>
      );
    }
    if (overlayBadge === "cross") {
      return (
        <g
          opacity={stampOpacity}
          transform={`translate(110, 110) scale(${stampScale.toFixed(3)}) translate(-110, -110)`}
        >
          <line x1="46" y1="46" x2="174" y2="174" stroke={INK} strokeWidth="24" strokeLinecap="round" />
          <line x1="174" y1="46" x2="46" y2="174" stroke={INK} strokeWidth="24" strokeLinecap="round" />
          <line x1="46" y1="46" x2="174" y2="174" stroke={RED} strokeWidth="14" strokeLinecap="round" />
          <line x1="174" y1="46" x2="46" y2="174" stroke={RED} strokeWidth="14" strokeLinecap="round" />
        </g>
      );
    }
    if (overlayBadge === "check") {
      return (
        <g transform="translate(148, 138)">
          <circle cx="26" cy="26" r="24" fill={GREEN} stroke={INK} strokeWidth="4.5" />
          <path d="M14 26 L22 34 L38 17" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    }
    if (overlayBadge === "arrow-down") {
      return (
        <g transform="translate(148, 14)">
          <path d="M26 4 H44 V38 H58 L35 66 L12 38 H26 Z" fill={GREEN} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
        </g>
      );
    }
    if (overlayBadge === "arrow-up") {
      return (
        <g transform="translate(148, 14)">
          <path d="M35 4 L58 32 H44 V66 H26 V32 H12 Z" fill={RED} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
        </g>
      );
    }
    if (overlayBadge === "stamp-red" || overlayBadge === "stamp-green") {
      const bg = overlayBadge === "stamp-red" ? RED : DARK_GREEN;
      const text = overlayText || (overlayBadge === "stamp-red" ? "OFICIAL" : "PAGADAS");
      return (
        <g transform="translate(110, 152) rotate(-7)">
          <rect x="-78" y="-22" width="156" height="44" rx="8" fill={bg} stroke={INK} strokeWidth="4.5" />
          <text x="0" y="8" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="950" letterSpacing="1.5">
            {text.slice(0, 12)}
          </text>
        </g>
      );
    }
    return null;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      style={{
        overflow: "visible",
        filter: "drop-shadow(5px 7px 0px #111111)",
        flexShrink: 0,
      }}
    >
      {renderGraphic()}
      {renderOverlay()}
    </svg>
  );
};
