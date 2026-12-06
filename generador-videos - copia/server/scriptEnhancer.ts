import { RobloxSubgenre, StyleId } from "../src/types/video";
import { buildSocialCopyPackage, formatSocialCopyFile, stripCopyMarkdown } from "../src/utils/socialCopy";
import { translateToEnglish } from "./translator";
import { callAIDirector, callAITextPrompt, extractJsonObject, hasAIKey } from "./aiDirector";
import { planWhatHappensIf } from "./whatHappensIfPlanner";
import { planCartoonEpisode } from "./cartoonEpisodePlanner";
import {
  auditAndRewriteScript,
  HOOK_ARCHETYPES,
  PROHIBITED_OPENINGS,
  ScriptAuditResult,
} from "./scriptAuditor";
import { readIdeasHistory, stripEmojis } from "./ideaStudio";

function stripMarkdown(text: string): string {
  return stripCopyMarkdown(text);
}

function cleanTopicPhrase(rawIdea: string): string {
  return stripMarkdown(rawIdea)
    .replace(/^(hazme un v[ií]deo sobre|explica|cu[eé]ntame|guion sobre|sobre)\s+/i, "")
    .replace(/[.?!]+$/, "")
    .trim();
}

function extractNumbersOrFigures(text: string): string[] {
  const matches = text.match(
    /([+-]?\d+(?:[.,]\d+)?\s*(?:%|€|\$|k|m|millones|años|meses|d[ií]as|horas|personas|t|toneladas)?)/gi
  );
  if (!matches) return [];
  return [...new Set(matches.map((m) => m.trim()).filter((m) => /\d/.test(m)))].slice(0, 4);
}

function extractSubjectTokens(topic: string): string[] {
  const stop = new Set([
    "sobre", "para", "como", "desde", "hasta", "entre", "contra", "hacia", "segun",
    "cuando", "donde", "porque", "aunque", "nuevo", "nueva", "nuevos", "nuevas",
    "todos", "todas", "cambio", "cambios", "subida", "bajada", "impuesto", "impuestos",
  ]);
  return stripMarkdown(topic)
    .split(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ0-9]+/)
    .filter((w) => w.length >= 4 && !stop.has(w.toLowerCase()))
    .slice(0, 5);
}

