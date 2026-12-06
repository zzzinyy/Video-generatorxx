import React from "react";
import {
  CartoonBackground,
  CartoonCrowdShoutout,
  CartoonExpression,
  CartoonInteractivePropType,
  CartoonOutfit,
  CartoonPose,
  CartoonPropItem,
  CartoonSecondaryActor,
} from "../../types/video";

const SW = 4.5;
const INK = "#111111";

type GazeTarget = "left" | "right" | "up" | "center";

/* ============================================================================
 * 1. ARTICULATED CHARACTER HEAD & FACE (BREATHING, LIPSYNC, DIRECTED GAZE)
 * ============================================================================ */
const CharacterHead: React.FC<{
  cx: number;
  cy: number;
  hairColor: string;
  hairStyle: "spiky" | "short_fade" | "grandma_curls" | "bald_sides" | "cap";
  skinColor?: string;
  expression: CartoonExpression;
  bruisedEye?: boolean;
  hasMustache?: boolean;
  hasGlasses?: boolean;
  hasAcne?: boolean;
  isSpeaking?: boolean;
  gazeTarget?: GazeTarget;
  showAnimatedSweat?: boolean;
  frame: number;
}> = ({
  cx,
  cy,
  hairColor,
  hairStyle,
  skinColor = "#F5CBA7",
  expression,
  bruisedEye = false,
  hasMustache = false,
  hasGlasses = false,
  hasAcne = false,
  isSpeaking = false,
  gazeTarget = "center",
  showAnimatedSweat = false,
  frame,
}) => {
  const baseGazeX =
    gazeTarget === "right" ? 6.5 : gazeTarget === "left" ? -6.5 : Math.sin(frame * 0.05) * 1.8;
  const baseGazeY =
    gazeTarget === "up"
      ? -5.5
      : expression === "sad" || expression === "tired"
      ? 4.5
      : Math.cos(frame * 0.04) * 1.2;

  const blinkPhase = frame % 95;
  const isBlinking = blinkPhase >= 90 && blinkPhase <= 93 && expression !== "shocked";

  const speechWave = isSpeaking
    ? Math.max(0.15, Math.abs(Math.sin(frame * 0.62) * 0.7 + Math.sin(frame * 1.35) * 0.3))
    : 0;
  const talkRy = speechWave * 13 + 3;

  const leftBrowRot =
    expression === "angry" || expression === "determined"
      ? 16
      : expression === "sad" || expression === "crying"
      ? -18
      : 0;
  const rightBrowRot = -leftBrowRot;

  const headBreathY = Math.sin(frame * 0.12 - 0.55) * 2.6;
  const sweatOffsetY = (frame * 1.4) % 28;
  const sweatOpacity = 1 - sweatOffsetY / 28;

  return (
    <g transform={`translate(${cx}, ${cy + headBreathY})`}>
      <circle cx="-86" cy="4" r="17" fill={skinColor} stroke={INK} strokeWidth={SW} />
      <path d="M -90 -2 q 6 6 0 12" fill="none" stroke={INK} strokeWidth="3" />
      <circle cx="86" cy="4" r="17" fill={skinColor} stroke={INK} strokeWidth={SW} />
      <path d="M 90 -2 q -6 6 0 12" fill="none" stroke={INK} strokeWidth="3" />

      <ellipse
        cx="0"
        cy="0"
        rx="86"
        ry="82"
        fill={expression === "sick_green" ? "#A3E635" : skinColor}
        stroke={INK}
        strokeWidth={SW}
      />

      {hairStyle === "spiky" && (
        <path
          d="M -82 -26 L -88 -58 L -64 -52 L -56 -88 L -30 -66 L -12 -98 L 12 -68 L 36 -94 L 54 -62 L 78 -72 L 82 -26 Q 40 -46 0 -44 Q -40 -46 -82 -26 Z"
          fill={hairColor}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      )}
      {hairStyle === "short_fade" && (
        <g>
          <path
            d="M -78 -30 L -68 -74 L -38 -62 L -16 -86 L 14 -64 L 40 -82 L 70 -54 L 78 -30 Q 0 -48 -78 -30 Z"
            fill={hairColor}
            stroke={INK}
            strokeWidth={SW}
            strokeLinejoin="round"
          />
          <path
            d="M -46 -64 L -26 -44 M -8 -74 L 10 -46 M 32 -70 L 48 -44"
            stroke="#FACC15"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      )}
      {hairStyle === "grandma_curls" && (
        <g>
          {[-70, -45, -18, 12, 42, 68].map((hx, i) => (
            <circle
              key={hx}
              cx={hx}
              cy={-66 - (i % 2) * 10}
              r="24"
              fill="#D1D5DB"
              stroke={INK}
              strokeWidth={SW}
            />
          ))}
          <rect x="-56" y="-88" width="26" height="16" rx="6" fill="#F472B6" stroke={INK} strokeWidth="3.5" />
          <rect x="28" y="-88" width="26" height="16" rx="6" fill="#F472B6" stroke={INK} strokeWidth="3.5" />
        </g>
      )}
      {hairStyle === "bald_sides" && (
        <g>
          <path d="M -82 -28 Q -64 -76 0 -76 Q 64 -76 82 -28 Q 42 -48 -42 -48 Z" fill="#9CA3AF" stroke={INK} strokeWidth={SW} />
          <path d="M -76 -36 Q -10 -126 78 -68 L 62 -34 Z" fill="#10B981" stroke={INK} strokeWidth={SW} />
          <rect x="-80" y="-44" width="152" height="18" rx="9" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <circle cx="78" cy="-68" r="14" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        </g>
      )}
      {hairStyle === "cap" && (
        <g>
          <path d="M -82 -34 Q 0 -104 82 -34 Z" fill="#1E3A8A" stroke={INK} strokeWidth={SW} />
          <rect x="-88" y="-40" width="176" height="18" rx="9" fill="#1E40AF" stroke={INK} strokeWidth={SW} />
          <circle cx="0" cy="-64" r="11" fill="#FACC15" stroke={INK} strokeWidth="3" />
        </g>
      )}

      {hasAcne && (
        <g fill="#DC2626" opacity={0.75}>
          <circle cx="-54" cy="22" r="3" />
          <circle cx="-44" cy="30" r="2.5" />
          <circle cx="52" cy="20" r="3" />
          <circle cx="44" cy="31" r="2.5" />
        </g>
      )}

      {(bruisedEye || expression === "bruised_eye") && (
        <g>
          <ellipse cx="-30" cy="-8" rx="32" ry="28" fill="#581C87" opacity={0.88} stroke={INK} strokeWidth="3.5" />
          <ellipse cx="-30" cy="-8" rx="25" ry="22" fill="#7E22CE" opacity={0.7} />
        </g>
      )}

      {expression === "tired" && (
        <g fill="none" stroke="#78350F" strokeWidth="3.5" opacity={0.62}>
          <path d="M -46 14 q 16 9 32 0" />
          <path d="M 14 14 q 16 9 32 0" />
        </g>
      )}

      {expression === "angry" && (
        <g stroke="#EF4444" strokeWidth="4.5" strokeLinecap="round" fill="none" transform="translate(46, -42)">
          <path d="M -8 -8 L -2 -2 L -8 4 M 8 -8 L 2 -2 L 8 4 M -2 -10 L 2 -10" />
        </g>
      )}

      {[-30, 30].map((ex, i) => (
        <g key={ex}>
          {isBlinking ? (
            <path d={`M ${ex - 20} -8 Q ${ex} -2 ${ex + 20} -8`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          ) : (
            <>
              <circle cx={ex} cy="-8" r="21" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
              {expression === "tired" && (
                <path
                  d={`M ${ex - 20} -10 Q ${ex} -24 ${ex + 20} -10 L ${ex + 20} -14 Q ${ex} -32 ${ex - 20} -14 Z`}
                  fill={skinColor}
                  stroke={INK}
                  strokeWidth="3.5"
                />
              )}
              <circle cx={ex + baseGazeX} cy={-8 + baseGazeY} r="8" fill={INK} />
              <circle cx={ex + baseGazeX - 2.8} cy={-10.5 + baseGazeY} r="3.1" fill="#FFFFFF" />
              <circle cx={ex + baseGazeX + 2.2} cy={-6 + baseGazeY} r="1.3" fill="#FFFFFF" opacity={0.8} />
            </>
          )}
          {expression === "crying" && (
            <rect x={ex - 8} y="14" width="16" height="30" rx="8" fill="#38BDF8" stroke={INK} strokeWidth="3" />
          )}
          {i === 0 && hasGlasses && (
            <g fill="none" stroke={INK} strokeWidth="4">
              <circle cx="-30" cy="-8" r="26" />
              <circle cx="30" cy="-8" r="26" />
              <line x1="-4" y1="-8" x2="4" y2="-8" />
            </g>
          )}
        </g>
      ))}

      <g transform={`translate(-30, -37) rotate(${leftBrowRot})`}>
        <rect x="-22" y="-5" width="44" height="9" rx="4.5" fill={hairStyle === "bald_sides" ? "#E5E7EB" : hairColor} stroke={INK} strokeWidth="3" />
      </g>
      <g transform={`translate(30, -37) rotate(${rightBrowRot})`}>
        <rect x="-22" y="-5" width="44" height="9" rx="4.5" fill={hairStyle === "bald_sides" ? "#E5E7EB" : hairColor} stroke={INK} strokeWidth="3" />
      </g>

      <path d="M -3 6 Q 6 16 -2 20" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />

      {hasMustache && (
        <path
          d="M -30 28 Q 0 18 30 28 Q 18 39 0 33 Q -18 39 -30 28 Z"
          fill="#E5E7EB"
          stroke={INK}
          strokeWidth="3.5"
        />
      )}

      {expression === "shocked" ? (
        <ellipse cx="0" cy="44" rx="16" ry={16 + (isSpeaking ? speechWave * 6 : 0)} fill="#7F1D1D" stroke={INK} strokeWidth={SW} />
      ) : isSpeaking ? (
        <g>
          <ellipse cx="0" cy="42" rx="19" ry={talkRy} fill="#7F1D1D" stroke={INK} strokeWidth="4" />
          <path d="M -11 36 L 11 36" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : expression === "angry" ? (
        <rect x="-24" y="34" width="48" height="18" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
      ) : expression === "sad" || expression === "crying" ? (
        <path d="M -22 48 Q 0 32 22 48" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      ) : (
        <path d="M -20 40 Q 0 50 20 40" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      )}

      {showAnimatedSweat && (
        <g transform={`translate(90, ${-34 + sweatOffsetY})`} opacity={sweatOpacity}>
          <path d="M 0 -16 Q 13 4 0 14 Q -13 4 0 -16 Z" fill="#38BDF8" stroke={INK} strokeWidth="3" />
        </g>
      )}
    </g>
  );
};

function skinColorFill(expression: CartoonExpression) {
  return expression === "sick_green" ? "#A3E635" : "#F5CBA7";
}

/* ============================================================================
 * 2. FULL PROTAGONIST (IDLE BREATHING, GESTURING ARMS, CONTACT SHADOWS)
 * ============================================================================ */
const ProtagonistFull: React.FC<{
  pose: CartoonPose;
  expression: CartoonExpression;
  outfit: CartoonOutfit;
  props: CartoonPropItem[];
  bruisedEye?: boolean;
  jerseyColor: string;
  jerseyNumber: string;
  isSpeaking: boolean;
  gazeTarget: GazeTarget;
  frame: number;
  cxOverride?: number;
}> = ({
  pose,
  expression,
  outfit,
  props,
  bruisedEye,
  jerseyColor,
  jerseyNumber,
  isSpeaking,
  gazeTarget,
  frame,
  cxOverride,
}) => {
  const idleBreathY = Math.sin(frame * 0.12) * 3;
  const speakLeftArmRot = isSpeaking ? Math.sin(frame * 0.28) * 16 - 10 : Math.sin(frame * 0.08) * 2;
  const speakRightArmRot = isSpeaking ? -Math.sin(frame * 0.28 + 0.7) * 16 + 10 : -Math.sin(frame * 0.08) * 2;
  const showSweat =
    props.includes("sweat_drops") || expression === "tired" || expression === "shocked";

  const shirtFill =
    outfit === "pajamas"
      ? "#93C5FD"
      : outfit === "bad_boy_jacket"
      ? "#1E293B"
      : jerseyColor || "#84cc16";
  const shortsFill = outfit === "pajamas" ? "#93C5FD" : "#111827";

  if (pose === "sleeping_bed") {
    return (
      <g transform="translate(500, 1270)">
        <ellipse cx="0" cy="242" rx="360" ry="26" fill="rgba(0,0,0,0.28)" />
        <rect x="-410" y="-80" width="52" height="320" rx="12" fill="#78350F" stroke={INK} strokeWidth={SW} />
        <rect x="-360" y="30" width="700" height="210" rx="18" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <ellipse cx="-260" cy="18" rx="95" ry="44" fill="#F8FAFC" stroke={INK} strokeWidth={SW} />
        <g transform={`translate(-230, ${-10 + idleBreathY * 0.5}) rotate(-84)`}>
          <CharacterHead
            cx={0}
            cy={0}
            hairColor="#5A2D0C"
            hairStyle="spiky"
            expression={expression}
            bruisedEye={bruisedEye}
            hasAcne
            isSpeaking={isSpeaking}
            gazeTarget={gazeTarget}
            showAnimatedSweat={showSweat}
            frame={frame}
          />
        </g>
        <rect
          x="-120"
          y={-20 + idleBreathY * 0.4}
          width="470"
          height="250"
          rx="28"
          fill="#16A34A"
          stroke={INK}
          strokeWidth={SW}
        />
        {[0, 120, 250].map((dx, i) => (
          <circle key={dx} cx={dx - 20} cy={80 + (i % 2) * 55} r="24" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
        ))}
        {expression === "tired" && (
          <text
            x="-210"
            y={-125 + Math.sin(frame * 0.15) * 12}
            fill="#94A3B8"
            fontSize="54"
            fontWeight="950"
            stroke={INK}
            strokeWidth="2.5"
          >
            Zzz
          </text>
        )}
      </g>
    );
  }

  if (pose === "knocked_out_ground") {
    const starAngle = frame * 0.15;
    return (
      <g transform="translate(540, 1360)">
        <ellipse cx="0" cy="68" rx="285" ry="34" fill="rgba(0,0,0,0.28)" />
        <g transform="rotate(86)">
          <rect x="-40" y="95" width="34" height="120" rx="14" fill="#F5CBA7" stroke={INK} strokeWidth={SW} />
          <rect x="6" y="95" width="34" height="120" rx="14" fill="#F5CBA7" stroke={INK} strokeWidth={SW} />
          <rect x="-46" y="205" width="46" height="32" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <rect x="2" y="205" width="46" height="32" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <rect x="-58" y="34" width="116" height="72" rx="18" fill={shortsFill} stroke={INK} strokeWidth={SW} />
          <rect x="-74" y="-82" width="148" height="126" rx="34" fill={shirtFill} stroke={INK} strokeWidth={SW} />
          {outfit === "jersey" && (
            <text x="0" y="2" textAnchor="middle" fill={INK} fontSize="48" fontWeight="950">
              {jerseyNumber}
            </text>
          )}
          <CharacterHead
            cx={0}
            cy={-160}
            hairColor="#5A2D0C"
            hairStyle="spiky"
            expression="shocked"
            bruisedEye={bruisedEye}
            hasAcne
            isSpeaking={isSpeaking}
            gazeTarget={gazeTarget}
            showAnimatedSweat={showSweat}
            frame={frame}
          />
        </g>
        {[0, 1, 2].map((i) => {
          const a = starAngle + i * ((Math.PI * 2) / 3);
          return (
            <text key={i} x={195 + Math.cos(a) * 56} y={-75 + Math.sin(a) * 24} fontSize="42">
              ⭐
            </text>
          );
        })}
      </g>
    );
  }

  if (pose === "riding_bike") {
    return (
      <g transform={`translate(540, ${1220 + Math.sin(frame * 0.4) * 5})`}>
        <ellipse cx="0" cy="285" rx="170" ry="28" fill="rgba(0,0,0,0.28)" />
        <polygon points="0,135 -210,360 210,360" fill="#FEF08A" opacity={0.24} />
        <rect x="-125" y="-120" width="250" height="175" rx="16" fill="#EF4444" stroke={INK} strokeWidth={SW} />
        <text x="0" y="-50" textAnchor="middle" fill="#FACC15" fontSize="34" fontWeight="950">PIZZERÍA</text>
        <text x="0" y="-14" textAnchor="middle" fill="#FFFFFF" fontSize="30" fontWeight="950">EL {jerseyNumber}</text>
        <rect x="-72" y={-30 + idleBreathY} width="144" height="130" rx="34" fill={shirtFill} stroke={INK} strokeWidth={SW} />
        <text x="0" y={55 + idleBreathY} textAnchor="middle" fill={INK} fontSize="46" fontWeight="950">{jerseyNumber}</text>
        <CharacterHead
          cx={0}
          cy={-110}
          hairColor="#5A2D0C"
          hairStyle="spiky"
          expression={expression}
          bruisedEye={bruisedEye}
          hasAcne
          isSpeaking={isSpeaking}
          gazeTarget={gazeTarget}
          showAnimatedSweat={showSweat}
          frame={frame}
        />
        <path d="M -115 70 L -35 110 L 35 110 L 115 70" fill="none" stroke="#94A3B8" strokeWidth="14" strokeLinecap="round" />
        <path d="M -115 70 L -35 110 L 35 110 L 115 70" fill="none" stroke={INK} strokeWidth="4" />
        <rect x="-22" y="105" width="44" height="170" rx="22" fill="#1E293B" stroke={INK} strokeWidth={SW} />
        <circle cx="0" cy="135" r="24" fill="#FEF08A" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }

  if (pose === "peeking_hedge") {
    return (
      <g transform={`translate(${cxOverride ?? 540}, ${1340 + idleBreathY})`}>
        <rect x="-64" y="40" width="128" height="110" rx="26" fill={shirtFill} stroke={INK} strokeWidth={SW} />
        <CharacterHead
          cx={0}
          cy={-40}
          hairColor="#5A2D0C"
          hairStyle="spiky"
          expression={expression}
          bruisedEye={bruisedEye}
          hasAcne
          isSpeaking={isSpeaking}
          gazeTarget={gazeTarget}
          showAnimatedSweat={showSweat}
          frame={frame}
        />
      </g>
    );
  }

  const cx = cxOverride ?? (pose === "diving_save" ? 490 : 540);
  const cy = pose === "diving_save" ? 1160 + idleBreathY : 1220;
  const rot = pose === "diving_save" ? 64 : 0;
  const hasGloves = props.includes("new_gloves");

  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
      <ellipse cx="0" cy="272" rx="150" ry="27" fill="rgba(0,0,0,0.28)" />

      {pose === "on_scale" && (
        <g transform="translate(0, 240)">
          <ellipse cx="0" cy="30" rx="230" ry="62" fill="#DB2777" stroke={INK} strokeWidth={SW} />
          <rect x="-110" y="-12" width="220" height="44" rx="12" fill="#E2E8F0" stroke={INK} strokeWidth={SW} />
          <rect x="-56" y="-4" width="112" height="28" rx="6" fill="#0F172A" />
          <text x="0" y="17" textAnchor="middle" fill="#4ADE80" fontSize="22" fontWeight="900">99.0</text>
        </g>
      )}

      {pose === "driving_mower" && (
        <g transform="translate(0, 120)">
          <rect x="-150" y="-20" width="300" height="120" rx="22" fill="#DC2626" stroke={INK} strokeWidth={SW} />
          <circle cx="-100" cy="105" r="40" fill="#1E293B" stroke={INK} strokeWidth={SW} />
          <circle cx="100" cy="105" r="40" fill="#1E293B" stroke={INK} strokeWidth={SW} />
        </g>
      )}

      <rect x="-46" y="130" width="36" height="118" rx="14" fill={skinColorFill(expression)} stroke={INK} strokeWidth={SW} />
      <rect x="10" y="130" width="36" height="118" rx="14" fill={skinColorFill(expression)} stroke={INK} strokeWidth={SW} />
      <rect x="-46" y="195" width="36" height="40" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      <rect x="10" y="195" width="36" height="40" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      <rect x="-46" y="205" width="36" height="10" fill={jerseyColor || "#84cc16"} />
      <rect x="10" y="205" width="36" height="10" fill={jerseyColor || "#84cc16"} />
      <rect x="-58" y="232" width="54" height="32" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      <rect x="4" y="232" width="54" height="32" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />

      <rect x="-68" y="60" width="136" height="84" rx="20" fill={shortsFill} stroke={INK} strokeWidth={SW} />
      <line x1="0" y1="86" x2="0" y2="144" stroke={INK} strokeWidth={SW} />

      <g transform={`translate(0, ${idleBreathY})`}>
        <rect x="-82" y="-76" width="164" height="148" rx="44" fill={shirtFill} stroke={INK} strokeWidth={SW} />
        {outfit === "pajamas" && (
          <g fill="#FFFFFF" opacity={0.85}>
            <circle cx="-40" cy="-24" r="8" />
            <circle cx="38" cy="-32" r="8" />
            <circle cx="-26" cy="24" r="8" />
            <circle cx="34" cy="28" r="8" />
          </g>
        )}
        {outfit === "jersey" && (
          <text x="0" y="16" textAnchor="middle" fill={INK} fontSize="56" fontWeight="950">
            {jerseyNumber}
          </text>
        )}

        <rect x="-20" y="-102" width="40" height="32" rx="10" fill="#F5CBA7" stroke={INK} strokeWidth={SW} />

        <g transform={`rotate(${pose === "diving_save" ? -45 : speakLeftArmRot}, -82, -52)`}>
          <rect x="-112" y="-58" width="34" height="114" rx="16" fill={shirtFill} stroke={INK} strokeWidth={SW} />
          <circle cx="-95" cy="60" r={hasGloves ? 26 : 19} fill={hasGloves ? "#FFFFFF" : "#F5CBA7"} stroke={INK} strokeWidth={SW} />
          {props.includes("milk_shake") && (
            <rect x="-115" y="28" width="40" height="64" rx="6" fill="#22C55E" stroke={INK} strokeWidth="3.5" />
          )}
        </g>
        <g transform={`rotate(${pose === "diving_save" ? 45 : speakRightArmRot}, 82, -52)`}>
          <rect x="78" y="-58" width="34" height="114" rx="16" fill={shirtFill} stroke={INK} strokeWidth={SW} />
          <circle cx="95" cy="60" r={hasGloves ? 26 : 19} fill={hasGloves ? "#FFFFFF" : "#F5CBA7"} stroke={INK} strokeWidth={SW} />
          {props.includes("holding_phone") && (
            <rect x="76" y="18" width="38" height="66" rx="8" fill="#1E293B" stroke={INK} strokeWidth="3.5" />
          )}
        </g>

        <CharacterHead
          cx={0}
          cy={-166}
          hairColor="#5A2D0C"
          hairStyle="spiky"
          expression={expression}
          bruisedEye={bruisedEye}
          hasAcne
          isSpeaking={isSpeaking}
          gazeTarget={gazeTarget}
          showAnimatedSweat={showSweat}
          frame={frame}
        />

        {props.includes("sunglasses") && (
          <g transform="translate(0, -174)">
            <rect x="-56" y="-14" width="48" height="28" rx="6" fill="#111" stroke="#FFF" strokeWidth="2.5" />
            <rect x="8" y="-14" width="48" height="28" rx="6" fill="#111" stroke="#FFF" strokeWidth="2.5" />
            <line x1="-8" y1="0" x2="8" y2="0" stroke="#111" strokeWidth="5" />
          </g>
        )}
      </g>
    </g>
  );
};

/* ============================================================================
 * 3. SECONDARY ACTORS WITH BREATHING, LIPSYNC & CONTACT SHADOWS
 * ============================================================================ */
const SecondaryActorFull: React.FC<{
  actor: CartoonSecondaryActor;
  isSpeaking: boolean;
  gazeTarget: GazeTarget;
  frame: number;
}> = ({ actor, isSpeaking, gazeTarget, frame }) => {
  if (actor === "none") return null;

  const idleBreathY = Math.sin(frame * 0.12 + 1.2) * 3;
  const armGesture = isSpeaking ? Math.sin(frame * 0.3) * 14 : Math.sin(frame * 0.08) * 2;

  if (actor === "board_4_members") {
    return (
      <g transform={`translate(540, ${1020 + idleBreathY})`}>
        {[-300, -100, 100, 300].map((dx, i) => (
          <g key={dx} transform={`translate(${dx}, 0)`}>
            <rect x="-64" y="-60" width="128" height="145" rx="22" fill="#1E293B" stroke={INK} strokeWidth={SW} />
            <polygon points="-14,-50 14,-50 6,35 -6,35" fill="#DC2626" stroke={INK} strokeWidth="3" />
            <CharacterHead
              cx={0}
              cy={-140}
              hairColor={["#111", "#9CA3AF", "#78350F", "#334155"][i]}
              hairStyle="spiky"
              expression={i === 1 ? "angry" : "neutral"}
              isSpeaking={isSpeaking && i === 0}
              gazeTarget={gazeTarget}
              frame={frame}
            />
          </g>
        ))}
      </g>
    );
  }

  const preset = {
    mentor_normal: { cx: 790, shirt: "#1D4ED8", pants: "#1E293B", hair: "#9CA3AF", hairStyle: "bald_sides" as const, mustache: true, glasses: false, num: "", whistle: true },
    mentor_bathrobe_whistle: { cx: 810, shirt: "#881337", pants: "#E2E8F0", hair: "#9CA3AF", hairStyle: "bald_sides" as const, mustache: true, glasses: false, num: "", whistle: true },
    rival_smug: { cx: 790, shirt: "#F472B6", pants: "#111827", hair: "#5A2D0C", hairStyle: "short_fade" as const, mustache: false, glasses: false, num: "1", whistle: false },
    grandma: { cx: 290, shirt: "#C084FC", pants: "#A855F7", hair: "#D1D5DB", hairStyle: "grandma_curls" as const, mustache: false, glasses: true, num: "", whistle: false },
    girl_clerk: { cx: 790, shirt: "#F43F5E", pants: "#1E293B", hair: "#78350F", hairStyle: "spiky" as const, mustache: false, glasses: false, num: "", whistle: false },
    security_guard: { cx: 830, shirt: "#1E3A8A", pants: "#0F172A", hair: "#111827", hairStyle: "cap" as const, mustache: true, glasses: false, num: "", whistle: false },
  }[actor];

  return (
    <g transform={`translate(${preset.cx}, 1230)`}>
      <ellipse cx="0" cy="264" rx="135" ry="26" fill="rgba(0,0,0,0.28)" />
      <rect x="-44" y="128" width="34" height="112" rx="14" fill={preset.pants} stroke={INK} strokeWidth={SW} />
      <rect x="10" y="128" width="34" height="112" rx="14" fill={preset.pants} stroke={INK} strokeWidth={SW} />
      <rect x="-54" y="226" width="52" height="30" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      <rect x="2" y="226" width="52" height="30" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />

      <g transform={`translate(0, ${idleBreathY})`}>
        <rect x="-76" y="-70" width="152" height="205" rx="34" fill={preset.shirt} stroke={INK} strokeWidth={SW} />
        {preset.num && (
          <text x="0" y="20" textAnchor="middle" fill="#FFFFFF" fontSize="52" fontWeight="950" stroke={INK} strokeWidth="3">
            {preset.num}
          </text>
        )}
        {actor === "mentor_bathrobe_whistle" && (
          <rect x="-76" y="42" width="152" height="24" fill="#BE123C" stroke={INK} strokeWidth="3.5" />
        )}

        <g transform={`rotate(${armGesture}, -76, -50)`}>
          <rect x="-106" y="-54" width="32" height="106" rx="14" fill={preset.shirt} stroke={INK} strokeWidth={SW} />
          <circle cx="-90" cy="56" r="18" fill="#F5CBA7" stroke={INK} strokeWidth={SW} />
          {actor === "rival_smug" && (
            <rect x="-118" y="-4" width="44" height="72" rx="8" fill="#1E293B" stroke="#EC4899" strokeWidth="4" />
          )}
        </g>
        <g transform={`rotate(${-armGesture * 0.7}, 76, -50)`}>
          <rect x="74" y="-54" width="32" height="106" rx="14" fill={preset.shirt} stroke={INK} strokeWidth={SW} />
          <circle cx="90" cy="56" r="18" fill="#F5CBA7" stroke={INK} strokeWidth={SW} />
        </g>

        <CharacterHead
          cx={0}
          cy={-162}
          hairColor={preset.hair}
          hairStyle={preset.hairStyle}
          expression={actor === "rival_smug" ? "angry" : actor === "grandma" ? "sad" : "determined"}
          hasMustache={preset.mustache}
          hasGlasses={preset.glasses}
          isSpeaking={isSpeaking}
          gazeTarget={gazeTarget}
          frame={frame}
        />

        {preset.whistle && (
          <g transform="translate(-14, -108)">
            <circle cx="0" cy="0" r="15" fill="#E2E8F0" stroke={INK} strokeWidth="3.5" />
            <rect x="-22" y="-6" width="16" height="12" rx="4" fill="#E2E8F0" stroke={INK} strokeWidth="3" />
          </g>
        )}
      </g>
    </g>
  );
};

/* ============================================================================
 * 4. MULTI-LAYER ILLUSTRATED SCENES (FAR 0.3x + MID 0.7x BLEED-SAFE)
 * ============================================================================ */
const TwinklingStars: React.FC<{ frame: number; stars: Array<[number, number, number]> }> = ({
  frame,
  stars,
}) => (
  <g>
    {stars.map(([sx, sy, r], idx) => (
      <circle
        key={idx}
        cx={sx}
        cy={sy}
        r={r}
        fill="#FEF9C3"
        opacity={0.35 + Math.abs(Math.sin(frame * 0.14 + idx * 1.3)) * 0.65}
      />
    ))}
  </g>
);

type CanonicalBg =
  | "bedroom_rich"
  | "stadium_pitch_night"
  | "living_room_cozy"
  | "night_street_pov"
  | "locker_room_pro"
  | "packed_stadium_crowd"
  | "sports_shop"
  | "school_classroom"
  | "club_gates"
  | "boardroom"
  | "parking_lot"
  | "hedge_hiding"
  | "kitchen_table"
  | "hospital_room"
  | "gym_training"
  | "courtroom";

function normalizeBg(bg: CartoonBackground): CanonicalBg {
  if (bg === "bedroom" || bg === "bedroom_alarm" || bg === "bedroom_rich") return "bedroom_rich";
  if (bg === "stadium_pitch" || bg === "stadium_pitch_night") return "stadium_pitch_night";
  if (bg === "living_room" || bg === "living_room_cozy") return "living_room_cozy";
  if (bg === "night_street" || bg === "night_street_pov") return "night_street_pov";
  if (bg === "locker_room" || bg === "locker_room_pro") return "locker_room_pro";
  if (bg === "packed_stadium" || bg === "packed_crowd" || bg === "packed_stadium_crowd") {
    return "packed_stadium_crowd";
  }
  if (bg === "chalkboard_class" || bg === "school_prom") return "school_classroom";
  if (bg === "medical_scale") return "hospital_room";
  return bg;
}

const FarBackdropLayer: React.FC<{ bg: CanonicalBg; frame: number }> = ({ bg, frame }) => {
  const glow = 0.78 + Math.sin(frame * 0.18) * 0.22;

  switch (bg) {
    case "bedroom_rich":
      return (
        <g>
          <defs>
            <linearGradient id="bedWallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#172042" />
              <stop offset="65%" stopColor="#2A366E" />
              <stop offset="100%" stopColor="#3B498B" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="1690" fill="url(#bedWallGrad)" />
          <rect x="-380" y="1430" width="1840" height="720" fill="#8B5A2B" stroke={INK} strokeWidth={SW} />
          {[-200, 140, 480, 820, 1140].map((px) => (
            <line key={px} x1={px} y1="1430" x2={px - 90} y2="2150" stroke="#713F12" strokeWidth="4" opacity={0.45} />
          ))}
          {/* Large Night City Window */}
          <rect x="50" y="175" width="380" height="390" fill="#0B1120" stroke="#78350F" strokeWidth="14" />
          <TwinklingStars frame={frame} stars={[[105, 225, 4], [190, 210, 3], [275, 250, 4], [140, 290, 3], [320, 295, 3]]} />
          <circle cx="355" cy="240" r="32" fill="#FEF08A" />
          <rect x="85" y="345" width="76" height="215" fill="#1E293B" stroke={INK} strokeWidth="3" />
          <rect x="180" y="295" width="90" height="265" fill="#1E293B" stroke={INK} strokeWidth="3" />
          <rect x="285" y="360" width="95" height="200" fill="#1E293B" stroke={INK} strokeWidth="3" />
          {[105, 200, 305].map((x, i) => (
            <rect key={x} x={x} y={375 + i * 18} width="24" height="34" fill="#FACC15" />
          ))}
          <line x1="240" y1="175" x2="240" y2="565" stroke="#78350F" strokeWidth="12" />
          <line x1="50" y1="370" x2="430" y2="370" stroke="#78350F" strokeWidth="12" />
          {/* Framed Portrait of Grandpa */}
          <rect x="480" y="230" width="215" height="245" fill="#FEF3C7" stroke="#92400E" strokeWidth="13" />
          <circle cx="587" cy="325" r="46" fill="#F5CBA7" stroke={INK} strokeWidth="4" />
          <rect x="542" y="378" width="90" height="52" fill="#16A34A" stroke={INK} strokeWidth="4" />
          <text x="587" y="458" textAnchor="middle" fill={INK} fontSize="20" fontWeight="900">ABUELO · 13</text>
          {/* Wall Calendar with Red Cross-outs (90 DÍAS) */}
          <rect x="745" y="235" width="235" height="245" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <rect x="745" y="235" width="235" height="56" rx="6" fill="#DC2626" stroke={INK} strokeWidth="4" />
          <text x="862" y="273" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="950">90 DÍAS</text>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const bx = 770 + c * 62;
              const by = 310 + r * 52;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={bx} y={by} width="46" height="38" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="2" />
                  {r * 3 + c < 6 && (
                    <path
                      d={`M ${bx + 8} ${by + 6} L ${bx + 38} ${by + 32} M ${bx + 38} ${by + 6} L ${bx + 8} ${by + 32}`}
                      stroke="#DC2626"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })
          )}
          {/* Door on right */}
          <rect x="945" y="690" width="165" height="740" fill="#FEF08A" stroke="#78350F" strokeWidth="13" />
          <circle cx="972" cy="1070" r="11" fill="#D97706" stroke={INK} strokeWidth="3" />
        </g>
      );

    case "stadium_pitch_night":
      return (
        <g>
          <defs>
            <linearGradient id="pitchSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#081024" />
              <stop offset="48%" stopColor="#162447" />
              <stop offset="82%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#FDE047" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="1200" fill="url(#pitchSkyGrad)" />
          <TwinklingStars frame={frame} stars={[[240, 110, 4], [460, 85, 3], [650, 130, 4], [810, 100, 3], [360, 210, 3]]} />
          {/* Distant Dark Stadium Stands */}
          <polygon points="-380,890 -380,680 1460,680 1460,890" fill="#0F172A" opacity={0.85} />
          {/* Giant Twin Floodlight Towers */}
          {[130, 950].map((tx) => (
            <g key={tx}>
              <rect x={tx - 10} y="190" width="20" height="680" fill="#334155" stroke={INK} strokeWidth="3.5" />
              <rect x={tx - 60} y="140" width="120" height="66" rx="10" fill="#1E293B" stroke={INK} strokeWidth="4" />
              {[-34, 0, 34].map((dx) => (
                <React.Fragment key={dx}>
                  <circle cx={tx + dx} cy="164" r="10" fill="#FEF08A" opacity={glow} />
                  <circle cx={tx + dx} cy="188" r="8" fill="#FEF9C3" opacity={glow} />
                </React.Fragment>
              ))}
            </g>
          ))}
          {/* VESTUARIOS Background Tunnel Building */}
          <rect x="275" y="670" width="320" height="220" fill="#94A3B8" stroke={INK} strokeWidth={SW} />
          <polygon points="255,670 435,595 615,670" fill="#475569" stroke={INK} strokeWidth={SW} />
          <rect x="385" y="775" width="100" height="115" fill="#1E293B" stroke={INK} strokeWidth="4" />
          <text x="435" y="738" textAnchor="middle" fill="#1E293B" fontSize="28" fontWeight="950">VESTUARIOS</text>
        </g>
      );

    case "living_room_cozy":
      return (
        <g>
          <defs>
            <linearGradient id="livWallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#44403C" />
              <stop offset="100%" stopColor="#5C584F" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="1700" fill="url(#livWallGrad)" />
          {/* Subtle Vertical Striped Wallpaper */}
          {Array.from({ length: 28 }).map((_, i) => (
            <rect
              key={i}
              x={-360 + i * 66}
              y="-240"
              width="28"
              height="1690"
              fill="rgba(255,255,255,0.035)"
            />
          ))}
          <rect x="-380" y="1450" width="1840" height="710" fill="#A16207" stroke={INK} strokeWidth={SW} />
          {/* Starry Night Window */}
          <rect x="655" y="205" width="340" height="425" fill="#0F172A" stroke="#78350F" strokeWidth="14" />
          <TwinklingStars frame={frame} stars={[[715, 265, 4], [790, 335, 3], [930, 410, 4]]} />
          <circle cx="885" cy="305" r="36" fill="#FEF08A" />
          <line x1="825" y1="205" x2="825" y2="630" stroke="#78350F" strokeWidth="12" />
          <line x1="655" y1="418" x2="995" y2="418" stroke="#78350F" strokeWidth="12" />
          {/* Portrait */}
          <rect x="320" y="255" width="235" height="290" fill="#FEF3C7" stroke="#92400E" strokeWidth="13" />
          <circle cx="437" cy="370" r="50" fill="#F5CBA7" stroke={INK} strokeWidth="4" />
          <rect x="392" y="428" width="90" height="58" fill="#16A34A" stroke={INK} strokeWidth="4" />
        </g>
      );

    case "night_street_pov":
      return (
        <g>
          <defs>
            <linearGradient id="nightSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#060A14" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="2360" fill="url(#nightSkyGrad)" />
          <TwinklingStars frame={frame} stars={[[160, 210, 4], [430, 150, 3], [630, 230, 4], [940, 180, 3], [290, 320, 3]]} />
          <circle cx="830" cy="255" r="64" fill="#FEF08A" />
          {/* Far Horizon City Block Silhouette */}
          <rect x="390" y="900" width="300" height="280" fill="#0F172A" />
        </g>
      );

    case "locker_room_pro":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1710" fill="#475569" />
          {/* Tile Wall Lines */}
          {[420, 620, 820, 1020, 1220].map((wy) => (
            <line key={wy} x1="-380" y1={wy} x2="1460" y2={wy} stroke="rgba(15,23,42,0.22)" strokeWidth="3" />
          ))}
          <rect x="-380" y="1460" width="1840" height="700" fill="#64748B" stroke={INK} strokeWidth={SW} />
          {/* Overhead Ceiling Light Fixture */}
          <rect x="290" y="115" width="500" height="22" rx="10" fill="#FEF9C3" stroke={INK} strokeWidth="4" />
          <polygon points="290,137 790,137 1040,1460 40,1460" fill="#FEF9C3" opacity="0.06" />
          {/* Framed Trophy Poster */}
          <rect x="430" y="180" width="220" height="250" fill="#FEF3C7" stroke="#92400E" strokeWidth="12" />
          <circle cx="540" cy="275" r="46" fill="#F5CBA7" stroke={INK} strokeWidth="4" />
          <rect x="495" y="330" width="90" height="54" fill="#16A34A" stroke={INK} strokeWidth="4" />
        </g>
      );

    case "packed_stadium_crowd":
      return (
        <g>
          <defs>
            <linearGradient id="stdNightGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090F1E" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="2380" fill="url(#stdNightGrad)" />
          <TwinklingStars frame={frame} stars={[[190, 120, 3], [540, 110, 4], [890, 130, 3]]} />
          {/* Upper Stadium Floodlight Towers */}
          {[95, 985].map((tx) => (
            <g key={tx}>
              <rect x={tx - 46} y="150" width="92" height="50" rx="8" fill="#1E293B" stroke={INK} strokeWidth="4" />
              <circle cx={tx - 18} cy="175" r="9" fill="#FEF08A" opacity={glow} />
              <circle cx={tx + 18} cy="175" r="9" fill="#FEF08A" opacity={glow} />
            </g>
          ))}
          {/* Electronic Stadium Scoreboard Canopy Header */}
          <rect x="130" y="230" width="820" height="92" rx="16" fill="#0F172A" stroke={INK} strokeWidth="4" />
          {["QUEDAN", "PUNTOS", "AFICIÓN", "RIVAL"].map((col, idx) => (
            <g key={col} transform={`translate(${185 + idx * 195}, 276)`}>
              <text x="50" y="-12" textAnchor="middle" fill="#94A3B8" fontSize="16" fontWeight="900">{col}</text>
              <text x="50" y="20" textAnchor="middle" fill={["#FACC15", "#84CC16", "#38BDF8", "#F43F5E"][idx]} fontSize="24" fontWeight="950">
                {["45D", "38K", "+100%", "1º"][idx]}
              </text>
            </g>
          ))}
        </g>
      );

    case "sports_shop":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#E0F2FE" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#CBD5E1" stroke={INK} strokeWidth={SW} />
          <rect x="140" y="230" width="800" height="110" rx="18" fill="#0284C7" stroke={INK} strokeWidth={SW} />
          <text x="540" y="302" textAnchor="middle" fill="#FFFFFF" fontSize="48" fontWeight="950">PRO SPORT SHOP</text>
        </g>
      );

    case "school_classroom":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#FEF3C7" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#CA8A04" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "club_gates":
      return (
        <g>
          <defs>
            <linearGradient id="gateSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090D16" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="2380" fill="url(#gateSkyGrad)" />
          <TwinklingStars frame={frame} stars={[[160, 180, 4], [480, 140, 3], [760, 210, 4]]} />
          <rect x="-380" y="1440" width="1840" height="720" fill="#334155" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "boardroom":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#1E293B" />
          <rect x="90" y="210" width="900" height="580" fill="#0F172A" stroke="#64748B" strokeWidth="16" />
          <rect x="98" y="640" width="884" height="142" fill="#16A34A" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#475569" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "parking_lot":
      return (
        <g>
          <defs>
            <linearGradient id="parkSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          <rect x="-380" y="-240" width="1840" height="1220" fill="url(#parkSkyGrad)" />
          <rect x="-380" y="720" width="1840" height="260" fill="#94A3B8" stroke={INK} strokeWidth={SW} />
          <rect x="-380" y="980" width="1840" height="1180" fill="#1E293B" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "hedge_hiding":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1100" fill="#1E293B" />
          <rect x="-380" y="820" width="1840" height="1340" fill="#16A34A" />
        </g>
      );

    case "kitchen_table":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#FEF3C7" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#F59E0B" stroke={INK} strokeWidth={SW} />
          <rect x="110" y="250" width="860" height="240" fill="#D97706" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "hospital_room":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#ECFDF5" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#A7F3D0" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "gym_training":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#334155" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#1E293B" stroke={INK} strokeWidth={SW} />
          <rect x="90" y="340" width="600" height="720" fill="#94A3B8" stroke={INK} strokeWidth="10" opacity={0.35} />
        </g>
      );

    case "courtroom":
      return (
        <g>
          <rect x="-380" y="-240" width="1840" height="1700" fill="#78350F" />
          <rect x="-380" y="1450" width="1840" height="700" fill="#451A03" stroke={INK} strokeWidth={SW} />
          <circle cx="540" cy="480" r="110" fill="#FACC15" stroke={INK} strokeWidth={SW} />
          <text x="540" y="502" textAnchor="middle" fill={INK} fontSize="82">⚖️</text>
        </g>
      );
  }
};

