import fs from "node:fs";
import path from "node:path";
import { StyleId } from "../src/types/video";
import { callAITextPrompt, extractJsonObject, hasAIKey } from "./aiDirector";

const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, "data");
const IDEAS_HISTORY_PATH = path.resolve(DATA_DIR, "ideas-history.json");
const SERIES_MEMORY_PATH = path.resolve(DATA_DIR, "series-memory.json");

export const ROTATING_IDEA_CATEGORIES = [
  "Finanzas personales, alquiler y trucos de ahorro en España",
  "Psicología humana, trucos mentales y lenguaje corporal",
  "Ciencia extrema y datos alucinantes del espacio o el cuerpo",
  "Derechos del consumidor, multas poco conocidas y leyes en España",
  "Tecnología oculta, IA y funciones secretas del móvil",
  "Historia oculta, robos famosos y eventos inexplicables",
  "Salud, sueño y hábitos cotidianos con impacto real",
  "Mundo laboral, salarios reales y profesiones curiosas",
  "Supervivencia extrema y escenarios de qué pasaría si",
  "Curiosidades de países, comida y récords del mundo",
] as const;

export interface IdeasHistoryStore {
  rotationIndex: number;
  hookArchetypeIndex?: number;
  recentIdeas: string[];
}

export interface SeriesMemoryStore {
  dayNumber: number;
  physicalState: string;
  progressPercent: number;
  lastEpisodeSummary: string;
  protagonistName: string;
  jerseyNumber: string;
  jerseyColor: string;
  handle: string;
  yesterdayWinner: string;
  updatedAt: string;
}

const DEFAULT_IDEAS_HISTORY: IdeasHistoryStore = {
  rotationIndex: 0,
  hookArchetypeIndex: 0,
  recentIdeas: [],
};

const DEFAULT_SERIES_MEMORY: SeriesMemoryStore = {
  dayNumber: 1,
  physicalState: "Con ojeras tras el turno de pizzería nocturno",
  progressPercent: 22,
  lastEpisodeSummary:
    "Axel falló un gol fácil y recibió un balonazo viral de su rival.\nDescubrió un maletín sospechoso frente a los vestuarios y tiene 90 días para subir.",
  protagonistName: "Axel",
  jerseyNumber: "13",
  jerseyColor: "#84cc16",
  handle: "@elmurodelfilial",
  yesterdayWinner: "Madrugar a las 6 con Manolo",
  updatedAt: new Date().toISOString(),
};

const SPANISH_STOPWORDS = new Set([
  "para", "como", "desde", "hasta", "entre", "contra", "hacia", "segun",
  "cuando", "donde", "porque", "aunque", "sobre", "toda", "todas", "todo",
  "todos", "esta", "este", "estos", "estas", "pero", "unos", "unas", "solo",
  "puede", "pueden", "hacer", "hace", "cada", "mas", "menos", "espana", "espaa",
  "como", "cual", "quien", "algo", "nada", "antes", "despues", "aqui", "alli",
  "tiene", "tienen", "sin", "con", "del", "las", "los", "una", "uno", "por",
]);