function offlineSanitizeEnglishTopic(text: string): string {
  const normalized = text
    .replace(/\bmisterio\b/gi, "mystery")
    .replace(/\babandonad[oa]\b/gi, "abandoned")
    .replace(/\bjugadores\b/gi, "players")
    .replace(/\bjugador\b/gi, "player")
    .replace(/\bcon\b/gi, "with")
    .replace(/\ben\b/gi, "in")
    .replace(/\bsobre\b/gi, "about")
    .replace(/\bentre\b/gi, "between")
    .replace(/\bpuerta\b/gi, "door")
    .replace(/\bnoche\b/gi, "night")
    .replace(/\bsecretos?\b/gi, "secret")
    .replace(/\bhistoria\b/gi, "story")
    .replace(/\bjuego\b/gi, "game")
    .replace(/\btienda\b/gi, "shop")
    .replace(/\bc[aá]rcel\b/gi, "prison")
    .replace(/\bprisi[oó]n\b/gi, "prison")
    .replace(/\btrampa\b/gi, "trap")
    .replace(/\btesoro\b/gi, "treasure")
    .trim();

  if (/[áéíóúñ¿¡]/i.test(normalized) || /\b(que|para|como|pero|todos|nadie|muy)\b/i.test(normalized)) {
    return "that secret Roblox challenge";
  }
  return normalized;
}

  const ROBLOX_HISTORY_FALLBACKS: Record<RobloxSubgenre, string[]> = {
    creepy_rules: [
      "At the town entrance, one rule was missing.",
      "Everyone stopped walking when the clock struck nine.",
      "The baker whispered, never answer a knock after dark.",
      "I laughed until three knocks came from inside my wall.",
      "A pale hand curled over the rooftops behind us.",
      "The mayor said the hill was empty every night.",
      "Then two white lights blinked above the fog.",
      "We ran, but every street led back to the clock.",
      "My friend found fresh footprints facing our windows.",
      "The town rulebook had one page torn out.",
      "The missing page listed my house by name.",
      "We locked the door and heard the handle turn.",
      "The giant moved only when the clock chimed.",
      "I looked up and saw its hand above our roof.",
      "We hid beneath the floorboards until sunrise.",
      "At dawn, the hill looked completely empty.",
      "Then a new rule appeared on the door.",
      "It said, do not look behind you tonight.",
    ],
    fantasy_powers: [
      "The miners laughed when my crystal stayed dark.",
      "Every guild chose a color before the first bell.",
      "I was sent alone into the old quarry.",
      "A violet shard pulsed beneath the collapsed floor.",
      "The shard lit my gloves without touching them.",
      "Then the cave walls began to answer.",
      "Fire climbed one arm; frost covered the other.",
      "A blue bolt split the sealed stone gate.",
      "The guild leader ordered everyone to stand back.",
      "But the temple door opened only for me.",
      "Four crystals spun above an empty portal.",
      "Their colors joined into a starless purple flame.",
      "The miners who mocked me dropped their tools.",
      "Something on the far side called me by name.",
      "I reached for the portal and floated upward.",
      "The temple lights turned off one by one.",
      "The portal showed a second version of me.",
      "It smiled first, then stepped through.",
    ],
  };

  async function buildRobloxEnglishViralScript(
    rawIdea: string,
    subgenre: RobloxSubgenre = "creepy_rules"
  ): Promise<string> {
  const baseIdea = cleanTopicPhrase(rawIdea) || "a locked school hallway at 3 AM with 12 trapped players";
  const englishTopic = await translateToEnglish(baseIdea);
  const cleanTopic = offlineSanitizeEnglishTopic(
    stripMarkdown(englishTopic).replace(/[.?!]+$/, "").trim()
  );

    const configuredAI = hasAIKey();
    if (configuredAI) {
      const subgenrePrompt =
        subgenre === "fantasy_powers"
          ? "elemental crystals, a dismissed apprentice miner, and a dangerous awakening of fire, ice, lightning, or cosmic energy"
          : "an unsettling town with specific strange rules, hidden environmental clues, a looming shadow entity, and an unsettling final reveal";
      const aiPrompt = `Write an ORIGINAL English voiceover for a vertical 3D block-character fantasy/horror short about: "${cleanTopic}".
  Subgenre: ${subgenrePrompt}. Use a fast hook, escalating discoveries, one clear reversal, and a final cliffhanger.
  Do not imitate or reference any particular video, creator, franchise, or recognizable character.
  Return only JSON: {"scenes":["..."]}.
  Requirements:
  - Exactly 18 scene lines, in chronological order.
  - Each line is one concise spoken sentence, ideally 5-9 words; keep the whole script at 95-130 words.
  - Every line should advance the plot; no production directions, titles, labels, or generic filler.
  - The last line must be an unresolved cliffhanger.
  - Keep the story suitable for YouTube Shorts and spoken in under 56 seconds.
  Topic: "${cleanTopic}"`;
      const raw = await callAITextPrompt(aiPrompt, {
        maxTokens: 1400,
        temperature: 0.8,
        responseMimeType: "application/json",
      });
      const parsed = raw ? extractJsonObject(raw) : null;
      const rawScenes = Array.isArray(parsed?.scenes)
        ? parsed.scenes
            .flatMap((line: unknown) =>
              String(line ?? "")
                .replace(/\s+/g, " ")
                .trim()
                .split(/(?<=[.!?])\s+/)
            )
            .filter(Boolean)
        : [];
      if (rawScenes.length >= 12) {
        const clamped = rawScenes.slice(0, 18);
        const fallbackFill = ROBLOX_HISTORY_FALLBACKS[subgenre];
        while (clamped.length < 15) {
          clamped.push(fallbackFill[clamped.length % fallbackFill.length]);
        }
        // Ensure <= 135 words (~55s <= 58s YouTube Shorts limit)
        while (clamped.join(" ").split(/\s+/).filter(Boolean).length > 135 && clamped.length > 15) {
          clamped.splice(clamped.length - 2, 1);
        }
        return clamped.join("\n");
      }
    }

    const fallbackScenes = [...ROBLOX_HISTORY_FALLBACKS[subgenre]];
    const shortTopic = cleanTopic.split(/\s+/).slice(0, 7).join(" ");
    fallbackScenes[0] =
      subgenre === "fantasy_powers"
        ? `In ${shortTopic}, my crystal stayed dark.`
        : `In ${shortTopic}, one rule was missing.`;
    return fallbackScenes.join("\n");
  }