const MidgroundBackdropLayer: React.FC<{
  bg: CanonicalBg;
  pose: CartoonPose;
  crowdShoutout?: CartoonCrowdShoutout;
  frame: number;
}> = ({ bg, pose, crowdShoutout, frame }) => {
  const glow = 0.78 + Math.sin(frame * 0.18) * 0.22;

  switch (bg) {
    case "bedroom_rich":
      return (
        <g>
          {/* Moonlight Volumetric Cone */}
          <polygon points="50,565 430,565 680,1430 -80,1430" fill="#93C5FD" opacity="0.075" />
          {/* Shelf with Golden Trophy + Stacked Books + Digital Clock */}
          <rect x="495" y="695" width="380" height="22" rx="6" fill="#78350F" stroke={INK} strokeWidth={SW} />
          {/* Books */}
          <rect x="515" y="622" width="24" height="73" rx="3" fill="#EF4444" stroke={INK} strokeWidth="3.5" />
          <rect x="541" y="632" width="22" height="63" rx="3" fill="#3B82F6" stroke={INK} strokeWidth="3.5" />
          <rect x="565" y="618" width="26" height="77" rx="3" fill="#22C55E" stroke={INK} strokeWidth="3.5" />
          {/* Golden Trophy */}
          <g transform="translate(650, 646)">
            <rect x="-20" y="34" width="40" height="14" rx="4" fill="#78350F" stroke={INK} strokeWidth="3.5" />
            <path d="M -22 -24 L 22 -24 L 16 14 Q 0 28 -16 14 Z" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
            <circle cx="-23" cy="-10" r="9" fill="none" stroke="#FACC15" strokeWidth="4" />
            <circle cx="23" cy="-10" r="9" fill="none" stroke="#FACC15" strokeWidth="4" />
          </g>
          {/* Shelf Digital Alarm Clock */}
          <rect x="740" y="635" width="110" height="60" rx="8" fill="#111827" stroke={INK} strokeWidth="4" />
          <text x="795" y="675" textAnchor="middle" fill="#EF4444" fontSize="30" fontWeight="900">05:59</text>

          {/* Left Unmade Bed (only when protagonist isn't already occupying full center bed) */}
          {pose !== "sleeping_bed" && (
            <g transform="translate(-35, 1170)">
              <rect x="0" y="-20" width="34" height="280" rx="8" fill="#78350F" stroke={INK} strokeWidth={SW} />
              <rect x="30" y="90" width="360" height="150" rx="16" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
              <ellipse cx="95" cy="84" rx="56" ry="26" fill="#E2E8F0" stroke={INK} strokeWidth="3.5" />
              <path d="M 135 65 Q 245 45 385 88 L 385 215 Q 230 225 135 190 Z" fill="#16A34A" stroke={INK} strokeWidth={SW} />
            </g>
          )}

          {/* TV Showing Football Pitch on Right */}
          <g transform="translate(715, 975)">
            <rect x="20" y="195" width="240" height="255" rx="12" fill="#78350F" stroke={INK} strokeWidth={SW} />
            <rect x="0" y="0" width="280" height="185" rx="16" fill="#1E293B" stroke={INK} strokeWidth={SW} />
            <rect x="16" y="16" width="248" height="153" rx="8" fill="#16A34A" stroke={INK} strokeWidth="3.5" />
            <line x1="140" y1="16" x2="140" y2="169" stroke="#FFFFFF" strokeWidth="4" />
            <circle cx="140" cy="92" r="24" fill="none" stroke="#FFFFFF" strokeWidth="4" />
          </g>

          {/* Half-open Pizza Box on Floor */}
          <g transform="translate(880, 1445)">
            <polygon points="-80,35 80,35 110,90 -110,90" fill="#F8FAFC" stroke={INK} strokeWidth={SW} />
            <polygon points="-80,35 80,35 65,-35 -95,-35" fill="#E2E8F0" stroke={INK} strokeWidth={SW} />
            <polygon points="-22,42 38,54 -4,82" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
            <circle cx="6" cy="58" r="5" fill="#DC2626" />
          </g>
        </g>
      );

    case "stadium_pitch_night":
      return (
        <g>
          {/* Conical Translucent Floodlight Beams */}
          <polygon points="130,195 -160,1450 520,1450" fill="#FEF9C3" opacity={0.11 * glow} />
          <polygon points="950,195 560,1450 1240,1450" fill="#FEF9C3" opacity={0.11 * glow} />
          {/* Striped Green Turf */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((stripe) => (
            <rect
              key={stripe}
              x="-380"
              y={880 + stripe * 160}
              width="1840"
              height="160"
              fill={stripe % 2 === 0 ? "#16A34A" : "#22C55E"}
            />
          ))}
          {/* White Penalty Box Perspective Lines */}
          <polygon
            points="160,980 920,980 1220,1520 -140,1520"
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="8"
          />
          <ellipse cx="540" cy="1475" rx="220" ry="56" fill="rgba(120,53,15,0.38)" />
          <circle cx="540" cy="1535" r="10" fill="#FFFFFF" />
          {/* Perspective Goal with Detailed Crossed Mesh Net */}
          <polygon points="155,820 925,820 970,1420 110,1420" fill="rgba(255,255,255,0.06)" />
          {Array.from({ length: 16 }).map((_, i) => (
            <line
              key={`nv-${i}`}
              x1={150 + i * 52}
              y1="790"
              x2={145 + i * 52}
              y2="1418"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="4"
            />
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <line
              key={`nh-${i}`}
              x1="115"
              y1={830 + i * 58}
              x2="965"
              y2={830 + i * 58}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="4"
            />
          ))}
          <rect x="110" y="780" width="860" height="640" fill="none" stroke="#FFFFFF" strokeWidth="18" />
          <rect x="110" y="780" width="860" height="640" fill="none" stroke={INK} strokeWidth="4" />
          {/* Foreground Orange Training Cones */}
          {[140, 910].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 1570)`}>
              <ellipse cx="0" cy="70" rx="48" ry="12" fill="rgba(0,0,0,0.28)" />
              <polygon points="-36,70 36,70 12,-40 -12,-40" fill="#F97316" stroke={INK} strokeWidth={SW} />
              <polygon points="-24,20 24,20 18,-6 -18,-6" fill="#FFFFFF" />
            </g>
          ))}
        </g>
      );

    case "living_room_cozy":
      return (
        <g>
          {/* Warm Conical Lamp Beam */}
          <polygon points="95,710 195,710 420,1450 -70,1450" fill="#FEF08A" opacity={0.16 * glow} />
          <line x1="145" y1="680" x2="145" y2="1450" stroke={INK} strokeWidth="14" />
          <ellipse cx="145" cy="1450" rx="54" ry="14" fill="#334155" stroke={INK} strokeWidth="4" />
          <polygon points="65,710 225,710 195,560 95,560" fill="#FACC15" stroke={INK} strokeWidth={SW} />
          {/* Cozy Sofa + Draped Checkered Blanket on Armrest */}
          <rect x="210" y="990" width="760" height="370" rx="34" fill="#9A7B56" stroke={INK} strokeWidth={SW} />
          <rect x="260" y="1140" width="660" height="140" rx="22" fill="#B8956A" stroke={INK} strokeWidth={SW} />
          <rect x="195" y="1095" width="90" height="225" rx="18" fill="#8B6F4E" stroke={INK} strokeWidth={SW} />
          {/* Folded Checkered Blanket */}
          <g transform="translate(198, 1082)">
            <rect x="0" y="0" width="96" height="150" rx="12" fill="#DC2626" stroke={INK} strokeWidth="4" />
            <line x1="32" y1="0" x2="32" y2="150" stroke="#FACC15" strokeWidth="10" opacity={0.8} />
            <line x1="68" y1="0" x2="68" y2="150" stroke="#1E293B" strokeWidth="8" opacity={0.65} />
            <line x1="0" y1="50" x2="96" y2="50" stroke="#FACC15" strokeWidth="10" opacity={0.8} />
            <line x1="0" y1="105" x2="96" y2="105" stroke="#1E293B" strokeWidth="8" opacity={0.65} />
          </g>
          {/* Low Coffee Table + DESAHUCIO Letter + Mug */}
          <rect x="55" y="1510" width="445" height="185" rx="18" fill="#92400E" stroke={INK} strokeWidth={SW} />
          <rect x="95" y="1460" width="190" height="82" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" transform="rotate(-6, 185, 1500)" />
          <text x="190" y="1510" textAnchor="middle" fill="#DC2626" fontSize="22" fontWeight="950" transform="rotate(-6, 185, 1500)">
            DESAHUCIO
          </text>
          <rect x="315" y="1438" width="54" height="78" rx="8" fill="#F97316" stroke={INK} strokeWidth="3.5" />
        </g>
      );

    case "night_street_pov": {
      const roadScroll = (frame * 0.085) % 1;
      return (
        <g>
          {/* Converging Apartment Buildings */}
          <polygon points="-240,220 400,720 400,1260 -240,1780" fill="#1E293B" stroke={INK} strokeWidth={SW} />
          <polygon points="1320,220 680,720 680,1260 1320,1780" fill="#1E293B" stroke={INK} strokeWidth={SW} />
          {[0, 1, 2, 3].map((r) => (
            <React.Fragment key={r}>
              <rect x={45 + r * 84} y={560 + r * 85} width="48" height="82" fill="#FACC15" opacity={0.88} stroke={INK} strokeWidth="3" />
              <rect x={985 - r * 84} y={560 + r * 85} width="48" height="82" fill="#FACC15" opacity={0.88} stroke={INK} strokeWidth="3" />
            </React.Fragment>
          ))}
          {/* Streetlamps + Warm Halos */}
          {[0, 1, 2].map((i) => {
            const t = i / 2.2;
            const lxL = 385 - t * 290;
            const lxR = 695 + t * 290;
            const ly = 1040 + t * 180;
            const hr = 65 + t * 65;
            return (
              <g key={i}>
                <circle cx={lxL} cy={ly - 120} r={hr} fill="#FEF08A" opacity={0.18 * glow} />
                <circle cx={lxR} cy={ly - 120} r={hr} fill="#FEF08A" opacity={0.18 * glow} />
                <line x1={lxL} y1={ly + 140} x2={lxL} y2={ly - 120} stroke="#0F172A" strokeWidth="10" />
                <line x1={lxR} y1={ly + 140} x2={lxR} y2={ly - 120} stroke="#0F172A" strokeWidth="10" />
                <circle cx={lxL} cy={ly - 120} r={14 + t * 10} fill="#FEF08A" stroke={INK} strokeWidth="3" />
                <circle cx={lxR} cy={ly - 120} r={14 + t * 10} fill="#FEF08A" stroke={INK} strokeWidth="3" />
              </g>
            );
          })}
          {/* Glowing Signboard: PIZZERÍA EL 13 */}
          <g transform="rotate(-12, 145, 985)">
            <rect x="20" y="925" width="250" height="114" rx="12" fill="#7F1D1D" stroke="#FACC15" strokeWidth="5" />
            <text x="145" y="995" textAnchor="middle" fill="#FACC15" fontSize="30" fontWeight="950">
              PIZZERÍA EL 13
            </text>
          </g>
          {/* Perspective Road + Sidewalks */}
          <polygon points="390,1190 690,1190 1320,2120 -240,2120" fill="#475569" stroke={INK} strokeWidth={SW} />
          <polygon points="410,1190 670,1190 1160,2120 -80,2120" fill="#1E293B" stroke={INK} strokeWidth={SW} />
          {/* Animated Perspective Road Dashes Moving Toward Camera */}
          {[0, 1, 2, 3, 4].map((seg) => {
            const t = (seg * 0.2 + roadScroll * 0.2) % 1;
            const easedT = t * t;
            const yTop = 1210 + easedT * 860;
            const len = 18 + easedT * 95;
            const w = 6 + easedT * 18;
            return (
              <rect
                key={seg}
                x={540 - w / 2}
                y={yTop}
                width={w}
                height={len}
                rx="3"
                fill="#FACC15"
                opacity={0.4 + easedT * 0.6}
              />
            );
          })}
        </g>
      );
    }

    case "locker_room_pro":
      return (
        <g>
          {[1, 4, 7, 9, 13, 22].map((num, idx) => {
            const lx = 48 + idx * 166;
            const is13 = num === 13;
            return (
              <g key={num}>
                <rect
                  x={lx}
                  y="560"
                  width="150"
                  height="720"
                  fill={is13 ? "#0F172A" : "#38BDF8"}
                  stroke={INK}
                  strokeWidth={SW}
                />
                {is13 ? (
                  <>
                    {/* Inside locker 13: jersey #13 hanging */}
                    <path d={`M ${lx + 45} 670 L ${lx + 105} 670`} stroke="#94A3B8" strokeWidth="6" />
                    <rect x={lx + 28} y="685" width="94" height="145" rx="18" fill="#84CC16" stroke={INK} strokeWidth="4" />
                    <text x={lx + 75} y="775" textAnchor="middle" fill={INK} fontSize="42" fontWeight="950">13</text>
                    {/* Open locker door swung out */}
                    <rect x={lx - 92} y="560" width="92" height="720" fill="#16A34A" stroke={INK} strokeWidth={SW} />
                    <rect x={lx - 66} y="610" width="54" height="36" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
                    <text x={lx - 39} y="636" textAnchor="middle" fill={INK} fontSize="22" fontWeight="950">13</text>
                    {/* Sticky Note inside door */}
                    <rect x={lx - 68} y="780" width="52" height="52" fill="#FEF08A" stroke={INK} strokeWidth="3" transform={`rotate(4, ${lx - 42}, 806)`} />
                    <line x1={lx - 58} y1="798" x2={lx - 26} y2="798" stroke={INK} strokeWidth="3" />
                    <line x1={lx - 58} y1="812" x2={lx - 30} y2="812" stroke={INK} strokeWidth="3" />
                  </>
                ) : (
                  <>
                    {/* Closed locker vents + number plate */}
                    <rect x={lx + 42} y="605" width="66" height="40" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
                    <text x={lx + 75} y="633" textAnchor="middle" fill={INK} fontSize="24" fontWeight="950">{num}</text>
                    {[675, 692, 709, 1140, 1157].map((vy) => (
                      <line key={vy} x1={lx + 28} y1={vy} x2={lx + 122} y2={vy} stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
                    ))}
                  </>
                )}
              </g>
            );
          })}
          {/* Bench Contact Shadow + Wooden Bench */}
          <ellipse cx="540" cy="1440" rx="495" ry="26" fill="rgba(0,0,0,0.28)" />
          <rect x="95" y="1370" width="24" height="65" fill="#1E293B" stroke={INK} strokeWidth="3.5" />
          <rect x="960" y="1370" width="24" height="65" fill="#1E293B" stroke={INK} strokeWidth="3.5" />
          <rect x="40" y="1320" width="1000" height="54" rx="12" fill="#D97706" stroke={INK} strokeWidth={SW} />
          {/* Gym Bag & Ball on Floor */}
          <rect x="90" y="1485" width="165" height="92" rx="22" fill="#DC2626" stroke={INK} strokeWidth={SW} />
          <circle cx="905" cy="1535" r="42" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
          <polygon points="905,1510 924,1528 916,1552 894,1552 886,1528" fill={INK} />
        </g>
      );

    case "packed_stadium_crowd": {
      const adBannerLeft = "REAL POLÍGONO CF";
      const adBannerRight = crowdShoutout?.milestoneGoal
        ? crowdShoutout.milestoneGoal.toUpperCase().slice(0, 18)
        : "PIZZERÍA EL 13";
      return (
        <g>
          {/* Conical Floodlight Rays */}
          <polygon points="95,195 -120,1250 440,1250" fill="#FEF08A" opacity={0.08 * glow} />
          <polygon points="985,195 640,1250 1200,1250" fill="#FEF08A" opacity={0.08 * glow} />
          {/* Terraced Animated Crowd */}
          {Array.from({ length: 7 }).map((_, row) => {
            const tierY = 390 + row * 116;
            return (
              <g key={row}>
                <rect x="-380" y={tierY + 55} width="1840" height="45" fill="#1E293B" opacity={0.75} />
                {Array.from({ length: 12 }).map((__, col) => {
                  const hopY = Math.abs(Math.sin(frame * 0.22 + col * 0.75 + row * 1.15)) * 10;
                  const fx = 42 + col * 90 + (row % 2) * 20;
                  return (
                    <g key={`${row}-${col}`} transform={`translate(${fx}, ${tierY - hopY})`}>
                      <circle
                        cx="0"
                        cy="0"
                        r="28"
                        fill={["#F5CBA7", "#FDE68A", "#D97706", "#FED7AA"][(row + col) % 4]}
                        stroke={INK}
                        strokeWidth="4"
                      />
                      <rect
                        x="-26"
                        y="30"
                        width="52"
                        height="52"
                        rx="14"
                        fill={["#EF4444", "#22C55E", "#FACC15", "#38BDF8", "#EC4899"][(row * 3 + col) % 5]}
                        stroke={INK}
                        strokeWidth="4"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
          {/* Illuminated Stadium LED Ad Boards */}
          <rect x="-380" y="1218" width="920" height="86" fill="#16A34A" stroke={INK} strokeWidth={SW} />
          <text x="235" y="1272" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="950">{adBannerLeft}</text>
          <rect x="540" y="1218" width="920" height="86" fill="#DC2626" stroke={INK} strokeWidth={SW} />
          <text x="845" y="1271" textAnchor="middle" fill="#FEF08A" fontSize="24" fontWeight="950">{adBannerRight}</text>
          {/* Green Pitch Foreground */}
          <rect x="-380" y="1304" width="1840" height="850" fill="#22C55E" stroke={INK} strokeWidth={SW} />
          <line x1="-380" y1="1460" x2="1460" y2="1460" stroke="#FFFFFF" strokeWidth="8" opacity={0.8} />
        </g>
      );
    }

    case "sports_shop":
      return (
        <g>
          {[460, 740].map((sy) => (
            <g key={sy}>
              <rect x="80" y={sy} width="920" height="24" fill="#92400E" stroke={INK} strokeWidth={SW} />
              {[180, 420, 660, 880].map((ix) => (
                <g key={ix}>
                  <rect x={ix - 40} y={sy - 110} width="80" height="110" rx="18" fill="#84CC16" stroke={INK} strokeWidth={SW} />
                  <rect x={ix - 30} y={sy + 28} width="60" height="32" rx="6" fill="#FACC15" stroke={INK} strokeWidth="3" />
                  <text x={ix} y={sy + 52} textAnchor="middle" fill={INK} fontSize="20" fontWeight="900">45€</text>
                </g>
              ))}
            </g>
          ))}
        </g>
      );

    case "school_classroom":
      return (
        <g>
          <rect x="110" y="340" width="860" height="460" rx="14" fill="#14532D" stroke="#78350F" strokeWidth="18" />
          <text x="540" y="540" textAnchor="middle" fill="#FFFFFF" fontSize="48" fontWeight="950">OBJETIVO: 1er EQUIPO</text>
          <path d="M 240 690 L 440 620 L 630 650 L 840 530" fill="none" stroke="#4ADE80" strokeWidth="12" />
        </g>
      );

    case "club_gates":
      return (
        <g>
          <polygon points="940,260 660,1440 1200,1440" fill="#FEF08A" opacity={0.14 * glow} />
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={i} x={-50 + i * 88} y="420" width="28" height="1020" fill="#1E293B" stroke={INK} strokeWidth={SW} />
          ))}
          <rect x="210" y="340" width="660" height="110" rx="20" fill="#FACC15" stroke={INK} strokeWidth={SW} />
          <text x="540" y="410" textAnchor="middle" fill={INK} fontSize="42" fontWeight="950">REAL POLÍGONO CF</text>
          <circle cx="940" cy="260" r="44" fill="#FEF08A" opacity={glow} />
        </g>
      );

    case "boardroom":
      return (
        <g>
          <rect x="40" y="1090" width="1000" height="290" rx="28" fill="#78350F" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "parking_lot":
      return (
        <g>
          {[140, 380, 620, 860].map((x) => (
            <line key={x} x1={x} y1="1040" x2={x - 120} y2="1920" stroke="#FFFFFF" strokeWidth="10" />
          ))}
          <text x="540" y="1820" textAnchor="middle" fill="#94A3B8" fontSize="54" fontWeight="950">PRESIDENTE</text>
          <rect x="80" y="1040" width="640" height="240" rx="44" fill="#111827" stroke={INK} strokeWidth={SW} />
          <rect x="170" y="960" width="380" height="110" rx="28" fill="#1F2937" stroke={INK} strokeWidth={SW} />
          <rect x="340" y="980" width="160" height="80" rx="12" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="210" cy="1280" r="56" fill="#0F172A" stroke={INK} strokeWidth={SW} />
          <circle cx="590" cy="1280" r="56" fill="#0F172A" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "hedge_hiding":
      return (
        <g>
          {[-80, 80, 260, 450, 640, 830, 1000, 1180].map((cx) => (
            <circle key={cx} cx={cx} cy="1540" r="190" fill="#15803D" stroke={INK} strokeWidth={SW} />
          ))}
          <rect x="-380" y="1540" width="1840" height="620" fill="#15803D" />
          <polygon points="940,1260 220,980 220,1520" fill="#FEF08A" opacity={0.25 * glow} />
        </g>
      );

    case "kitchen_table":
      return (
        <g>
          <rect x="80" y="1480" width="920" height="260" rx="22" fill="#92400E" stroke={INK} strokeWidth={SW} />
          <rect x="700" y="1400" width="190" height="90" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <text x="795" y="1456" textAnchor="middle" fill="#DC2626" fontSize="24" fontWeight="950">FACTURAS</text>
        </g>
      );

    case "hospital_room":
      return (
        <g>
          <rect x="-60" y="140" width="280" height="1310" fill="#BAE6FD" stroke={INK} strokeWidth={SW} />
          <rect x="690" y="420" width="310" height="230" rx="18" fill="#0F172A" stroke={INK} strokeWidth={SW} />
          <path d="M 720 535 L 780 535 L 805 465 L 835 595 L 865 510 L 895 535 L 970 535" fill="none" stroke="#4ADE80" strokeWidth="7" />
        </g>
      );

    case "gym_training":
      return (
        <g>
          <line x1="870" y1="0" x2="870" y2="540" stroke="#94A3B8" strokeWidth="12" />
          <rect x="780" y="540" width="180" height="480" rx="64" fill="#DC2626" stroke={INK} strokeWidth={SW} />
          <rect x="80" y="1320" width="420" height="130" fill="#475569" stroke={INK} strokeWidth={SW} />
        </g>
      );

    case "courtroom":
      return (
        <g>
          <rect x="190" y="820" width="700" height="540" rx="18" fill="#92400E" stroke={INK} strokeWidth={SW} />
        </g>
      );
  }
};

export interface CartoonStageProps {
  background: CartoonBackground;
  pose: CartoonPose;
  expression: CartoonExpression;
  outfit: CartoonOutfit;
  props: CartoonPropItem[];
  bruisedEye?: boolean;
  jerseyColor: string;
  jerseyNumber: string;
  secondaryActor: CartoonSecondaryActor;
  speaker: string;
  interactivePropType?: CartoonInteractivePropType;
  crowdShoutout?: CartoonCrowdShoutout;
  sceneFrame: number;
  fps: number;
}

const SVG_LAYER_STYLE: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  overflow: "visible",
};

export function buildCartoonParallaxLayers({
  background,
  pose,
  expression,
  outfit,
  props,
  bruisedEye,
  jerseyColor,
  jerseyNumber,
  secondaryActor,
  speaker,
  interactivePropType = "none",
  crowdShoutout,
  sceneFrame,
}: CartoonStageProps) {
  const normBg = normalizeBg(background);
  const protSpeaking = speaker === "protagonist";
  const secSpeaking = speaker !== "narrator" && speaker !== "protagonist";

  const hasUpperCard = interactivePropType !== "none";
  const protGaze: GazeTarget =
    secondaryActor === "grandma"
      ? "left"
      : secondaryActor !== "none" && secondaryActor !== "board_4_members"
      ? "right"
      : hasUpperCard
      ? "up"
      : "center";
  const secGaze: GazeTarget = secondaryActor === "grandma" ? "right" : "left";

  const farLayer = (
    <svg viewBox="0 0 1080 1920" style={SVG_LAYER_STYLE}>
      <FarBackdropLayer bg={normBg} frame={sceneFrame} />
    </svg>
  );

  const midLayer = (
    <svg viewBox="0 0 1080 1920" style={SVG_LAYER_STYLE}>
      <MidgroundBackdropLayer
        bg={normBg}
        pose={pose}
        crowdShoutout={crowdShoutout}
        frame={sceneFrame}
      />
    </svg>
  );

  const characterLayer = (
    <svg viewBox="0 0 1080 1920" style={SVG_LAYER_STYLE}>
      <ProtagonistFull
        pose={pose}
        expression={expression}
        outfit={outfit}
        props={props}
        bruisedEye={bruisedEye}
        jerseyColor={jerseyColor}
        jerseyNumber={jerseyNumber}
        isSpeaking={protSpeaking}
        gazeTarget={protGaze}
        frame={sceneFrame}
        cxOverride={
          secondaryActor === "grandma"
            ? 740
            : secondaryActor !== "none" && secondaryActor !== "board_4_members"
            ? 320
            : 540
        }
      />
      <SecondaryActorFull
        actor={secondaryActor}
        isSpeaking={secSpeaking}
        gazeTarget={secGaze}
        frame={sceneFrame}
      />
    </svg>
  );

  return { farLayer, midLayer, characterLayer };
}

export const CartoonStageSvg: React.FC<CartoonStageProps> = (stageProps) => {
  const { farLayer, midLayer, characterLayer } = buildCartoonParallaxLayers(stageProps);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {farLayer}
      {midLayer}
      {characterLayer}
    </div>
  );
};
