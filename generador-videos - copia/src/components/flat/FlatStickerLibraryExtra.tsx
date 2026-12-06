import React from "react";
import { FlatStickerKind } from "../../types/video";

const INK = "#111111";
const RED = "#E63926";
const GOLD = "#FACC15";
const BLUE = "#2563EB";
const SKY = "#38BDF8";
const GREEN = "#22C55E";
const DARK_GREEN = "#16A34A";
const PURPLE = "#9333EA";
const ORANGE = "#F97316";

export interface ExtraStickerParams {
  kind: FlatStickerKind;
  label?: string;
  sublabel?: string;
  color?: string;
  mood?: "alert" | "positive" | "neutral";
  sceneFrame: number;
}

function fitDynamicText(label: string | undefined, fallback: string): string {
  const txt = (label || fallback).trim().toUpperCase();
  return txt.slice(0, 12);
}

const RolePawn: React.FC<{
  role: "police" | "doctor";
  mood?: "alert" | "positive" | "neutral";
  sceneFrame: number;
}> = ({ role, mood = "neutral", sceneFrame }) => {
  const isPolice = role === "police";
  const shirt = isPolice ? "#1E3A8A" : "#FFFFFF";
  const alertBob = Math.sin(sceneFrame * 0.35) * 2.5;
  return (
    <g transform="translate(110, 128) scale(1.32)">
      <rect x="-24" y="-6" width="48" height="62" rx="22" fill={shirt} stroke={INK} strokeWidth="5" />
      {isPolice ? (
        <>
          <rect x="-12" y="8" width="12" height="12" rx="3" fill={GOLD} stroke={INK} strokeWidth="2.5" />
          <path d="M-24 30 H24" stroke={INK} strokeWidth="6" />
        </>
      ) : (
        <>
          <path d="M-12 6 C-12 24 12 24 12 6" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="0" cy="24" r="5" fill="#94A3B8" stroke={INK} strokeWidth="2.5" />
          <rect x="6" y="4" width="12" height="12" rx="2" fill={RED} stroke={INK} strokeWidth="2" />
        </>
      )}
      <circle cx="0" cy="-28" r="22" fill="#F3C39D" stroke={INK} strokeWidth="5" />
      {isPolice ? (
        <g>
          <path d="M-24 -42 H24 L18 -58 H-18 Z" fill="#1E3A8A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <rect x="-26" y="-42" width="52" height="7" rx="3" fill={INK} />
          <circle cx="0" cy="-50" r="4.5" fill={GOLD} stroke={INK} strokeWidth="2" />
        </g>
      ) : (
        <g>
          <path d="M-20 -36 C-12 -52 12 -52 20 -36" fill="#27272A" stroke={INK} strokeWidth="3.5" />
          <circle cx="0" cy="-42" r="8" fill="#E2E8F0" stroke={INK} strokeWidth="3" />
          <circle cx="0" cy="-42" r="3" fill={SKY} />
        </g>
      )}
      <circle cx="-8" cy="-28" r="3.2" fill={INK} />
      <circle cx="8" cy="-28" r="3.2" fill={INK} />
      {mood === "alert" ? (
        <>
          <ellipse cx="0" cy="-17" rx="5" ry="6" fill="#7F1D1D" stroke={INK} strokeWidth="3" />
          <g transform={`translate(28, ${-52 + alertBob})`}>
            <circle cx="0" cy="0" r="11" fill={RED} stroke={INK} strokeWidth="3" />
            <rect x="-2" y="-6" width="4" height="7" rx="2" fill="#FFFFFF" />
            <circle cx="0" cy="4.5" r="2" fill="#FFFFFF" />
          </g>
        </>
      ) : mood === "positive" ? (
        <path d="M-10 -20 Q0 -10 10 -20 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
      ) : (
        <path d="M-9 -19 Q0 -13 9 -19" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      )}
    </g>
  );
};