function detectTopicDomain(
  topicLower: string
): "auto-ev" | "housing" | "tax-economy" | "pensions-work" | "politics-law" | "tech-ai" | "health" | "general" {
  if (/(coche|el[eé]ctrico|h[ií]brido|gasolina|di[eé]sel|veh[ií]culo|etiqueta|zbe|dgt|matricul|bater[ií]a|cargador|peaje)/.test(topicLower)) {
    return "auto-ev";
  }
  if (/(vivienda|alquiler|hipoteca|piso|casero|okupa|eur[ií]bor|inmobiliaria|habitaci[oó]n|compr.*casa)/.test(topicLower)) {
    return "housing";
  }
  if (/(aut[oó]nomo|cuota|n[oó]mina|sueldo|smi|pensi[oó]n|jubil|jornada|horario|teletrabajo|despido|paro|contrato)/.test(topicLower)) {
    return "pensions-work";
  }
  if (/(dinero|euro|impuesto|iva|irpf|hacienda|banco|inflaci|precio|cesta|supermercado|factura|luz|ahorro|bolsa|oro|cripto)/.test(topicLower)) {
    return "tax-economy";
  }
  if (/(ley|gobierno|eleccion|voto|congreso|vox|psoe|pp|sumar|boe|multa|frontera|inmigraci|españa|catalu|madrid|andaluc)/.test(topicLower)) {
    return "politics-law";
  }
  if (/(ia|inteligencia artificial|algoritmo|m[oó]vil|app|whatsapp|tiktok|chip|robot|ciberseguridad|estafa|datos)/.test(topicLower)) {
    return "tech-ai";
  }
  if (/(salud|hospital|m[eé]dico|az[uú]car|sue[nñ]o|caf[eé]|gimnasio|dieta|prote[ií]na|estr[eé]s|coraz[oó]n)/.test(topicLower)) {
    return "health";
  }
  return "general";
}

