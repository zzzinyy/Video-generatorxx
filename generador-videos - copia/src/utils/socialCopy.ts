export interface SocialCopyOption {
  id: number;
  label: string;
  title: string;
  hashtagsText: string;
  combined: string;
}

export interface SocialCopyPackage {
  topic: string;
  hashtags: string[];
  hashtagsText: string;
  options: SocialCopyOption[];
  pinnedComment: string;
  language: "es" | "en" | "pt";
  isEnglish: boolean;
}

export function stripCopyMarkdown(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/[`~]/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(^|\s)\*(?=\S)/g, "$1")
    .replace(/(?<=\S)\*(\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const GENERIC_HOOK_PREFIX_RE =
  /^[¿¡]?(?:cuidado|atenci[oó]n(?:\s+a\s+esto)?|para\s+un\s+segundo|no\s+pases\s+de\s+largo|ojo\s+al\s+dato|ojo\s+con\s+esto|escucha\s+esto|wait|stop)\s*[:,—–-]?\s*/i;

const GENERIC_PHRASE_BRIDGE_RE =
  /^(?:casi\s+nadie\s+te\s+explica(?:\s+(?:la\s+letra\s+peque[nñ]a\s+de|lo\s+que\s+pasa\s+con|el\s+impacto\s+de|por\s+qu[eé]|c[oó]mo))?|casi\s+nadie\s+est[aá]\s+viendo(?:\s+el\s+verdadero\s+impacto\s+de)?|lo\s+que\s+est[aá]\s+pasando\s+con|detr[aá]s\s+de|sabes\s+cu[aá]nto\s+cuesta\s+de\s+verdad|mira\s+estas\s+cuentas\s+reales\s+sobre|si\s+trabajas\s+o\s+cotizas\s+en\s+espa[nñ]a,\s*as[ií]\s+te\s+afecta\s+en\s+euros\s+reales|haz\s+este\s+c[aá]lculo\s+r[aá]pido\s+sobre|esto\s+es\s+lo\s+que\s+aprueba\s+exactamente|as[ií]\s+funciona\s+por\s+dentro|lo\s+que\s+demuestran\s+los\s+estudios\s+m[eé]dicos\s+sobre|esto\s+es\s+lo\s+que\s+casi\s+nadie\s+calcula\s+bien\s+sobre|estos\s+(?:tres|cuatro)\s+datos\s+(?:reales\s+)?(?:sobre|de)|estas\s+cifras\s+(?:sobre|de)|este\s+dato\s+real\s+sobre|nobody\s+noticed\s+the\s+real\s+trap\s+inside|these\s+facts\s+about|nobody\s+believed\s+what\s+happened\s+with)\s+/i;

const GENERIC_HOOK_TAIL_RE =
  /(?:,\s*pero\s+(?:puede\s+cambiar|afecta\s+directamente|va\s+a\s+cambiar).*|\s+cuando\s+sumas\s+impuestos.*|\s*:\s*el\s+problema\s+ya\s+no\s+es.*|\s+porque\s+se\s+nota\s+directo.*|\s+y\s+c[oó]mo\s+cambia\s+el\s+boe.*|\s+y\s+por\s+qu[eé]\s+cambia\s+tu\s+d[ií]a.*|\s+te\s+hace\s+cambiar\s+un\s+h[aá]bito.*|\s+hasta\s+que\s+lo\s+ve\s+con\s+ejemplos.*|\s+explican\s+por\s+qu[eé].*|\s+va\s+\d+\s+veces\s+m[aá]s\s+r[aá]pido.*|\s+hay\s+\d+\s+datos\s+clave.*|\s+parece\s+un\s+detalle\s+menor.*|\s+until\s+(?:\d+\s+seconds\s+remained|the\s+final\s+\d+\s+seconds).*)$/i;

const NON_TOPIC_PLACEHOLDERS = new Set([
  "roblox 3d story",
  "chat story",
  "en resumen",
  "paso a paso",
  "conclusión clave",
  "conclusion clave",
  "cierre",
  "análisis en bloques",
  "analisis en bloques",
  "despiece técnico",
  "despiece tecnico",
  "casi nadie te explica",
  "lo que nadie te explicó en 60 segundos",
  "lo que nadie te explico en 60 segundos",
  "un cambio que afecta a millones de personas",
]);

function trimAtWordBoundary(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 18 ? slice.slice(0, lastSpace) : slice).trim();
}

function cleanCandidateTopic(raw: string): string {
  let clean = stripCopyMarkdown(raw)
    .replace(/^[¿¡"'«»]+/, "")
    .replace(/^(?:t[uú]|yo|contacto|narrador)\s*:\s*/i, "")
    .replace(/^(?:hazme\s+un\s+v[ií]deo\s+sobre|explica|cu[eé]ntame|guion\s+sobre|sobre)\s+/i, "")
    .trim();

  for (let i = 0; i < 3; i++) {
    const next = clean
      .replace(/^[¿¡"'«»]+/, "")
      .replace(GENERIC_HOOK_PREFIX_RE, "")
      .replace(GENERIC_PHRASE_BRIDGE_RE, "")
      .trim();
    if (next === clean) break;
    clean = next;
  }

  clean = clean
    .replace(GENERIC_HOOK_TAIL_RE, "")
    .replace(/^(?:el|la|los|las)?\s*verdadero\s+impacto\s+de\s+/i, "")
    .replace(/^(?:la\s+letra\s+peque[nñ]a\s+de)\s+/i, "")
    .replace(/^[¿¡"'«»]+/, "")
    .replace(/[.?!:,"'«»]+$/, "")
    .trim();

  return trimAtWordBoundary(clean, 68);
}

function isUsefulTopic(candidate: string): boolean {
  if (!candidate || candidate.length < 4) return false;
  const normalized = candidate
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  if (/en\s*plata/.test(normalized)) return false;
  if (NON_TOPIC_PLACEHOLDERS.has(normalized)) return false;
  if (/^(primero|segundo|tercero|cuarto|quinto|finalmente|en resumen)\b/.test(normalized)) {
    return false;
  }
  if (/^(casi nadie te explica|atencion a esto|para un segundo|no pases de largo)/.test(normalized)) {
    return false;
  }
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  return wordCount >= 1 && normalized.length >= 4;
}

function extractTopicFromScript(scriptText: string): string | null {
  const clean = stripCopyMarkdown(scriptText);
  if (!clean) return null;

  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sentence of sentences.slice(0, 3)) {
    const cleaned = cleanCandidateTopic(sentence);
    if (isUsefulTopic(cleaned)) {
      return cleaned;
    }
  }

  return null;
}

function formatMidSentenceTopic(topic: string): string {
  const words = topic.split(/\s+/).filter(Boolean);
  if (words.length === 0) return topic;
  const first = words[0];
  const isAcronym = first.length >= 2 && first === first.toUpperCase() && /[A-Z]/.test(first);
  const keepCap = /^(España|Madrid|Barcelona|Valencia|Andalucía|Galicia|Cataluña|Europa|UE|Roblox|TikTok|Google|Apple|Tesla|WhatsApp|Brasil)$/i.test(first);
  if (isAcronym || keepCap) return topic;
  return `${first.charAt(0).toLowerCase()}${first.slice(1)}${words.length > 1 ? ` ${words.slice(1).join(" ")}` : ""}`;
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function extractRealVideoTopic(
  props: Record<string, unknown>,
  styleId: string,
  scriptText?: string
): string {
  const sources: string[] = [];

  if (typeof scriptText === "string" && scriptText.trim()) {
    const fromPrompt = extractTopicFromScript(scriptText);
    if (fromPrompt) return fromPrompt;
    sources.push(scriptText);
  }

  if (typeof props.script === "string" && props.script.trim()) {
    const fromPropScript = extractTopicFromScript(props.script);
    if (fromPropScript) return fromPropScript;
    sources.push(props.script);
  }

  if (styleId === "map-route" && typeof props.fromName === "string" && typeof props.toName === "string") {
    return `la ruta entre ${props.fromName} y ${props.toName}`;
  }

  const directKeys = [
    props.shortTitle,
    props.bannerTopYellow,
    props.headline,
    props.title,
    props.topic,
    props.subject,
  ];
  for (const val of directKeys) {
    if (typeof val === "string") {
      const cleaned = cleanCandidateTopic(val);
      if (isUsefulTopic(cleaned)) return cleaned;
    }
  }

  if (Array.isArray(props.scenes)) {
    for (const sc of props.scenes.slice(0, 4)) {
      const rec = sc as Record<string, unknown> | undefined;
      if (!rec) continue;
      for (const field of [rec.captionLine, rec.narration, rec.text, rec.headline, rec.title]) {
        if (typeof field === "string") {
          const cleaned = cleanCandidateTopic(field);
          if (isUsefulTopic(cleaned)) return cleaned;
        }
      }
    }
  }

  for (const raw of sources) {
    const cleaned = cleanCandidateTopic(raw);
    if (cleaned.length >= 4) return cleaned;
  }

  return styleId === "roblox-story" ? "this hidden Roblox server mystery" : "este tema clave de actualidad";
}

function buildTopicHashtags(topic: string, styleId: string, language: "es" | "en" | "pt"): string[] {
  const baseEs: Record<string, string[]> = {
    "flat-explainer": ["#Explicado", "#Actualidad", "#Datos", "#Infografia", "#Curiosidades", "#Shorts"],
    "chat-story": ["#ChatStory", "#HistoriaChat", "#Drama", "#WhatsAppStory", "#StoryTime", "#Shorts"],
    "what-happens-if": ["#QuePasariaSi", "#Supervivencia", "#Ciencia", "#Curiosidades", "#POV", "#Shorts"],
    "cartoon-series": ["#SerieAnimada", "#Dia1", "#RetoDiario", "#VotaEnComentarios", "#Animacion2D", "#Shorts"],
    "educational-3d": ["#Educacion", "#AprendeEnTikTok", "#Ciencia", "#3DAnimation", "#Divulgacion", "#Shorts"],
    breakdown: ["#Analisis", "#Desglose", "#Estrategia", "#DatosReales", "#Shorts"],
    versus: ["#Comparativa", "#Versus", "#Debate", "#Top", "#Shorts"],
    "map-route": ["#Geografia", "#Mapas3D", "#Rutas", "#Curiosidades", "#Shorts"],
  };

  const baseEn = ["#Shorts", "#Explained", "#Facts", "#Viral", "#StoryTime", "#Reels"];
  const basePt = ["#Shorts", "#Explicado", "#Curiosidades", "#DadosReais", "#Fatos", "#Reels"];

  const initial =
    language === "en"
      ? styleId === "roblox-story"
        ? ["#Roblox", "#RobloxStory", "#GamingStories", "#StoryTime", "#Shorts", "#Viral"]
        : baseEn
      : language === "pt"
      ? basePt
      : baseEs[styleId] || ["#VideoViral", "#Datos", "#Shorts", "#Reels"];

  const stop = new Set([
    "para", "como", "sobre", "esto", "esta", "este", "desde", "hasta", "pero",
    "casi", "nadie", "explica", "verdad", "actualidad", "tema", "clave",
    "entre", "porque", "cuando", "donde", "what", "that", "with", "from", "this", "mystery",
  ]);

  const tags = new Set<string>(initial);
  const words = stripCopyMarkdown(topic)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w.length >= 4 && !stop.has(w.toLowerCase()))
    .slice(0, 4);

  for (const w of words) {
    const pascal = w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    tags.add(`#${pascal}`);
  }

  return [...tags].slice(0, 10);
}

