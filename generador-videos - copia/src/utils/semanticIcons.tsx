import React from "react";

export type SemanticIconId =
  | "taxes-coins"
  | "bank-vault"
  | "chart-rise"
  | "chart-drop"
  | "shield-lock"
  | "law-gavel"
  | "house-key"
  | "city-building"
  | "clock-time"
  | "history-scroll"
  | "brain-idea"
  | "cpu-chip"
  | "globe-world"
  | "energy-bolt"
  | "flame-alert"
  | "rocket-launch"
  | "people-society"
  | "megaphone-news"
  | "book-study"
  | "heart-health"
  | "scale-balance"
  | "smartphone-screen"
  | "battery-power"
  | "gear-engine";

export interface SemanticAnalysis {
  icon: SemanticIconId;
  shortLabel: string;
  accentColor: string;
  isPhysicalHardware: boolean;
}

const KEYWORD_RULES: Array<{
  pattern: RegExp;
  icon: SemanticIconId;
  shortLabel: string;
  accentColor: string;
  isHardware?: boolean;
}> = [
  {
    pattern: /impuesto|tributo|hacienda|iva|irpf|fiscal|multa|dinero|moneda|billete|salario|sueldo|ahorro|presupuesto|inflaci|precio|caro|barato|gasto|deuda|econom|riqueza|capital/,
    icon: "taxes-coins",
    shortLabel: "Economía",
    accentColor: "#eab308",
  },
  {
    pattern: /banco|bóveda|boveda|crédito|credito|hipoteca|préstamo|prestamo|reserva|fondo/,
    icon: "bank-vault",
    shortLabel: "Finanzas",
    accentColor: "#38bdf8",
  },
  {
    pattern: /vivienda|casa|hogar|piso|alquiler|inmobili|edificio|techo|propiedad|barrio/,
    icon: "house-key",
    shortLabel: "Vivienda",
    accentColor: "#f97316",
  },
  {
    pattern: /seguridad|protecc|candado|escudo|vigilancia|policía|policia|defensa|frontera|privacidad|ciber|riesgo|peligro|alerta|amenaza/,
    icon: "shield-lock",
    shortLabel: "Seguridad",
    accentColor: "#22c55e",
  },
  {
    pattern: /ley|leyes|norma|regla|endurec|prohib|sanci|juez|juicio|justicia|tribunal|pena|código|codigo|decreto|legal|gobierno|estado|polític/,
    icon: "law-gavel",
    shortLabel: "Normativa",
    accentColor: "#ef4444",
  },
  {
    pattern: /desigualdad|equilibrio|balanza|derecho|compar|frente a|justo|reparto/,
    icon: "scale-balance",
    shortLabel: "Equilibrio",
    accentColor: "#a855f7",
  },
  {
    pattern: /caída|caida|baja|descenso|crisis|recesi|pérdida|perdida|colapso|desplome/,
    icon: "chart-drop",
    shortLabel: "Descenso",
    accentColor: "#ef4444",
  },
  {
    pattern: /crecim|sube|aument|porcentaje|%|estadíst|dato|métrica|cifra|récord|record|mercado|venta/,
    icon: "chart-rise",
    shortLabel: "Crecimiento",
    accentColor: "#38bdf8",
  },
  {
    pattern: /historia|siglo|pasado|antiguo|guerra|imperio|origen|época|epoca|revoluci|crónica|cronica/,
    icon: "history-scroll",
    shortLabel: "Historia",
    accentColor: "#f59e0b",
  },
  {
    pattern: /tiempo|reloj|minuto|hora|plazo|espera|procrastin|futuro|prisa|ritmo|constancia/,
    icon: "clock-time",
    shortLabel: "Tiempo",
    accentColor: "#38bdf8",
  },
  {
    pattern: /pantalla|oled|smartphone|teléfono|telefono|móvil|movil|cámara|camara/,
    icon: "smartphone-screen",
    shortLabel: "Pantalla",
    accentColor: "#38bdf8",
    isHardware: true,
  },
  {
    pattern: /batería|bateria|celda|carga|autonomía|autonomia|litio/,
    icon: "battery-power",
    shortLabel: "Batería",
    accentColor: "#22c55e",
    isHardware: true,
  },
  {
    pattern: /motor|pistón|piston|engranaje|mecánic|mecanica|hardware|placa|circuito|pieza|máquina|maquina/,
    icon: "gear-engine",
    shortLabel: "Mecanismo",
    accentColor: "#f97316",
    isHardware: true,
  },
  {
    pattern: /chip|procesador|neuronal|ia\b|inteligencia artificial|algoritmo|software|código|digital|red\b/,
    icon: "cpu-chip",
    shortLabel: "Procesamiento",
    accentColor: "#a855f7",
    isHardware: true,
  },
  {
    pattern: /energía|energia|eléctric|electric|potencia|rayo|chispa|voltaje/,
    icon: "energy-bolt",
    shortLabel: "Energía",
    accentColor: "#facc15",
  },
  {
    pattern: /fuego|calor|volcán|volcan|lava|magma|temperatura|incendio|presión|presion/,
    icon: "flame-alert",
    shortLabel: "Presión",
    accentColor: "#ef4444",
  },
  {
    pattern: /planeta|mundo|global|tierra|clima|país|pais|nación|nacion|viaje|europa|ciudad/,
    icon: "globe-world",
    shortLabel: "Global",
    accentColor: "#38bdf8",
  },
  {
    pattern: /sociedad|personas|ciudadan|población|poblacion|trabajo|empleo|equipo|comunidad|gente|familia/,
    icon: "people-society",
    shortLabel: "Sociedad",
    accentColor: "#38bdf8",
  },
  {
    pattern: /noticia|medios|anuncio|comunic|voz|mensaje|opinión|opinion|debate|redes/,
    icon: "megaphone-news",
    shortLabel: "Impacto",
    accentColor: "#f97316",
  },
  {
    pattern: /educación|educacion|estudio|aprender|libro|escuela|colegio|conocimiento|lectura/,
    icon: "book-study",
    shortLabel: "Educación",
    accentColor: "#22c55e",
  },
  {
    pattern: /salud|cuerpo|célula|celula|vida|corazón|corazon|medicina|bienestar|estrés|estres/,
    icon: "heart-health",
    shortLabel: "Salud",
    accentColor: "#ef4444",
  },
  {
    pattern: /idea|mente|cerebro|pensar|enfoque|atención|atencion|psicolog|hábito|habito|decisión|decision/,
    icon: "brain-idea",
    shortLabel: "Mente",
    accentColor: "#facc15",
  },
  {
    pattern: /ciudad|urbano|calle|infraestructura|industria|fábrica|fabrica/,
    icon: "city-building",
    shortLabel: "Ciudad",
    accentColor: "#64748b",
  },
  {
    pattern: /éxito|exito|meta|impulso|despegue|avance|innovaci|futuro|objetivo|resultado/,
    icon: "rocket-launch",
    shortLabel: "Impulso",
    accentColor: "#22c55e",
  },
];