function buildSpanishViralScript(rawIdea: string): string {
  const topic = cleanTopicPhrase(rawIdea) || "la nueva factura de la luz en España";
  const topicLower = topic.toLowerCase();
  const figures = extractNumbersOrFigures(topic);
  const keywords = extractSubjectTokens(topic);
  const focusNoun = keywords.slice(0, 2).join(" ") || topic;
  const domain = detectTopicDomain(topicLower);

  const customNumberSentence =
    figures.length > 0
      ? `Con el dato de ${figures[0]} sobre la mesa, la diferencia anual en una economía media supera los 420 euros al año.`
      : null;

  switch (domain) {
    case "auto-ev":
      return [
        `Esto es lo que cuesta de verdad ${topic} cuando sumas impuestos y recargas en 2026.`,
        customNumberSentence ||
          `Entre el 21% de IVA y el fin de ayudas directas de hasta 7.000 euros, el precio real de salida sube más de un 18%.`,
        `Un modelo de 32.000 euros pasa a costar 5.400 euros más si desaparece la bonificación municipal y el descuento fiscal.`,
        `Cargar en casa de noche sale a 3 euros cada 100 kilómetros, mientras en cargador rápido de autopista sube a 14 euros.`,
        `Además, sin etiqueta Cero en Madrid o Barcelona te expones a multas de 200 euros por acceso restringido.`,
        `¿Comprarías hoy o esperarías a que bajen precios? Déjalo en comentarios, porque esa es la verdadera razón de`,
      ].join(" ");

    case "housing":
      return [
        `Estas cuentas reales sobre ${topic} explican por qué cuesta tanto acceder a una casa.`,
        customNumberSentence ||
          `En Madrid, Barcelona o Valencia, el alquiler medio ya absorbe más del 45% de un sueldo neto de 1.500 euros.`,
        `Firmar hoy un piso de 950 euros al mes exige adelantar casi 3.000 euros entre fianza, mes en curso y garantías.`,
        `Con hipoteca a 30 años, una subida de 1% en el interés aumenta tu cuota en 130 euros cada mes.`,
        `Mientras tanto, la oferta disponible ha caído un 25% y cada anuncio recibe decenas de visitas en 24 horas.`,
        `¿En tu zona sigue subiendo o empieza a frenar? Cuéntalo abajo, porque todo empieza con`,
      ].join(" ");

    case "pensions-work":
      return [
        `Esto es lo que te afecta en euros reales ${topic} si trabajas o cotizas en España.`,
        customNumberSentence ||
          `Con los nuevos tramos de cotización y retención, la diferencia mensual en nómina o cuota oscila entre 45 y 180 euros al mes.`,
        `Un autónomo que factura 2.000 euros netos paga alrededor de 310 euros de cuota fija antes de sumar el 20% de IRPF trimestral.`,
        `En pensiones, retrasar la jubilación 12 meses añade un 4% extra anual, mientras adelantarla recorta hasta un 21% la paga.`,
        `Cambiar la jornada de 40 a 37,5 horas semanales eleva el valor por hora sin reducir el salario base.`,
        `¿Compensa hoy lo que aportas con lo que recibes? Opina abajo, porque esa es la razón por la que explica`,
      ].join(" ");

    case "tax-economy":
      return [
        `Hasta 280 euros de diferencia al año se escapan cuando sube ${topic} en tu cuenta bancaria.`,
        customNumberSentence ||
          `Cuando una tarifa o impuesto sube un 10%, el ticket semanal familiar pasa de 120 euros a 132 euros sin llenar más la cesta.`,
        `En productos básicos con IVA del 0% al 4%, un ajuste fiscal supone unos 280 euros de diferencia al final del año.`,
        `Hacienda cruza de forma automática movimientos de tarjeta y transferencias cuando superan límites anuales sin justificar.`,
        `Comparar tus facturas fijas frente a hace 3 años muestra subidas acumuladas de entre el 15% y el 28% en luz y agua.`,
        `¿Dónde notas tú más la subida cada mes? Escríbelo en comentarios, porque todo empieza con`,
      ].join(" ");

    case "politics-law":
      return [
        `Multas de hasta 3.000 euros aguardan si pasas por alto ${topic} tras su entrada en el BOE.`,
        customNumberSentence ||
          `La norma alcanza a más de 3 millones de ciudadanos e introduce plazos concretos de 30 a 90 días para adaptarse.`,
        `En el Congreso, PSOE, PP y VOX chocan sobre quién financia la partida y qué sanciones quedan fijadas.`,
        `Quien incumpla los requisitos de registro o factura se expone a multas de entre 300 y 3.000 euros.`,
        `Comunidades como Madrid, Cataluña o Andalucía gestionarán parte de las inspecciones y convocatorias de ayudas.`,
        `¿Estás a favor o en contra de esta ley? Te leo en comentarios, porque al final todo explica`,
      ].join(" ");

    case "tech-ai":
      return [
        `Tres segundos bastan hoy para que ${topic} transforme tu jornada o ponga a prueba tu privacidad.`,
        customNumberSentence ||
          `Los modelos actuales resuelven en 3 segundos análisis y borradores que antes llevaban 40 minutos manuales.`,
        `Automatizar facturas, actas o clasificación de documentos reduce hasta un 60% los errores repetitivos de oficina.`,
        `El mayor peligro está en estafas de voz clonada de 3 segundos que ya engañan al 35% de usuarios sin verificación.`,
        `Activar doble factor y comprobar el remitente real bloquea el 99% de intentos de suplantación.`,
        `¿Lo usas a diario o te genera desconfianza? Déjalo abajo, porque todo empieza con`,
      ].join(" ");

    case "health":
      return [
        `En apenas 14 días cambia tu descanso cuando ajustas ${topic} según ensayos clínicos recientes.`,
        customNumberSentence ||
          `Ajustar 20 minutos de movimiento diario o recortar picos de azúcar en un 30% mejora descanso y energía.`,
        `Dormir menos de 6 horas dispara la fatiga cognitiva igual que pasar 18 horas seguidas despierto.`,
        `Cambiar bebidas azucaradas y ultraprocesados por comida fresca aporta el doble de fibra sin pasar hambre.`,
        `La adherencia real depende de hábitos medibles cada semana más que de dietas extremas de 7 días.`,
        `¿Cuál de estos cambios te cuesta más mantener? Te leo abajo, porque esa es la razón de`,
      ].join(" ");

    case "general":
    default: {
      const refTopic = focusNoun || topic;
      return [
        `Un margen de hasta 240 euros al año decide quién gana o pierde con ${topic}.`,
        customNumberSentence ||
          `Al medir costes directos, tiempo invertido y resultado en ${refTopic}, la diferencia entre opciones supera el 25%.`,
        `Por ejemplo, un presupuesto de 1.000 euros en ${refTopic} puede ahorrar 240 euros anuales si se revisan condiciones antes del primer pago.`,
        `Además, los plazos habituales de 30 a 90 días marcan quién conserva bonificaciones o paga recargos del 15%.`,
        `En España, revisar la letra pequeña de contratos, recibos y normativa oficial evita errores costosos en ${refTopic}.`,
        `¿Tú qué elegirías ante ${topic}? Déjalo en comentarios, porque esa es la verdadera razón detrás de`,
      ].join(" ");
    }
  }
}