export function buildSocialCopyPackage(
  props: Record<string, unknown>,
  styleId: string,
  scriptText?: string,
  forceLanguage?: "es" | "en" | "pt"
): SocialCopyPackage {
  const language: "es" | "en" | "pt" =
    forceLanguage ?? (styleId === "roblox-story" ? "en" : "es");
  const isEnglish = language === "en";
  const topic = extractRealVideoTopic(props, styleId, scriptText);
  const midTopic = formatMidSentenceTopic(topic);
  const startTopic = capitalizeFirst(topic);
  const hashtags = buildTopicHashtags(topic, styleId, language);
  const hashtagsText = hashtags.join(" ");

  const titles =
    language === "en"
      ? [
          `The real numbers behind ${midTopic} (Explained fast)`,
          `Why 90% of people got ${midTopic} completely wrong`,
          `${startTopic}: 4 key facts in under 60 seconds`,
        ]
      : language === "pt"
      ? [
          `A verdade sobre ${midTopic} que quase ninguém conta`,
          `Como ${midTopic} afeta seu bolso na prática`,
          `${startTopic}: os 4 pontos principais em menos de 1 minuto`,
        ]
      : [
          `Cifras reales de ${midTopic} en 60 segundos`,
          `El coste oculto tras ${midTopic} hoy`,
          `${startTopic}: 4 claves que debes conocer`,
        ];

  const labels =
    language === "en"
      ? ["Curiosity hook", "Data contrast", "Direct punch"]
      : language === "pt"
      ? ["Gancho curiosidade", "Impacto real", "Direto ao ponto"]
      : ["Gancho directo", "Impacto y datos", "Directo al grano"];

  const pinnedComment =
    language === "en"
      ? `Honest question about ${midTopic}: would you accept this deal or push back? Drop your take below.`
      : language === "pt"
      ? `Pergunta sincera sobre ${midTopic}: você concorda com essa mudança ou acha que piora? Comenta aqui.`
      : `Pregunta directa sobre ${midTopic}: ¿crees que compensa en la práctica o termina perjudicando más? Te leo abajo.`;

  const options: SocialCopyOption[] = titles.map((title, idx) => ({
    id: idx + 1,
    label: labels[idx],
    title,
    hashtagsText,
    combined: `${title}\n${hashtagsText}`,
  }));

  return {
    topic: startTopic,
    hashtags,
    hashtagsText,
    options,
    pinnedComment,
    language,
    isEnglish,
  };
}