export function analyzeSentenceSemantics(text: string, fallbackIndex = 0): SemanticAnalysis {
  const lower = text.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(lower)) {
      return {
        icon: rule.icon,
        shortLabel: rule.shortLabel,
        accentColor: rule.accentColor,
        isPhysicalHardware: Boolean(rule.isHardware),
      };
    }
  }

  const fallbacks: Array<{ icon: SemanticIconId; label: string; color: string }> = [
    { icon: "brain-idea", label: "Concepto clave", color: "#38bdf8" },
    { icon: "chart-rise", label: "Evolución", color: "#22c55e" },
    { icon: "people-society", label: "Impacto", color: "#a855f7" },
    { icon: "scale-balance", label: "Factor clave", color: "#f59e0b" },
    { icon: "clock-time", label: "Proceso", color: "#38bdf8" },
    { icon: "rocket-launch", label: "Resultado", color: "#ef4444" },
  ];
  const fb = fallbacks[fallbackIndex % fallbacks.length];
  return {
    icon: fb.icon,
    shortLabel: fb.label,
    accentColor: fb.color,
    isPhysicalHardware: false,
  };
}

export function isHardwareBreakdownTopic(text: string): boolean {
  const lower = text.toLowerCase();
  return /smartphone|teléfono|telefono|móvil|movil|ordenador|computadora|procesador|pantalla oled|batería|bateria|motor|pistón|piston|cámara fotográfica|dron|avión|vehículo|coche|hardware|dispositivo/.test(
    lower
  );
}

/**
 * Removes Markdown syntax (**, *, #, _, `, [text](url), bullet prefixes)
 * so raw asterisks or hashtags never appear in titles, subtitles, or TTS.
 */