export function renderExtraFlatSticker({
  kind,
  label,
  sublabel,
  color,
  mood = "neutral",
  sceneFrame,
}: ExtraStickerParams): React.ReactNode | null {
  switch (kind) {
    // === DYNAMIC TEXT DOCUMENTS, ENVELOPES & PAPERS ===
    case "contract-paper": {
      const header = fitDynamicText(label, "CONTRATO");
      return (
        <g>
          <rect x="38" y="20" width="144" height="176" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <rect x="38" y="20" width="144" height="44" rx="12" fill={color || "#1E293B"} stroke={INK} strokeWidth="5" />
          <text x="110" y="49" textAnchor="middle" fill="#FFFFFF" fontSize={header.length > 9 ? "16" : "20"} fontWeight="950">
            {header}
          </text>
          <line x1="60" y1="84" x2="160" y2="84" stroke="#94A3B8" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="60" y1="106" x2="152" y2="106" stroke="#CBD5E1" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="60" y1="128" x2="136" y2="128" stroke="#CBD5E1" strokeWidth="6.5" strokeLinecap="round" />
          {/* Signature squiggle + seal */}
          <path d="M58 164 Q74 148 86 164 T114 158 T130 166" fill="none" stroke={BLUE} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="152" cy="162" r="16" fill={RED} stroke={INK} strokeWidth="3.5" />
          <path d="M145 162 L150 167 L160 156" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    }

    case "wax-envelope": {
      const tag = fitDynamicText(label, "SECRETO");
      return (
        <g>
          <rect x="22" y="54" width="176" height="114" rx="14" fill="#FEF3C7" stroke={INK} strokeWidth="5" />
          <path d="M24 58 L110 122 L196 58" fill="#FDE68A" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <rect x="52" y="34" width="116" height="30" rx="8" fill={color || RED} stroke={INK} strokeWidth="4" />
          <text x="110" y="55" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="950">
            {tag}
          </text>
          {/* Red wax seal */}
          <circle cx="110" cy="122" r="22" fill={RED} stroke={INK} strokeWidth="4.5" />
          <circle cx="110" cy="122" r="13" fill="#B91C1C" stroke="#FCA5A5" strokeWidth="2.5" />
        </g>
      );
    }

    case "case-folder": {
      const tab = fitDynamicText(label, "EXPEDIENTE");
      return (
        <g>
          <path d="M24 46 H96 L110 64 H196 V176 H24 Z" fill="#F59E0B" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <rect x="38" y="72" width="144" height="34" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <text x="110" y="95" textAnchor="middle" fill={INK} fontSize={tab.length > 9 ? "16" : "19"} fontWeight="950">
            {tab}
          </text>
          <rect x="24" y="98" width="172" height="78" rx="12" fill={GOLD} stroke={INK} strokeWidth="5" />
          <rect x="64" y="124" width="92" height="26" rx="6" fill={color || RED} stroke={INK} strokeWidth="3.5" />
          <text x="110" y="143" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="950">
            {fitDynamicText(sublabel, "OFICIAL")}
          </text>
        </g>
      );
    }

    case "sticky-note": {
      const note = fitDynamicText(label, "NOTA CLAVE");
      return (
        <g transform="rotate(-3 110 110)">
          <path d="M34 32 H186 V154 L154 186 H34 Z" fill={GOLD} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <polygon points="154,154 186,154 154,186" fill="#D97706" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <rect x="92" y="20" width="36" height="22" rx="6" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="110" y="88" textAnchor="middle" fill={INK} fontSize={note.length > 8 ? "20" : "24"} fontWeight="950">
            {note}
          </text>
          <line x1="56" y1="112" x2="164" y2="112" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="56" y1="134" x2="138" y2="134" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    }

    case "receipt-ticket": {
      const tag = fitDynamicText(label, "FACTURA");
      return (
        <g>
          <path
            d="M46 24 H174 V188 L158 176 L142 188 L126 176 L110 188 L94 176 L78 188 L62 176 L46 188 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <rect x="60" y="38" width="100" height="30" rx="7" fill={color || RED} stroke={INK} strokeWidth="3.5" />
          <text x="110" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="950">
            {tag}
          </text>
          <line x1="64" y1="88" x2="156" y2="88" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <line x1="64" y1="110" x2="146" y2="110" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <line x1="64" y1="132" x2="156" y2="132" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <text x="110" y="162" textAnchor="middle" fill={INK} fontSize="22" fontWeight="950">
            {fitDynamicText(sublabel, "TOTAL €")}
          </text>
        </g>
      );
    }

    case "diploma-scroll": {
      const tag = fitDynamicText(label, "OFICIAL");
      return (
        <g>
          <rect x="28" y="42" width="164" height="122" rx="14" fill="#FEF3C7" stroke={INK} strokeWidth="5" />
          <rect x="44" y="56" width="132" height="94" rx="8" fill="none" stroke="#B45309" strokeWidth="3.5" strokeDasharray="8 5" />
          <text x="110" y="92" textAnchor="middle" fill={INK} fontSize="22" fontWeight="950">
            {tag}
          </text>
          <line x1="64" y1="112" x2="156" y2="112" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
          <circle cx="152" cy="146" r="22" fill={RED} stroke={INK} strokeWidth="4.5" />
          <polygon points="142,164 134,196 152,184 170,196 162,164" fill={GOLD} stroke={INK} strokeWidth="4" />
        </g>
      );
    }

    // === TECH & AI ===
    case "smartphone":
      return (
        <g>
          <rect x="58" y="20" width="104" height="180" rx="22" fill="#1E293B" stroke={INK} strokeWidth="5.5" />
          <rect x="68" y="36" width="84" height="136" rx="12" fill={SKY} stroke={INK} strokeWidth="4" />
          <rect x="92" y="26" width="36" height="6" rx="3" fill="#475569" />
          <rect x="78" y="54" width="64" height="28" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
          <rect x="78" y="92" width="64" height="28" rx="8" fill={GOLD} stroke={INK} strokeWidth="3.5" />
          <circle cx="110" cy="184" r="7" fill="#94A3B8" />
        </g>
      );

    case "laptop":
      return (
        <g>
          <rect x="38" y="42" width="144" height="96" rx="12" fill="#1E293B" stroke={INK} strokeWidth="5" />
          <rect x="48" y="52" width="124" height="76" rx="6" fill={SKY} stroke={INK} strokeWidth="3.5" />
          <path d="M68 106 L94 84 L116 96 L148 68" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          <polygon points="18,144 202,144 186,168 34,168" fill="#CBD5E1" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        </g>
      );

    case "microchip":
      return (
        <g>
          {[66, 94, 126, 154].map((p) => (
            <g key={p}>
              <line x1={p} y1="24" x2={p} y2="196" stroke={GOLD} strokeWidth="7" strokeLinecap="round" />
              <line x1="24" y1={p} x2="196" y2={p} stroke={GOLD} strokeWidth="7" strokeLinecap="round" />
            </g>
          ))}
          <rect x="48" y="48" width="124" height="124" rx="18" fill="#1E293B" stroke={INK} strokeWidth="5.5" />
          <rect x="70" y="70" width="80" height="80" rx="10" fill={PURPLE} stroke={INK} strokeWidth="4" />
          <text x="110" y="121" textAnchor="middle" fill="#FFFFFF" fontSize="32" fontWeight="950">
            IA
          </text>
        </g>
      );

    case "robot":
      return (
        <g>
          <line x1="110" y1="22" x2="110" y2="48" stroke={INK} strokeWidth="5" />
          <circle cx="110" cy="20" r="9" fill={RED} stroke={INK} strokeWidth="4" />
          <rect x="48" y="48" width="124" height="92" rx="22" fill="#E2E8F0" stroke={INK} strokeWidth="5.5" />
          <rect x="64" y="68" width="92" height="34" rx="12" fill="#0F172A" stroke={INK} strokeWidth="4" />
          <circle cx="88" cy="85" r="9" fill={SKY} />
          <circle cx="132" cy="85" r="9" fill={SKY} />
          <rect x="78" y="114" width="64" height="12" rx="6" fill="#475569" stroke={INK} strokeWidth="3" />
          <rect x="68" y="146" width="84" height="44" rx="14" fill={BLUE} stroke={INK} strokeWidth="5" />
        </g>
      );

    case "satellite":
      return (
        <g transform="rotate(-22 110 110)">
          <rect x="20" y="84" width="54" height="52" rx="6" fill={BLUE} stroke={INK} strokeWidth="4.5" />
          <rect x="146" y="84" width="54" height="52" rx="6" fill={BLUE} stroke={INK} strokeWidth="4.5" />
          <rect x="82" y="72" width="56" height="76" rx="10" fill={GOLD} stroke={INK} strokeWidth="5" />
          <path d="M96 150 Q110 174 124 150" fill="#CBD5E1" stroke={INK} strokeWidth="4.5" />
          <path d="M88 180 Q110 194 132 180" fill="none" stroke={SKY} strokeWidth="5" strokeLinecap="round" />
        </g>
      );

    case "wifi-signal":
      return (
        <g>
          <path d="M28 84 Q110 14 192 84" fill="none" stroke={INK} strokeWidth="18" strokeLinecap="round" />
          <path d="M28 84 Q110 14 192 84" fill="none" stroke={BLUE} strokeWidth="10" strokeLinecap="round" />
          <path d="M56 116 Q110 66 164 116" fill="none" stroke={INK} strokeWidth="18" strokeLinecap="round" />
          <path d="M56 116 Q110 66 164 116" fill="none" stroke={SKY} strokeWidth="10" strokeLinecap="round" />
          <circle cx="110" cy="158" r="18" fill={BLUE} stroke={INK} strokeWidth="5" />
        </g>
      );

    case "rocket":
      return (
        <g transform={`rotate(24 110 110) translate(0, ${Math.sin(sceneFrame * 0.25) * 4})`}>
          <polygon points="74,132 48,162 78,154" fill={RED} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <polygon points="146,132 172,162 142,154" fill={RED} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M110 20 C142 54 146 106 134 148 H86 C74 106 78 54 110 20 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <circle cx="110" cy="84" r="18" fill={SKY} stroke={INK} strokeWidth="4.5" />
          <polygon points="94,152 126,152 110,194" fill={GOLD} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      );

    case "battery-bolt":
      return (
        <g>
          <rect x="92" y="22" width="36" height="16" rx="5" fill="#94A3B8" stroke={INK} strokeWidth="4.5" />
          <rect x="64" y="38" width="92" height="154" rx="16" fill="#FFFFFF" stroke={INK} strokeWidth="5.5" />
          <rect x="74" y="76" width="72" height="106" rx="10" fill={GREEN} stroke={INK} strokeWidth="4" />
          <polygon points="118,86 92,126 112,126 102,166 132,120 112,120" fill={GOLD} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      );

    // === ECONOMY & CONSUMPTION ===
    case "credit-card":
      return (
        <g>
          <rect x="20" y="54" width="180" height="114" rx="16" fill={BLUE} stroke={INK} strokeWidth="5.5" />
          <rect x="20" y="78" width="180" height="24" fill="#0F172A" />
          <rect x="38" y="116" width="38" height="28" rx="6" fill={GOLD} stroke={INK} strokeWidth="3.5" />
          <line x1="92" y1="136" x2="176" y2="136" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
        </g>
      );

    case "gold-bars":
      return (
        <g>
          <polygon points="44,116 74,82 146,82 176,116" fill={GOLD} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <polygon points="22,166 48,124 106,124 126,166" fill="#FDE047" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <polygon points="94,166 114,124 172,124 198,166" fill={GOLD} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        </g>
      );

    case "stock-candles":
      return (
        <g>
          <rect x="22" y="28" width="176" height="160" rx="18" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <line x1="60" y1="54" x2="60" y2="162" stroke={INK} strokeWidth="5" />
          <rect x="48" y="76" width="24" height="62" rx="5" fill={GREEN} stroke={INK} strokeWidth="4" />
          <line x1="110" y1="48" x2="110" y2="154" stroke={INK} strokeWidth="5" />
          <rect x="98" y="64" width="24" height="48" rx="5" fill={RED} stroke={INK} strokeWidth="4" />
          <line x1="160" y1="40" x2="160" y2="146" stroke={INK} strokeWidth="5" />
          <rect x="148" y="54" width="24" height="68" rx="5" fill={GREEN} stroke={INK} strokeWidth="4" />
        </g>
      );

    case "money-bag":
      return (
        <g>
          <path d="M84 36 L136 36 L124 64 H96 Z" fill="#D97706" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M96 64 C54 74 42 122 52 162 C62 186 158 186 168 162 C178 122 166 74 124 64 Z" fill="#F59E0B" stroke={INK} strokeWidth="5.5" />
          <rect x="88" y="58" width="44" height="12" rx="6" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="110" y="142" textAnchor="middle" fill="#FFFFFF" fontSize="56" fontWeight="950" stroke={INK} strokeWidth="2.5">
            €
          </text>
        </g>
      );

    // === SOCIETY, HEALTH & JUSTICE ===
    case "ambulance":
      return (
        <g>
          <rect x="24" y="62" width="132" height="84" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <path d="M156 84 H184 L198 112 V146 H156 Z" fill="#E2E8F0" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <rect x="86" y="46" width="24" height="16" rx="5" fill={RED} stroke={INK} strokeWidth="4" />
          <rect x="78" y="84" width="14" height="36" rx="2" fill={RED} />
          <rect x="67" y="95" width="36" height="14" rx="2" fill={RED} />
          <circle cx="62" cy="148" r="20" fill="#334155" stroke={INK} strokeWidth="5" />
          <circle cx="164" cy="148" r="20" fill="#334155" stroke={INK} strokeWidth="5" />
        </g>
      );

    case "pill-capsule":
      return (
        <g transform="rotate(-35 110 110)">
          <rect x="42" y="76" width="136" height="68" rx="34" fill="#FFFFFF" stroke={INK} strokeWidth="5.5" />
          <path d="M42 110 A34 34 0 0 1 76 76 H110 V144 H76 A34 34 0 0 1 42 110 Z" fill={RED} stroke={INK} strokeWidth="5" />
        </g>
      );

    case "justice-scale":
      return (
        <g>
          <rect x="66" y="170" width="88" height="16" rx="7" fill="#92400E" stroke={INK} strokeWidth="4.5" />
          <line x1="110" y1="36" x2="110" y2="170" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <line x1="40" y1="62" x2="180" y2="62" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M40 62 L24 114 H56 Z" fill="none" stroke={INK} strokeWidth="4" />
          <path d="M20 114 Q40 136 60 114 Z" fill={GOLD} stroke={INK} strokeWidth="4.5" />
          <path d="M180 62 L164 114 H196 Z" fill="none" stroke={INK} strokeWidth="4" />
          <path d="M160 114 Q180 136 200 114 Z" fill={GOLD} stroke={INK} strokeWidth="4.5" />
        </g>
      );

    case "grad-cap":
      return (
        <g>
          <polygon points="110,44 196,86 110,126 24,86" fill="#1E293B" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d="M62 104 V148 C62 168 158 168 158 148 V104" fill="#334155" stroke={INK} strokeWidth="5" />
          <line x1="184" y1="90" x2="184" y2="146" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
          <circle cx="184" cy="150" r="9" fill={GOLD} stroke={INK} strokeWidth="3.5" />
        </g>
      );

    case "microphone":
      return (
        <g>
          <rect x="76" y="28" width="68" height="96" rx="34" fill="#94A3B8" stroke={INK} strokeWidth="5.5" />
          <path d="M56 102 C56 146 164 146 164 102" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <line x1="110" y1="138" x2="110" y2="182" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <line x1="74" y1="182" x2="146" y2="182" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        </g>
      );

    case "newspaper":
      return (
        <g>
          <rect x="26" y="34" width="168" height="148" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <rect x="42" y="48" width="136" height="32" rx="6" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="110" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="950">
            {fitDynamicText(label, "ÚLTIMA HORA")}
          </text>
          <rect x="42" y="92" width="58" height="68" rx="8" fill={SKY} stroke={INK} strokeWidth="4" />
          <line x1="112" y1="100" x2="176" y2="100" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <line x1="112" y1="122" x2="176" y2="122" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <line x1="112" y1="144" x2="160" y2="144" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
        </g>
      );

    // === TRANSPORT & WORLD ===
    case "train":
      return (
        <g>
          <rect x="48" y="32" width="124" height="122" rx="22" fill={RED} stroke={INK} strokeWidth="5.5" />
          <rect x="64" y="52" width="92" height="44" rx="10" fill={SKY} stroke={INK} strokeWidth="4" />
          <circle cx="74" cy="126" r="10" fill={GOLD} stroke={INK} strokeWidth="3.5" />
          <circle cx="146" cy="126" r="10" fill={GOLD} stroke={INK} strokeWidth="3.5" />
          <line x1="68" y1="154" x2="46" y2="188" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <line x1="152" y1="154" x2="174" y2="188" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        </g>
      );

    case "globe":
      return (
        <g>
          <circle cx="110" cy="110" r="76" fill={SKY} stroke={INK} strokeWidth="5.5" />
          <path d="M58 84 Q88 54 114 78 T166 70 Q174 114 146 138 T74 148 Z" fill={GREEN} stroke={INK} strokeWidth="4" />
          <ellipse cx="110" cy="110" rx="34" ry="76" fill="none" stroke={INK} strokeWidth="3" strokeOpacity="0.4" />
          <line x1="34" y1="110" x2="186" y2="110" stroke={INK} strokeWidth="3" strokeOpacity="0.4" />
        </g>
      );

    case "flag-eu":
      return (
        <g>
          <rect x="24" y="48" width="172" height="118" rx="14" fill="#003399" stroke={INK} strokeWidth="5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <circle
              key={deg}
              cx={110 + Math.cos((deg * Math.PI) / 180) * 34}
              cy={107 + Math.sin((deg * Math.PI) / 180) * 34}
              r="5.5"
              fill={GOLD}
            />
          ))}
        </g>
      );

    case "flag-us":
      return (
        <g>
          <rect x="24" y="48" width="172" height="118" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          {[0, 2, 4, 6].map((i) => (
            <rect key={i} x="27" y={52 + i * 16} width="166" height="10" fill={RED} />
          ))}
          <rect x="24" y="48" width="84" height="62" rx="8" fill="#1E3A8A" stroke={INK} strokeWidth="4" />
        </g>
      );

    case "traffic-sign":
      return (
        <g>
          <line x1="110" y1="140" x2="110" y2="194" stroke="#64748B" strokeWidth="10" strokeLinecap="round" />
          <polygon points="110,24 188,150 32,150" fill={GOLD} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <rect x="104" y="64" width="12" height="46" rx="6" fill={INK} />
          <circle cx="110" cy="128" r="8" fill={INK} />
        </g>
      );

    // === UI & SPECIALIZED PAWNS ===
    case "pawn-police":
      return <RolePawn role="police" mood={mood} sceneFrame={sceneFrame} />;

    case "pawn-doctor":
      return <RolePawn role="doctor" mood={mood} sceneFrame={sceneFrame} />;

    case "comment-box":
      return (
        <g>
          <path d="M24 44 H196 V146 H112 L74 178 V146 H24 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <text x="110" y="90" textAnchor="middle" fill={ORANGE} fontSize="22" fontWeight="950">
            {fitDynamicText(label, "¿QUÉ OPINAS?")}
          </text>
          <line x1="48" y1="116" x2="172" y2="116" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        </g>
      );

    case "subscribe-button":
      return (
        <g>
          <rect x="18" y="70" width="184" height="78" rx="20" fill={RED} stroke={INK} strokeWidth="5.5" />
          <text x="110" y="118" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="950">
            {fitDynamicText(label, "SUSCRÍBETE")}
          </text>
        </g>
      );

    default:
      return null;
  }
}