export function stripEmojis(text: string): string {
  return String(text ?? "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractIdeaKeywords(text: string): string[] {
  const clean = stripEmojis(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const tokens = clean.split(/[^a-z0-9]+/).filter(
    (w) => w.length >= 4 && !SPANISH_STOPWORDS.has(w)
  );
  return [...new Set(tokens)];
}

export function countKeywordOverlap(ideaA: string, ideaB: string): number {
  const setA = new Set(extractIdeaKeywords(ideaA));
  const tokensB = extractIdeaKeywords(ideaB);
  let matches = 0;
  for (const w of tokensB) {
    if (setA.has(w)) matches++;
  }
  return matches;
}

export function isIdeaTooSimilar(candidate: string, historyList: string[]): boolean {
  const normCandidate = stripEmojis(candidate).toLowerCase();
  for (const prev of historyList) {
    const normPrev = stripEmojis(prev).toLowerCase();
    if (!normPrev) continue;
    if (normCandidate === normPrev) return true;
    if (countKeywordOverlap(normCandidate, normPrev) > 2) {
      return true;
    }
  }
  return false;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readIdeasHistory(): IdeasHistoryStore {
  ensureDataDir();
  if (!fs.existsSync(IDEAS_HISTORY_PATH)) {
    fs.writeFileSync(IDEAS_HISTORY_PATH, JSON.stringify(DEFAULT_IDEAS_HISTORY, null, 2), "utf8");
    return { ...DEFAULT_IDEAS_HISTORY, recentIdeas: [] };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(IDEAS_HISTORY_PATH, "utf8")) as Partial<IdeasHistoryStore>;
    return {
      rotationIndex: Number.isFinite(Number(raw.rotationIndex)) ? Math.max(0, Number(raw.rotationIndex)) : 0,
      hookArchetypeIndex: Number.isFinite(Number(raw.hookArchetypeIndex))
        ? Math.max(0, Number(raw.hookArchetypeIndex))
        : 0,
      recentIdeas: Array.isArray(raw.recentIdeas)
        ? raw.recentIdeas.map((s) => stripEmojis(String(s))).filter(Boolean).slice(-50)
        : [],
    };
  } catch {
    return { ...DEFAULT_IDEAS_HISTORY, recentIdeas: [] };
  }
}

export function writeIdeasHistory(next: IdeasHistoryStore): IdeasHistoryStore {
  ensureDataDir();
  const sanitized: IdeasHistoryStore = {
    rotationIndex: Math.max(0, Math.floor(Number(next.rotationIndex) || 0)),
    hookArchetypeIndex: Math.max(0, Math.floor(Number(next.hookArchetypeIndex) || 0)),
    recentIdeas: (next.recentIdeas || []).map((s) => stripEmojis(String(s))).filter(Boolean).slice(-50),
  };
  fs.writeFileSync(IDEAS_HISTORY_PATH, JSON.stringify(sanitized, null, 2), "utf8");
  return sanitized;
}

export function readSeriesMemory(): SeriesMemoryStore {
  ensureDataDir();
  if (!fs.existsSync(SERIES_MEMORY_PATH)) {
    fs.writeFileSync(SERIES_MEMORY_PATH, JSON.stringify(DEFAULT_SERIES_MEMORY, null, 2), "utf8");
    return { ...DEFAULT_SERIES_MEMORY };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(SERIES_MEMORY_PATH, "utf8")) as Partial<SeriesMemoryStore>;
    return {
      dayNumber: Math.max(1, Number(raw.dayNumber) || 1),
      physicalState: stripEmojis(String(raw.physicalState || DEFAULT_SERIES_MEMORY.physicalState)),
      progressPercent: Math.max(0, Math.min(100, Number(raw.progressPercent ?? 22))),
      lastEpisodeSummary: String(raw.lastEpisodeSummary || DEFAULT_SERIES_MEMORY.lastEpisodeSummary).trim(),
      protagonistName: stripEmojis(String(raw.protagonistName || "Axel")),
      jerseyNumber: stripEmojis(String(raw.jerseyNumber || "13")),
      jerseyColor: String(raw.jerseyColor || "#84cc16"),
      handle: String(raw.handle || "@elmurodelfilial"),
      yesterdayWinner: stripEmojis(String(raw.yesterdayWinner || DEFAULT_SERIES_MEMORY.yesterdayWinner)),
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
    };
  } catch {
    return { ...DEFAULT_SERIES_MEMORY };
  }
}

export function writeSeriesMemory(patch: Partial<SeriesMemoryStore>): SeriesMemoryStore {
  const current = readSeriesMemory();
  const merged: SeriesMemoryStore = {
    ...current,
    ...patch,
    dayNumber: Math.max(1, Number(patch.dayNumber ?? current.dayNumber) || 1),
    progressPercent: Math.max(0, Math.min(100, Number(patch.progressPercent ?? current.progressPercent) || 22)),
    physicalState: stripEmojis(String(patch.physicalState ?? current.physicalState)),
    lastEpisodeSummary: String(patch.lastEpisodeSummary ?? current.lastEpisodeSummary).trim(),
    updatedAt: new Date().toISOString(),
  };
  ensureDataDir();
  fs.writeFileSync(SERIES_MEMORY_PATH, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}

const OFFLINE_IDEA_POOL: Record<number, string[]> = {
  0: [
    "Tres gastos fantasma en tu recibo bancario que suman 940 euros al año en España",
    "La cláusula oculta de fianza que el 70% de inquilinos paga sin reclamar",
    "Por qué dividir la nómina en tres cuentas frena el gasto impulsivo en 30 días",
    "El error con el tramo de IRPF que reduce tu paga extra sin aviso",
  ],
  1: [
    "El truco de silencio de cuatro segundos que desarma cualquier negociación difícil",
    "Por qué recordar el nombre al despedirte multiplica la confianza en cinco minutos",
    "Tres microgestos con las manos que delatan nervios antes de hablar",
    "El efecto Zeigarnik que explica por qué no olvidas tareas sin cerrar",
  ],
  2: [
    "Qué pasa exactamente en tus pulmones tras respirar aire marciano diez segundos",
    "Por qué tu corazón bombea siete mil litros diarios sin descanso consciente",
    "El metal líquido que flota en lunas heladas más allá de Saturno",
    "Cómo logra tu cerebro borrar recuerdos irrelevantes mientras duermes profundo",
  ],
  3: [
    "La multa oculta de doscientos euros por llevar mal colocada la baliza de emergencia",
    "Tu derecho a cobrar indemnización automática tras un retraso aéreo superior a tres horas",
    "Qué compras online puedes devolver sin embalaje original en los primeros catorce días",
    "El plazo legal exacto para reclamar cargos duplicados en tarjeta sin coste",
  ],
  4: [
    "El ajuste oculto en tu teléfono que bloquea micrófonos sospechosos en segundo plano",
    "Cómo detectar en tres segundos una llamada clonada con voz sintética",
    "La función secreta del modo avión que duplica la velocidad de carga nocturna",
    "Tres permisos olvidados de aplicaciones que agotan el 35% de tu batería",
  ],
  5: [
    "El robo imposible de cincuenta millones en diamantes sin disparar ni una alarma",
    "La carta cifrada encontrada cien años después dentro de un faro abandonado",
    "Cómo desapareció un tren completo con lingotes en un túnel europeo en 1945",
    "El falso millonario que vendió dos veces la Torre Eiffel a chatarreros",
  ],
  6: [
    "Por qué cenar noventa minutos antes de dormir duplica el descanso profundo",
    "Qué ocurre con tu glucosa si caminas doce minutos justo después de comer",
    "El impacto de mirar luz natural diez minutos al despertar sobre el cortisol",
    "Por qué el último café después de las tres arruina la fase REM",
  ],
  7: [
    "Cuánto cobra al mes un buzo de saturación trabajando bajo el mar del Norte",
    "La profesión poco conocida en puertos españoles que supera los cinco mil euros",
    "Qué habilidades prácticas reemplazan títulos universitarios en tecnología industrial",
    "El trabajo estacional en parques eólicos que concentra ingresos anuales en seis meses",
  ],
  8: [
    "Qué harías si quedases atrapado cuarenta horas en un ascensor sin señal",
    "Cómo sobrevivir setenta y dos horas perdido en montaña nevada sin mechero",
    "Qué pasa si falla toda la red eléctrica europea durante cinco días seguidos",
    "La regla de tres minutos que decide si sales ileso de un coche sumergido",
  ],
  9: [
    "El país europeo donde es ilegal quedarse sin combustible dentro de la autopista",
    "Por qué Japón numera las manzanas por orden de construcción y no las calles",
    "El alimento cotidiano que cuesta cuatro veces más en Corea que en Valencia",
    "El récord mundial de apnea bajo hielo sin traje térmico que superó dos minutos",
  ],
};

function pickOfflineIdea(catIdx: number, forbiddenList: string[]): string {
  const candidates = OFFLINE_IDEA_POOL[catIdx % 10] || OFFLINE_IDEA_POOL[0];
  for (const cand of candidates) {
    if (!isIdeaTooSimilar(cand, forbiddenList)) {
      return cand;
    }
  }
  return `${candidates[0]} (${Math.floor(Math.random() * 90 + 10)} horas clave)`;
}

async function generateSingleIdeaForCategory(params: {
  category: string;
  catIndex: number;
  styleId: StyleId;
  avoidIdeas: string[];
  seriesMemory?: SeriesMemoryStore;
  extraAvoidTokens?: string[];
}): Promise<string> {
  const { category, catIndex, styleId, avoidIdeas, seriesMemory, extraAvoidTokens = [] } = params;

  if (styleId === "cartoon-series" && seriesMemory) {
    const prompt = `Eres guionista de la serie diaria vertical "@elmurodelfilial" ("cartoon-series").
CONTINUIDAD ACTUAL (./data/series-memory.json):
- Día actual: Día ${seriesMemory.dayNumber} -> próximo episodio: Día ${seriesMemory.dayNumber + 1}
- Protagonista: ${seriesMemory.protagonistName} (dorsal ${seriesMemory.jerseyNumber})
- Estado físico actual: ${seriesMemory.physicalState}
- Progreso actual hacia el primer equipo: ${seriesMemory.progressPercent}%
- Resumen del episodio anterior: ${seriesMemory.lastEpisodeSummary}
- Voto ganador de ayer: ${seriesMemory.yesterdayWinner}
- Giro temático sugerido para hoy: ${category}

EVITA REPETIR ESTAS IDEAS RECIENTES:
${avoidIdeas.slice(-30).map((i) => `- ${i}`).join("\n") || "- Ninguna todavía"}

Devuelve ÚNICAMENTE un JSON válido:
{ "idea": "Premisa concreta de 1 frase (10-16 palabras) que continúe la historia en el Día ${seriesMemory.dayNumber + 1}, sin emojis y con gancho directo" }`;

    const raw = await callAITextPrompt(prompt, {
      maxTokens: 300,
      temperature: 0.95,
      responseMimeType: "application/json",
    });
    const parsed = raw ? extractJsonObject(raw) : null;
    const candidate = parsed?.idea ? stripEmojis(String(parsed.idea)) : "";
    if (candidate.length >= 16) return candidate;
    return `Día ${seriesMemory.dayNumber + 1}: ${seriesMemory.protagonistName} afronta consecuencias tras ${seriesMemory.yesterdayWinner.toLowerCase()} con ${seriesMemory.progressPercent}% de progreso`;
  }

  const avoidSample = avoidIdeas.slice(-30);
  const styleHint =
    styleId === "roblox-story"
      ? "Adáptala a un misterio o reto escolar/urbano emocionante (puedes escribir la idea clara para adaptar a Roblox Story)."
      : styleId === "what-happens-if"
      ? "Enfócala como un escenario extremo de ¿Qué pasaría si...? con plazo o consecuencia física real."
      : "Enfócala para vídeo corto viral en España con dato concreto, cifra o situación sorprendente.";

  const prompt = `Genera UNA idea única, específica y muy atractiva para un vídeo vertical corto (YouTube Shorts / TikTok / Reels).
CATEGORÍA OBLIGATORIA: "${category}"
INSTRUCCIÓN DE ESTILO: ${styleHint}

LISTA DE ÚLTIMAS 30 IDEAS PROHIBIDAS (NO repitas ningún tema, ángulo ni protagonista):
${avoidSample.map((i) => `- ${i}`).join("\n") || "- Ninguna"}
${extraAvoidTokens.length > 0 ? `\nPALABRAS COLISIONADAS A EVITAR ESTRICTAMENTE: ${extraAvoidTokens.join(", ")}` : ""}

REGLAS ESTRICTAS:
1. SIN EMOJIS bajo ningún concepto.
2. NUNCA empieces con clichés como "La verdad sobre", "Estos datos concretos", "Este cálculo rápido", "Esto es lo que cambia", "En este vídeo" ni "¿Sabías que".
3. Máximo 18 palabras, concreta, visual y con dato o conflicto curioso.

Devuelve ÚNICAMENTE un JSON válido:
{ "idea": "texto limpio de la idea sin emojis" }`;

  const raw = await callAITextPrompt(prompt, {
    maxTokens: 320,
    temperature: 0.95,
    responseMimeType: "application/json",
  });
  const parsed = raw ? extractJsonObject(raw) : null;
  const candidate = parsed?.idea ? stripEmojis(String(parsed.idea)) : "";
  if (candidate.length >= 14) return candidate;
  return pickOfflineIdea(catIndex, avoidIdeas);
}

export async function generateRotatingIdeas(params: {
  count?: number;
  styleId?: StyleId;
}): Promise<{
  ideas: string[];
  categoriesUsed: string[];
  rotationIndex: number;
  usedAI: boolean;
  seriesMemory?: SeriesMemoryStore;
}> {
  const count = Math.max(1, Math.min(5, Math.round(params.count || 1)));
  const styleId = params.styleId || "flat-explainer";
  const history = readIdeasHistory();
  const seriesMemory = styleId === "cartoon-series" ? readSeriesMemory() : undefined;

  const generated: string[] = [];
  const categoriesUsed: string[] = [];
  let currentRotation = history.rotationIndex;
  const rollingForbidden = [...history.recentIdeas];
  const usedAI = hasAIKey();

  for (let i = 0; i < count; i++) {
    const catIdx = (currentRotation + i) % ROTATING_IDEA_CATEGORIES.length;
    const category = ROTATING_IDEA_CATEGORIES[catIdx];
    categoriesUsed.push(category);

    let idea = await generateSingleIdeaForCategory({
      category,
      catIndex: catIdx,
      styleId,
      avoidIdeas: rollingForbidden,
      seriesMemory: i === 0 ? seriesMemory : undefined,
    });

    // Anti-repetition check: >2 overlapping keywords with recentIdeas/batch triggers 1 retry
    if (isIdeaTooSimilar(idea, rollingForbidden)) {
      const collidingTokens = extractIdeaKeywords(idea);
      const retryIdea = await generateSingleIdeaForCategory({
        category,
        catIndex: catIdx,
        styleId,
        avoidIdeas: rollingForbidden,
        extraAvoidTokens: collidingTokens,
      });
      idea = !isIdeaTooSimilar(retryIdea, rollingForbidden)
        ? retryIdea
        : pickOfflineIdea(catIdx, rollingForbidden);
    }

    const cleanIdea = stripEmojis(idea);
    generated.push(cleanIdea);
    rollingForbidden.push(cleanIdea);
  }

  const nextRotation = (currentRotation + count) % ROTATING_IDEA_CATEGORIES.length;
  const updatedHistory = writeIdeasHistory({
    ...history,
    rotationIndex: nextRotation,
    recentIdeas: [...history.recentIdeas, ...generated].slice(-50),
  });

  return {
    ideas: generated,
    categoriesUsed,
    rotationIndex: updatedHistory.rotationIndex,
    usedAI,
    seriesMemory,
  };
}