export function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]+/g, "")
    .replace(/(^|\n)\s*#{1,6}\s*/g, "$1")
    .replace(/(^|\n)\s*[-•]\s+/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/**
 * Truncates text cleanly on word boundaries without ever slicing a word in half.
 */
export function smartTruncateAtWord(text: string, maxChars: number): string {
  const clean = stripMarkdown(text).replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > Math.floor(maxChars * 0.45)) {
    return `${slice.slice(0, lastSpace).replace(/[,:;.-]+$/, "")}...`;
  }
  return `${slice.replace(/[,:;.-]+$/, "")}...`;
}

const TRAILING_STOP_WORDS = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al",
  "en", "por", "para", "con", "sin", "sobre", "entre", "que", "y", "o", "a",
  "cómo", "como", "su", "sus", "este", "esta", "ese", "esa",
]);

/**
 * Extracts a concise, complete 3-6 word title from a sentence without cutting words
 * or ending on a dangling article/preposition.
 */
export function extractConciseTitle(sentence: string, fallback: string): string {
  const clean = stripMarkdown(sentence).replace(/[.!?]+$/, "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  const words = clean.split(" ");
  if (words.length <= 5) return clean;
  let end = 5;
  while (end < Math.min(words.length, 7) && TRAILING_STOP_WORDS.has(words[end - 1].toLowerCase())) {
    end++;
  }
  while (end > 2 && TRAILING_STOP_WORDS.has(words[end - 1].toLowerCase())) {
    end--;
  }
  return words.slice(0, end).join(" ");
}

interface StickerIconProps {
  icon: SemanticIconId;
  size?: number;
  variant?: "sticker" | "neon";
  accentColor?: string;
}

/**
 * Renders rich semantic vector illustrations in either "sticker" mode (thick black outline,
 * white sticker backing, solid offset shadow for flat-explainer) or "neon" mode (for dark UIs).
 */
export const SemanticVectorIcon: React.FC<StickerIconProps> = ({
  icon,
  size = 240,
  variant = "sticker",
  accentColor = "#E63926",
}) => {
  const isSticker = variant === "sticker";
  const stroke = isSticker ? "#111111" : "#ffffff";
  const sw = isSticker ? 5.5 : 4;
  const fillPrimary = isSticker ? accentColor : accentColor;
  const fillSecondary = isSticker ? "#FFFFFF" : "rgba(255,255,255,0.16)";
  const fillWarm = isSticker ? "#FACC15" : "#facc15";
  const fillCool = isSticker ? "#38BDF8" : "#38bdf8";

  return (
    <div
      style={{
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: isSticker ? 36 : 24,
        backgroundColor: isSticker ? "#FFFFFF" : "rgba(15, 23, 42, 0.72)",
        border: isSticker ? "6px solid #111111" : `3px solid ${accentColor}`,
        boxShadow: isSticker
          ? "12px 14px 0px #111111"
          : `0 14px 32px rgba(0,0,0,0.45)`,
        padding: size * 0.12,
        flexShrink: 0,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {icon === "taxes-coins" && (
          <>
            <rect x="16" y="22" width="60" height="76" rx="10" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            <line x1="28" y1="40" x2="64" y2="40" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <line x1="28" y1="54" x2="54" y2="54" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <circle cx="78" cy="74" r="26" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <text x="78" y="84" textAnchor="middle" fill={stroke} fontSize="30" fontWeight="900">$</text>
          </>
        )}

        {icon === "bank-vault" && (
          <>
            <polygon points="60,14 106,40 14,40" fill={fillPrimary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="20" y="40" width="80" height="54" rx="6" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            <line x1="36" y1="46" x2="36" y2="88" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <line x1="60" y1="46" x2="60" y2="88" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <line x1="84" y1="46" x2="84" y2="88" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <rect x="12" y="94" width="96" height="12" rx="5" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
          </>
        )}

        {icon === "house-key" && (
          <>
            <polygon points="60,16 104,52 16,52" fill={fillPrimary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="24" y="52" width="72" height="50" rx="6" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            <rect x="48" y="68" width="24" height="34" rx="4" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <circle cx="88" cy="84" r="14" fill={fillCool} stroke={stroke} strokeWidth={sw} />
          </>
        )}

        {icon === "shield-lock" && (
          <>
            <path
              d="M60 12 L98 26 V56 C98 82 78 98 60 108 C42 98 22 82 22 56 V26 L60 12 Z"
              fill={fillPrimary}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <rect x="44" y="54" width="32" height="26" rx="6" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <path d="M50 54 V44 C50 38 70 38 70 44 V54" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          </>
        )}

        {icon === "law-gavel" && (
          <>
            <rect x="20" y="90" width="80" height="14" rx="6" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            <g transform="rotate(-35 55 48)">
              <rect x="30" y="24" width="52" height="26" rx="8" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
              <rect x="51" y="50" width="12" height="44" rx="5" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            </g>
          </>
        )}

        {icon === "scale-balance" && (
          <>
            <line x1="60" y1="20" x2="60" y2="98" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <rect x="34" y="96" width="52" height="10" rx="5" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <line x1="22" y1="36" x2="98" y2="30" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <path d="M12 66 Q22 82 34 66 Z" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <path d="M86 60 Q98 76 108 60 Z" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <line x1="22" y1="36" x2="12" y2="66" stroke={stroke} strokeWidth={3.5} />
            <line x1="22" y1="36" x2="34" y2="66" stroke={stroke} strokeWidth={3.5} />
            <line x1="98" y1="30" x2="86" y2="60" stroke={stroke} strokeWidth={3.5} />
            <line x1="98" y1="30" x2="108" y2="60" stroke={stroke} strokeWidth={3.5} />
          </>
        )}

        {icon === "chart-rise" && (
          <>
            <rect x="16" y="70" width="18" height="32" rx="5" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <rect x="44" y="52" width="18" height="50" rx="5" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <rect x="72" y="34" width="18" height="68" rx="5" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <path d="M18 54 L48 34 L70 40 L98 16" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="104,12 86,14 98,28" fill={fillPrimary} stroke={stroke} strokeWidth={3.5} strokeLinejoin="round" />
          </>
        )}

        {icon === "chart-drop" && (
          <>
            <rect x="16" y="28" width="18" height="74" rx="5" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <rect x="44" y="48" width="18" height="54" rx="5" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <rect x="72" y="70" width="18" height="32" rx="5" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <path d="M18 22 L52 48 L72 44 L98 84" stroke={fillPrimary} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="104,92 86,86 100,72" fill={fillPrimary} stroke={stroke} strokeWidth={3.5} strokeLinejoin="round" />
          </>
        )}

        {icon === "clock-time" && (
          <>
            <circle cx="60" cy="62" r="42" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            <circle cx="60" cy="62" r="32" fill={fillWarm} stroke={stroke} strokeWidth={3.5} />
            <line x1="60" y1="62" x2="60" y2="38" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <line x1="60" y1="62" x2="80" y2="70" stroke={fillPrimary} strokeWidth={sw} strokeLinecap="round" />
            <rect x="46" y="10" width="28" height="10" rx="4" fill={fillPrimary} stroke={stroke} strokeWidth={4} />
          </>
        )}

        {icon === "history-scroll" && (
          <>
            <rect x="26" y="20" width="68" height="80" rx="12" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <rect x="18" y="16" width="84" height="16" rx="8" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <rect x="18" y="88" width="84" height="16" rx="8" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <line x1="40" y1="48" x2="80" y2="48" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
            <line x1="40" y1="64" x2="72" y2="64" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          </>
        )}

        {icon === "brain-idea" && (
          <>
            <path
              d="M60 16 C38 16 26 32 26 50 C26 62 34 72 42 78 V90 H78 V78 C86 72 94 62 94 50 C94 32 82 16 60 16 Z"
              fill={fillWarm}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <rect x="44" y="92" width="32" height="12" rx="5" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <path d="M52 54 L60 40 L68 54" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {icon === "cpu-chip" && (
          <>
            <rect x="28" y="28" width="64" height="64" rx="12" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <rect x="42" y="42" width="36" height="36" rx="6" fill={fillWarm} stroke={stroke} strokeWidth={4} />
            {[38, 60, 82].map((p) => (
              <React.Fragment key={p}>
                <line x1={p} y1="14" x2={p} y2="28" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
                <line x1={p} y1="92" x2={p} y2="106" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
                <line x1="14" y1={p} x2="28" y2={p} stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
                <line x1="92" y1={p} x2="106" y2={p} stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
              </React.Fragment>
            ))}
          </>
        )}

        {icon === "globe-world" && (
          <>
            <circle cx="60" cy="60" r="42" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <ellipse cx="60" cy="60" rx="20" ry="42" stroke={stroke} strokeWidth={4} />
            <line x1="18" y1="60" x2="102" y2="60" stroke={stroke} strokeWidth={4} />
            <path d="M26 38 Q60 46 94 38" stroke={stroke} strokeWidth={4} />
            <path d="M26 82 Q60 74 94 82" stroke={stroke} strokeWidth={4} />
          </>
        )}

        {icon === "energy-bolt" && (
          <polygon
            points="68,12 28,66 56,66 48,108 92,50 64,50"
            fill={fillWarm}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        )}

        {icon === "flame-alert" && (
          <>
            <path
              d="M60 12 C78 34 94 50 94 72 C94 92 78 106 60 106 C42 106 26 92 26 72 C26 52 44 38 48 26 C54 34 56 36 60 12 Z"
              fill={fillPrimary}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <path
              d="M60 54 C68 66 74 74 74 84 C74 92 68 98 60 98 C52 98 46 92 46 84 C46 74 54 66 60 54 Z"
              fill={fillWarm}
              stroke={stroke}
              strokeWidth={4}
            />
          </>
        )}

        {icon === "rocket-launch" && (
          <>
            <path
              d="M60 14 C78 30 82 60 76 84 H44 C38 60 42 30 60 14 Z"
              fill={fillSecondary}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <circle cx="60" cy="48" r="10" fill={fillCool} stroke={stroke} strokeWidth={4} />
            <polygon points="44,64 24,84 44,84" fill={fillPrimary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="76,64 96,84 76,84" fill={fillPrimary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M50 86 L60 108 L70 86 Z" fill={fillWarm} stroke={stroke} strokeWidth={4} strokeLinejoin="round" />
          </>
        )}

        {icon === "people-society" && (
          <>
            <circle cx="42" cy="42" r="14" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <path d="M18 92 C18 70 66 70 66 92 Z" fill={fillCool} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="78" cy="46" r="13" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <path d="M56 94 C56 74 100 74 100 94 Z" fill={fillPrimary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          </>
        )}

        {icon === "megaphone-news" && (
          <>
            <polygon points="24,52 84,26 84,88 24,66" fill={fillPrimary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="84" y="22" width="12" height="70" rx="6" fill={fillWarm} stroke={stroke} strokeWidth={sw} />
            <rect x="34" y="68" width="14" height="28" rx="5" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
          </>
        )}

        {icon === "book-study" && (
          <>
            <path d="M18 26 Q38 18 60 30 V96 Q38 86 18 94 Z" fill={fillSecondary} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M102 26 Q82 18 60 30 V96 Q82 86 102 94 Z" fill={fillWarm} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          </>
        )}

        {icon === "heart-health" && (
          <path
            d="M60 100 C26 78 16 54 16 38 C16 24 28 16 40 16 C50 16 56 22 60 28 C64 22 70 16 80 16 C92 16 104 24 104 38 C104 54 94 78 60 100 Z"
            fill={fillPrimary}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        )}

        {icon === "smartphone-screen" && (
          <>
            <rect x="32" y="14" width="56" height="92" rx="12" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <rect x="40" y="26" width="40" height="62" rx="6" fill={fillSecondary} stroke={stroke} strokeWidth={3.5} />
            <circle cx="60" cy="96" r="4" fill={stroke} />
          </>
        )}

        {icon === "battery-power" && (
          <>
            <rect x="48" y="12" width="24" height="10" rx="4" fill={fillSecondary} stroke={stroke} strokeWidth={4} />
            <rect x="30" y="22" width="60" height="84" rx="10" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            <rect x="38" y="48" width="44" height="50" rx="6" fill="#22C55E" stroke={stroke} strokeWidth={3.5} />
          </>
        )}

        {icon === "gear-engine" && (
          <>
            <circle cx="60" cy="60" r="34" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <circle cx="60" cy="60" r="14" fill={fillSecondary} stroke={stroke} strokeWidth={sw} />
            {[0, 45, 90, 135].map((deg) => (
              <rect
                key={deg}
                x="53"
                y="12"
                width="14"
                height="96"
                rx="4"
                fill="none"
                stroke={stroke}
                strokeWidth={4}
                transform={`rotate(${deg} 60 60)`}
              />
            ))}
          </>
        )}

        {icon === "city-building" && (
          <>
            <rect x="18" y="42" width="34" height="64" rx="4" fill={fillCool} stroke={stroke} strokeWidth={sw} />
            <rect x="52" y="20" width="50" height="86" rx="4" fill={fillPrimary} stroke={stroke} strokeWidth={sw} />
            <rect x="64" y="34" width="10" height="12" fill={fillWarm} stroke={stroke} strokeWidth={3} />
            <rect x="82" y="34" width="10" height="12" fill={fillWarm} stroke={stroke} strokeWidth={3} />
            <rect x="64" y="58" width="10" height="12" fill={fillWarm} stroke={stroke} strokeWidth={3} />
            <rect x="82" y="58" width="10" height="12" fill={fillWarm} stroke={stroke} strokeWidth={3} />
          </>
        )}
      </svg>
    </div>
  );
};