function buildChatDialogueScript(rawIdea: string): string {
  const topic = cleanTopicPhrase(rawIdea) || "el mensaje secreto del grupo a las 3 de la mañana";
  return [
    `Contacto: Oye, ¿has visto lo que acaban de mandar sobre ${topic}?`,
    `Tú: ¿Qué dices? Pensaba que era broma hasta que abrí el archivo.`,
    `Contacto: Mira el segundo mensaje: ponen cifras reales y un plazo de 24 horas.`,
    `Tú: Acabo de leerlo entero... ¿por qué nadie avisó antes de firmar esto?`,
    `Contacto: Porque el 80% solo lee el titular y pasa de la última línea del documento.`,
    `Tú: Menos mal que me lo pasaste a tiempo, mañana mismo lo paramos.`,
    `Contacto: ¿Tú responderías hoy mismo o esperarías a ver qué pasa?`,
  ].join("\n");
}

export async function buildAuditedViralScript(
  rawIdea: string,
  styleId: StyleId,
  options?: {
    avoidOpenings?: string[];
    forcedArchetypeIndex?: number;
    subgenre?: RobloxSubgenre;
  }
): Promise<ScriptAuditResult> {
  const cleanTopic = stripEmojis(cleanTopicPhrase(rawIdea));

  let candidateScript = "";
  if (styleId === "roblox-story") {
    candidateScript = await buildRobloxEnglishViralScript(
      cleanTopic,
      options?.subgenre ?? "creepy_rules"
    );
  } else if (styleId === "chat-story") {
    candidateScript = buildChatDialogueScript(cleanTopic);
  } else if (styleId === "what-happens-if") {
    const plan = await planWhatHappensIf(cleanTopic);
    candidateScript = plan.script;
  } else if (styleId === "cartoon-series") {
    const episode = await planCartoonEpisode({
      protagonistName: "Axel",
      jerseyColor: "#84cc16",
      jerseyNumber: "13",
      dayBadge: "DÍA 1",
      progressLabel: "PRIMER EQUIPO",
      progressPercent: 22,
      yesterdayWinner: "Madrugar a las 6 con Manolo",
      premise: cleanTopic || "subir al primer equipo en 45 días",
    });
    candidateScript = episode.script;
  } else if (hasAIKey()) {
    const history = readIdeasHistory();
    const archIdx =
      typeof options?.forcedArchetypeIndex === "number"
        ? options.forcedArchetypeIndex % HOOK_ARCHETYPES.length
        : (Number(history.hookArchetypeIndex || 0)) % HOOK_ARCHETYPES.length;
    const arch = HOOK_ARCHETYPES[archIdx];

    const aiPrompt = `Redacta un guion corto viral (YouTube Shorts / TikTok / Reels, duración 42-55 segundos, 95-135 palabras) sobre: "${cleanTopic || "finanzas diarias en España"}".
REGLAS ESTRICTAS:
1. USA EL ARQUETIPO DE GANCHO: "${arch.label}" (estilo: "${arch.example}").
2. PROHIBIDO empezar con frases cliché: ${PROHIBITED_OPENINGS.map((p) => `"${p}"`).join(", ")}.
3. CERO EMOJIS en todo el texto.
4. Incluye datos reales concretos (euros, porcentajes, plazos) y termina con pregunta abierta para comentarios en loop con el inicio.
Devuelve solo el texto corrido del guion narrado, sin títulos ni listas.`;

    const directRaw = await callAITextPrompt(aiPrompt, { maxTokens: 900, temperature: 0.78 });
    if (directRaw && stripEmojis(directRaw).length > 50) {
      candidateScript = stripEmojis(directRaw);
    } else {
      try {
        const ai = await callAIDirector(cleanTopic);
        if (ai) {
          candidateScript = ai.narration || [ai.title, ...ai.scenes.map((s) => s.text), ai.closingQuestion].join(". ");
        }
      } catch {
        // fallback below
      }
    }
  }

  if (!candidateScript) {
    candidateScript = buildSpanishViralScript(cleanTopic);
  }

  return auditAndRewriteScript({
    script: candidateScript,
    topic: cleanTopic,
    styleId,
    avoidOpenings: options?.avoidOpenings,
    forcedArchetypeIndex: options?.forcedArchetypeIndex,
  });
}

export async function buildViralScript(rawIdea: string, styleId: StyleId): Promise<string> {
  const audited = await buildAuditedViralScript(rawIdea, styleId);
  return audited.script;
}

export function buildSocialCopyText(
  props: Record<string, unknown>,
  styleId: string,
  scriptText?: string
): string {
  const pkg = buildSocialCopyPackage(props, styleId, scriptText);
  return formatSocialCopyFile(pkg, styleId, scriptText);
}