export interface ShortCoverSpecs {
  headlineA: string;
  headlineB: string;
  headlineC: string;
  channelBadge: string;
}

function stripCoverEmojis(input: string): string {
  return stripCopyMarkdown(input)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

const TRAILING_CONNECTOR_WORDS = new Set([
  "de", "del", "la", "el", "los", "las", "un", "una", "en", "a", "y", "o", "por", "para", "con", "sin", "al",
  "of", "in", "on", "to", "for", "and", "the", "a", "an", "with", "at",
]);

function polishShortHeadlineWords(words: string[], minWords = 2, maxWords = 5): string {
  const sliced = words.slice(0, maxWords);
  while (
    sliced.length > minWords &&
    TRAILING_CONNECTOR_WORDS.has(sliced[sliced.length - 1].toLowerCase())
  ) {
    sliced.pop();
  }
  return sliced.join(" ");
}

export function buildShortCoverCopy(
  props: Record<string, unknown>,
  styleId: string,
  scriptText: string,
  language: "es" | "en" | "pt"
): ShortCoverSpecs {
  const topic = stripCoverEmojis(extractRealVideoTopic(props, styleId, scriptText));
  const numMatch = `${scriptText} ${topic}`.match(/\d+(?:[.,]\d+)?\s*(?:€|%|años|días|horas|mil|M|K)?/i)?.[0]?.trim();
  const topicWords = topic
    .replace(/[¿?¡!.,:"'«»]/g, "")
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  // Clean 4-5 word complete headlines without cuts, trailing prepositions or blacklisted openers
  const core4 =
    polishShortHeadlineWords(topicWords, 2, 5) ||
    (language === "en" ? "BIGGEST HIDDEN COST" : "ESTE CAMBIO CLAVE");
  const core2 =
    polishShortHeadlineWords(topicWords.filter((w) => w.length >= 4), 2, 3) ||
    polishShortHeadlineWords(topicWords, 2, 3) ||
    "DATO REAL";

  const headlineA =
    numMatch && !core4.toLowerCase().includes(numMatch.toLowerCase())
      ? polishShortHeadlineWords(
          [
            numMatch,
            "EN",
            ...topicWords.filter((w) => w.length >= 4).slice(0, 2),
          ],
          2,
          5
        )
      : core4;

  const qPrefix =
    language === "en"
      ? "¿DOES THIS COST"
      : language === "pt"
      ? "QUANTO CUSTA"
      : "¿TE AFECTA ESTO EN";

  const rawB =
    language === "en"
      ? `WHY PAY MORE FOR ${topicWords.slice(0, 2).join(" ")}?`
      : language === "pt"
      ? `QUANTO CUSTA ${topicWords.slice(0, 2).join(" ")}?`
      : `¿PIERDES CON ${topicWords.slice(0, 2).join(" ")}?`;

  const headlineB = stripCoverEmojis(rawB || `${qPrefix} HOY?`).toUpperCase();
  const headlineC = stripCoverEmojis(core2).toUpperCase();

  const wm = props.watermark as { text?: string } | undefined;
  const channelBadge = stripCoverEmojis(
    String(props.coverChannelBadge || props.handle || wm?.text || "@CanalShorts")
  );

  return {
    headlineA: stripCoverEmojis(headlineA).toUpperCase(),
    headlineB,
    headlineC,
    channelBadge,
  };
}

export function formatSocialCopyFile(
  pkg: SocialCopyPackage,
  styleId: string,
  scriptText?: string
): string {
  const cleanScript = stripCopyMarkdown(scriptText || "");

  if (pkg.language === "en") {
    const blocks = pkg.options.flatMap((opt) => [
      `=== OPTION ${opt.id} (${opt.label.toUpperCase()} - COPY & PASTE) ===`,
      opt.combined,
      "",
    ]);

    return [
      `STYLE: ${styleId}`,
      `MAIN TOPIC: ${pkg.topic}`,
      "",
      ...blocks,
      "=== STRATEGIC PINNED COMMENT ===",
      pkg.pinnedComment,
      "",
      ...(cleanScript ? ["=== SCRIPT ===", cleanScript, ""] : []),
    ].join("\n");
  }

  if (pkg.language === "pt") {
    const blocks = pkg.options.flatMap((opt) => [
      `=== OPÇÃO ${opt.id} (${opt.label.toUpperCase()} - COPIAR TUDO) ===`,
      opt.combined,
      "",
    ]);

    return [
      `ESTILO: ${styleId}`,
      `TEMA REAL: ${pkg.topic}`,
      "",
      ...blocks,
      "=== COMENTÁRIO FIXADO ESTRATÉGICO ===",
      pkg.pinnedComment,
      "",
      ...(cleanScript ? ["=== ROTEIRO ===", cleanScript, ""] : []),
    ].join("\n");
  }

  const blocks = pkg.options.flatMap((opt) => [
    `=== OPCIÓN ${opt.id} (${opt.label.toUpperCase()} - LISTO PARA COPIAR) ===`,
    opt.combined,
    "",
  ]);

  return [
    `ESTILO: ${styleId}`,
    `TEMA REAL: ${pkg.topic}`,
    "",
    ...blocks,
    "=== COMENTARIO FIJADO ESTRATÉGICO ===",
    pkg.pinnedComment,
    "",
    ...(cleanScript ? ["=== GUION UTILIZADO ===", cleanScript, ""] : []),
  ].join("\n");
}
