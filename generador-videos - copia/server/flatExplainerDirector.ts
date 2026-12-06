import {
  FlatCardItem,
  FlatComparisonRow,
  FlatExplainerScene,
  FlatSceneLayout,
  FlatScheduleBar,
  FlatStickerKind,
  FlatStickerObject,
  FlatStickerSlot,
  FlatSummaryItem,
} from "../src/types/video";
import {
  analyzeSentenceSemantics,
  extractConciseTitle,
  stripMarkdown,
} from "../src/utils/semanticIcons";

interface PartyRule {
  pattern: RegExp;
  title: string;
  accentColor: string;
  textColor: string;
}

const PARTY_ENTITY_RULES: PartyRule[] = [
  { pattern: /\bvox\b/i, title: "VOX", accentColor: "#63BE21", textColor: "#FFFFFF" },
  { pattern: /\bpsoe\b|socialist|s[aá]nchez/i, title: "PSOE", accentColor: "#E30613", textColor: "#FFFFFF" },
  { pattern: /\bpp\b|partido popular|feij[oó]o/i, title: "PP", accentColor: "#0056A7", textColor: "#FFFFFF" },
  { pattern: /\bsumar\b/i, title: "SUMAR", accentColor: "#E51C55", textColor: "#FFFFFF" },
  { pattern: /\bpodemos\b/i, title: "PODEMOS", accentColor: "#6B2C91", textColor: "#FFFFFF" },
  { pattern: /\berc\b|esquerra/i, title: "ERC", accentColor: "#FFB232", textColor: "#111111" },
  { pattern: /\bjunts\b/i, title: "JUNTS", accentColor: "#00C3B2", textColor: "#111111" },
  { pattern: /\bpnv\b/i, title: "PNV", accentColor: "#008000", textColor: "#FFFFFF" },
  { pattern: /\bbildu\b/i, title: "BILDU", accentColor: "#B5CF18", textColor: "#111111" },
  { pattern: /\bue\b|uni[oó]n europea|bruselas/i, title: "UE", accentColor: "#003399", textColor: "#FFFFFF" },
  { pattern: /\bhacienda\b/i, title: "HACIENDA", accentColor: "#B91C1C", textColor: "#FFFFFF" },
  { pattern: /\bboe\b/i, title: "BOE", accentColor: "#1E293B", textColor: "#FFFFFF" },
];

const SPAIN_REGION_RULES: Array<{ pattern: RegExp; regionId: string }> = [
  { pattern: /\bmadrid\b/i, regionId: "madrid" },
  { pattern: /catalu[nñ]a|barcelona|girona|tarragona/i, regionId: "cataluna" },
  { pattern: /andaluc[ií]a|sevilla|m[aá]laga|granada|c[aá]diz/i, regionId: "andalucia" },
  { pattern: /valencia|alicante|castell[oó]n/i, regionId: "valencia" },
  { pattern: /galicia|vigo|coru[nñ]a|santiago/i, regionId: "galicia" },
  { pattern: /pa[ií]s vasco|euskadi|bilbao|san sebasti[aá]n/i, regionId: "pais-vasco" },
  { pattern: /canarias|tenerife|gran canaria/i, regionId: "canarias" },
  { pattern: /baleares|mallorca|ibiza|menorca/i, regionId: "baleares" },
  { pattern: /murcia/i, regionId: "murcia" },
  { pattern: /arag[oó]n|zaragoza/i, regionId: "aragon" },
  { pattern: /castilla y le[oó]n|valladolid|salamanca/i, regionId: "castilla-leon" },
  { pattern: /castilla[- ]la mancha|toledo/i, regionId: "castilla-mancha" },
  { pattern: /extremadura|m[eé]rida|badajoz/i, regionId: "extremadura" },
  { pattern: /ceuta|melilla/i, regionId: "ceuta" },
];

function detectSpainRegions(text: string): string[] {
  const matched: string[] = [];
  for (const r of SPAIN_REGION_RULES) {
    if (r.pattern.test(text)) matched.push(r.regionId);
  }
  if (
    matched.length === 0 &&
    /espa[nñ]a|comunidad|autonom|provincia|pen[ií]nsula|unidad|territorio/i.test(text)
  ) {
    return ["all"];
  }
  return matched;
}

function detectParties(text: string): PartyRule[] {
  const found: PartyRule[] = [];
  for (const p of PARTY_ENTITY_RULES) {
    if (p.pattern.test(text)) found.push(p);
  }
  return found;
}

function extractNumericCards(text: string, hasScheduleBar: boolean): FlatCardItem[] {
  const cards: FlatCardItem[] = [];

  if (/\biva\b/i.test(text)) {
    const pctMatch = text.match(/iva\s*(?:al|del|de)?\s*(\d+)\s*%/i);
    cards.push({
      title: pctMatch ? `IVA ${pctMatch[1]}%` : "IVA",
      variant: "pill",
      crossedOut: /sin\s+iva|iva\s*0|baja.*iva/i.test(text),
    });
  }

  if (/\birpf\b/i.test(text)) {
    cards.push({ title: "IRPF", variant: "pill" });
  }

  const sanitizedForNumbers = hasScheduleBar
    ? text.replace(/de\s+\d{1,2}\s+a\s+\d{1,2}\s*(horas|h\b)?/gi, " ")
    : text;

  const numRegex =
    /(\d{1,3}(?:[.\s]\d{3})+|\d+(?:,\d+)?)\s*(millones|mill[oó]n|toneladas|t\b|euros|€|%|por ciento|meses|horas|h\b|p[aá]ginas|a[nñ]os)?/gi;
  let match: RegExpExecArray | null;
  while ((match = numRegex.exec(sanitizedForNumbers)) !== null) {
    const rawNum = match[1].replace(/[.\s]/g, "").replace(",", ".");
    let val = Number(rawNum);
    const unitRaw = (match[2] || "").toLowerCase();
    if (!Number.isFinite(val) || val < 0) continue;

    let suffix = "";
    let title = "DATO CLAVE";
    if (unitRaw.startsWith("mill")) {
      val = val * 1_000_000;
      title = "PERSONAS";
    } else if (unitRaw.startsWith("ton") || unitRaw === "t") {
      suffix = " T";
      title = "CARGA";
    } else if (unitRaw.startsWith("eur") || unitRaw === "€") {
      suffix = " €";
      title = "IMPORTE";
    } else if (unitRaw === "%" || unitRaw.includes("ciento")) {
      suffix = "%";
      title = "PORCENTAJE";
    } else if (unitRaw.startsWith("mes")) {
      suffix = " MESES";
      title = "PLAZO";
    } else if (unitRaw.startsWith("hor") || unitRaw === "h") {
      suffix = " H";
      title = "HORAS";
    } else if (unitRaw.startsWith("pág") || unitRaw.startsWith("pag")) {
      title = "PÁGINAS";
    } else if (unitRaw.startsWith("añ") || unitRaw.startsWith("an")) {
      suffix = " AÑOS";
      title = "PLAZO";
    }

    if (val === 0 && !suffix) continue;
    if (val >= 10 || suffix) {
      cards.push({
        title,
        variant: "counter",
        counterStart: 0,
        counterEnd: Math.round(val),
        counterPrefix: val >= 1000 ? "+" : "",
        counterSuffix: suffix,
      });
    }
    if (cards.length >= 2) break;
  }

  return cards.slice(0, 2);
}

function detectScheduleBar(text: string): FlatScheduleBar | undefined {
  const hourRange = text.match(/de\s+(\d{1,2})\s+a\s+(\d{1,2})/i);
  if (hourRange) {
    const from = Math.max(0, Math.min(23, Number(hourRange[1])));
    const to = Math.max(from + 1, Math.min(24, Number(hourRange[2])));
    return {
      rangeLabels: [6, 9, 12, 15, 20, 24],
      activeFrom: Math.max(6, from),
      activeTo: Math.min(24, to),
      highlightFrom: Math.max(6, Math.min(from + 2, to - 1)),
      highlightTo: Math.min(24, to),
      badgeText: /turno/i.test(text) ? "TU TURNO" : "HORARIO",
    };
  }
  if (/turno|jornada|horas libres|horario/i.test(text)) {
    return {
      rangeLabels: [6, 9, 12, 15, 20, 24],
      activeFrom: 9,
      activeTo: 20,
      highlightFrom: 15,
      highlightTo: 20,
      badgeText: /media/i.test(text) ? "MEDIA JORNADA" : "HORAS LIBRES",
    };
  }
  return undefined;
}

function buildFlatHeadline(sentence: string, fallbackLabel: string): string {
  const clean = stripMarkdown(sentence).replace(/[.!?]+$/, "").replace(/\s+/g, " ").trim();
  if (!clean) return fallbackLabel;
  const words = clean.split(" ");
  if (words.length <= 6) return clean;

  const clauseMatch = clean.match(/^([^,;:.]{10,46})[,;:]/);
  if (clauseMatch && clauseMatch[1].split(/\s+/).length >= 3) {
    return clauseMatch[1].trim();
  }

  let end = 6;
  const dangling = new Set([
    "el", "la", "los", "las", "un", "una", "de", "del", "al", "en", "por", "para",
    "con", "sin", "y", "o", "a", "su", "sus", "tu", "mi", "quitar", "hacer", "tener", "mesa",
  ]);
  while (
    end < Math.min(words.length, 8) &&
    (dangling.has(words[end - 1].toLowerCase()) || /^[\d.,]+$/.test(words[end - 1]))
  ) {
    end++;
  }
  while (end > 3 && dangling.has(words[end - 1].toLowerCase())) {
    end--;
  }
  return words.slice(0, end).join(" ");
}

/**
 * Produces a complete, natural 2-3 word concept with ZERO "..." ellipsis.
 */
function toShortThreeWordConcept(headline: string, fallback: string): string {
  const clean = stripMarkdown(headline)
    .replace(
      /^(primero|segundo|tercero|cuarto|quinto|finalmente|adem[aá]s|cuidado|atenci[oó]n(?:\s+a\s+esto)?)\s*[:,]?\s*/i,
      ""
    )
    .replace(/[¿¡?!.,:;]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return fallback;
  const skip = new Set([
    "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al",
    "en", "por", "para", "con", "sobre", "entre", "que", "como", "y", "o", "a",
    "se", "su", "sus", "tu", "mi", "te", "lo", "primero", "segundo", "tercero",
    "cuarto", "quinto", "cuidado", "atención",
  ]);
  const tokens = clean.split(" ").filter(Boolean);
  const meaningful = tokens.filter((t) => !skip.has(t.toLowerCase()));
  const source = meaningful.length >= 2 ? meaningful : tokens;
  return source.slice(0, 3).join(" ");
}

function toCompleteSummaryConcept(sentence: string, fallback: string): string {
  const lower = sentence.toLowerCase();
  const numMatch = sentence.match(/(\d+(?:[.,]\d+)?\s*(?:%|€|meses|años))/i);
  if (/iva|irpf|impuesto|fiscal|tributo/i.test(lower)) {
    return numMatch ? `Impuestos al ${numMatch[1].replace(/\s+/g, "")}` : "Cambio de impuestos";
  }
  if (/precio|coste|factura|tarifa|caro|euro|€/i.test(lower)) {
    return "Impacto en precios";
  }
  if (/ahorr|pensi[oó]n|sueldo|n[oó]mina|bolsillo|cuota/i.test(lower)) {
    return "Efecto en ahorro";
  }
  if (/prohib|multa|sanci[oó]n|restricci[oó]n|veto|rechaz/i.test(lower)) {
    return "Nuevas restricciones";
  }
  if (/plazo|meses|d[ií]as|horario|calendario|vigor/i.test(lower)) {
    return "Plazos de aplicación";
  }
  if (/ayuda|subvenci[oó]n|descuento|bonificaci[oó]n|gratis/i.test(lower)) {
    return "Ayudas disponibles";
  }
  if (/espa[nñ]a|madrid|catalu|andaluc|valencia|comunidad/i.test(lower)) {
    return "Alcance en España";
  }
  if (/barco|carga|puerto|ruta|coche|el[eé]ctrico|etiqueta/i.test(lower)) {
    return "Logística y rutas";
  }
  if (/psoe|pp|vox|sumar|congreso|ley|boe/i.test(lower)) {
    return "Debate parlamentario";
  }
  return toShortThreeWordConcept(fallback, "Punto clave");
}

function buildObjectsForSentence(
  sentence: string,
  parties: PartyRule[],
  regions: string[],
  idx: number,
  hasRealNumeric = false,
  allowMagnifier = false
): {
  objects: FlatStickerObject[];
  comparisonRows?: FlatComparisonRow[];
  scanWithMagnifier: boolean;
  impactShake: boolean;
} {
  const lower = sentence.toLowerCase();
  const isNegated = /\bsin\b|\bprohib|\bfuera\b|\bni un\b|\bderog|\bilegaliz|\btumban\b|\bcierran\b|\bsuprim|\bningun|\bno se\b|\bno puede\b|\bveto\b|\brechaz|\bimpide|\bcancela/i.test(
    lower
  );
  const isDropCrisis = /\bcae\b|\bpierde\b|\bmulta\b|\bestafa\b|\brecort|\bcrisis\b|\bfalla\b/i.test(
    lower
  );
  const isDecrease = /\bbaja|\bmenos\b|\breduc|\bdescuent|\bcae\b|\bcuota cero\b|\bgratis\b|\b0\s*€/i.test(
    lower
  );
  const isIncrease = /\bsube|\bm[aá]s\b|\baument|\bdispara|\bcrec|\br[eé]cord/i.test(lower);
  const isAlertTone =
    isNegated ||
    isDropCrisis ||
    /\bsubida|\bsube|\bproblema|\balerta|\briesgo|\bpeligro|\bcaro|\bdif[ií]cil|\btrampa/i.test(lower);
  const isPositiveTone =
    !isAlertTone &&
    /\bmejora|\bsoluci[oó]n|\bgratis|\bahorr|\bayuda|\bacuerdo|\b[eé]xito|\bventaja|\bproteg|\balivio|\bbeneficio/i.test(
      lower
    );
  const toneMood: "alert" | "positive" | "neutral" = isAlertTone
    ? "alert"
    : isPositiveTone
    ? "positive"
    : "neutral";

  const candidates: Array<Omit<FlatStickerObject, "slot">> = [];
  const addedKinds = new Set<FlatStickerKind>();

  const pushObj = (obj: Omit<FlatStickerObject, "slot">) => {
    if (addedKinds.has(obj.kind) || candidates.length >= 4) return;
    addedKinds.add(obj.kind);
    candidates.push(obj);
  };

  if (/barco|buque|nav[ií]o|puerto|mar[ií]tim|aduana|mercanc|tonelada|mar\b|oc[eé]ano|petrolero/i.test(lower)) {
    pushObj({ kind: "cargo-ship", motion: "slide-right" });
  }
  if (/tren|ferrocarril|ave\b|cercan[ií]as|v[ií]a/i.test(lower)) {
    pushObj({ kind: "train", motion: "slide-right" });
  }
  if (/avi[oó]n|vuelo|aeropuerto|repatri|deportaci[oó]n/i.test(lower)) {
    pushObj({ kind: "airplane", motion: "slide-right" });
  }
  if (/coche|veh[ií]culo|auto\b|gasolina|di[eé]sel|emisiones|tr[aá]fico|el[eé]ctrico|etiqueta/i.test(lower)) {
    pushObj({
      kind: "car",
      motion: "slide-right",
      overlayBadge: isNegated ? "prohibited" : undefined,
    });
    if (/gasolina|di[eé]sel|combustible|carburante/i.test(lower)) {
      pushObj({ kind: "fuel-pump", motion: "float" });
    } else if (/bater[ií]a|cargador|el[eé]ctrico/i.test(lower)) {
      pushObj({ kind: "battery-bolt", motion: "pulse" });
    }
  }
  if (/se[nñ]al|restricci[oó]n|prohib|peligro|alerta/i.test(lower)) {
    pushObj({ kind: "traffic-sign", motion: "pulse" });
  }
  if (/smartphone|m[oó]vil|tel[eé]fono|whatsapp|tiktok|app\b|redes/i.test(lower)) {
    pushObj({ kind: "smartphone", motion: "bob" });
  }
  if (/ordenador|port[aá]til|laptop|sistema|software|oficina/i.test(lower)) {
    pushObj({ kind: "laptop", motion: "float" });
  }
  if (/chip|microchip|procesador|semiconductor|algoritmo/i.test(lower)) {
    pushObj({ kind: "microchip", motion: "pulse" });
  }
  if (/inteligencia artificial|\bia\b|robot|automatiz/i.test(lower)) {
    pushObj({ kind: "robot", motion: "bob" });
  }
  if (/sat[eé]lite|espacio|gps/i.test(lower)) {
    pushObj({ kind: "satellite", motion: "float" });
  }
  if (/cohete|despega|lanza|dispara/i.test(lower)) {
    pushObj({ kind: "rocket", motion: "bob" });
  }
  if (/wifi|wi-fi|internet|red\b|conexi[oó]n|fibra/i.test(lower)) {
    pushObj({ kind: "wifi-signal", motion: "pulse" });
  }
  if (/nuclear|central|reactor/i.test(lower)) {
    pushObj({
      kind: "nuclear-plant",
      motion: "pulse",
      overlayBadge: /no se cierran|m[aá]s/i.test(lower) ? "check" : isNegated ? "prohibited" : undefined,
    });
  }
  if (/luz|el[eé]ctric|energ[ií]a|factura.*luz/i.test(lower)) {
    pushObj({
      kind: "lightbulb-bolt",
      motion: "pulse",
      overlayBadge: isDecrease ? "arrow-down" : isIncrease ? "arrow-up" : undefined,
    });
  }
  if (/f[aá]brica|industr|sociedades|empresa|producci[oó]n/i.test(lower)) {
    pushObj({
      kind: "factory",
      motion: "float",
      overlayBadge: isDecrease ? "arrow-down" : undefined,
    });
  }

  if (regions.length > 0) {
    pushObj({ kind: "spain-map", regionIds: regions, motion: "pulse" });
  } else if (/estados unidos|ee\.?\s*uu\.?|washington|d[oó]lar/i.test(lower)) {
    pushObj({ kind: "flag-us", motion: "float" });
  } else if (/uni[oó]n europea|bruselas|europa|\bue\b/i.test(lower)) {
    pushObj({ kind: "flag-eu", motion: "float" });
  } else if (/gibraltar|pe[nñ][oó]n/i.test(lower)) {
    pushObj({ kind: "gibraltar-rock", motion: "float" });
  } else if (/planeta|global|mundial|mundo/i.test(lower)) {
    pushObj({ kind: "globe", motion: "float" });
  } else if (/ruta|frontera|pa[ií]s|extranjer/i.test(lower)) {
    pushObj({ kind: /frontera|valla|muro/i.test(lower) ? "border-fence" : "world-route", motion: "float" });
  }

  if (/mesa electoral/i.test(lower)) {
    pushObj({ kind: "electoral-table", label: "MESA", motion: "bob" });
  } else if (/votar|voto|urna|elecci[oó]n|ensayar|papeleta/i.test(lower)) {
    pushObj({ kind: "ballot-box", label: "29-N", motion: "bob" });
  }

  if (/colegio|escuela|aula|educa|lomloe|instituto|universidad|estudi/i.test(lower)) {
    pushObj({
      kind: /universidad|birrete|t[ií]tulo|master/i.test(lower) ? "grad-cap" : "school-building",
      label: "COLEGIO",
      motion: "float",
      overlayBadge: isNegated ? "prohibited" : undefined,
    });
  }
  if (/ambulancia|emergencia|urgencia/i.test(lower)) {
    pushObj({ kind: "ambulance", motion: "slide-right" });
  }
  if (/pastilla|medicamento|f[aá]rmaco|salud|dieta|glucosa/i.test(lower)) {
    pushObj({ kind: "pill-capsule", motion: "float" });
  }
  if (/sanidad|hospital|m[eé]dico|salud/i.test(lower)) {
    pushObj({ kind: "hospital", motion: "float" });
    if (/m[eé]dico|doctor/i.test(lower)) {
      pushObj({ kind: "pawn-doctor", motion: "bob" });
    }
  }
  if (/polic[ií]a|detenci[oó]n|multa|inspecci[oó]n/i.test(lower)) {
    pushObj({ kind: "pawn-police", motion: "bob" });
  }
  if (/partido|esca[nñ]o|congreso|parlamento|diputad/i.test(lower)) {
    pushObj({
      kind: "hemicycle-seats",
      motion: "pulse",
      overlayBadge: /ilegaliz/i.test(lower) ? "cross" : undefined,
    });
  }
  if (/justicia|tribunal|balanza|derecho/i.test(lower)) {
    pushObj({ kind: "justice-scale", motion: "swing" });
  }
  if (/ley|leyes|derog|juez|delito|estafa|sedici[oó]n|norma|decreto/i.test(lower)) {
    pushObj({ kind: "gavel", motion: "swing" });
  }

  // Dynamic text Papers, Contracts, Receipts, Envelopes, Sticky Notes, Folders, Diplomas
  const dynamicPaperWord =
    /deuda/i.test(lower) ? "DEUDA" :
    /invitaci[oó]n/i.test(lower) ? "INVITACIÓN" :
    /contrato/i.test(lower) ? "CONTRATO" :
    /multa|sanci[oó]n/i.test(lower) ? "MULTA" :
    /factura|recibo|ticket/i.test(lower) ? "FACTURA" :
    /\bley\b|norma|boe/i.test(lower) ? "LEY" :
    /secreto|oculto/i.test(lower) ? "SECRETO" :
    /n[oó]mina/i.test(lower) ? "NÓMINA" :
    /justificante/i.test(lower) ? "JUSTIFICANTE" :
    /denuncia|demanda/i.test(lower) ? "DENUNCIA" :
    /diploma|t[ií]tulo|certificado/i.test(lower) ? "OFICIAL" :
    undefined;

  if (/contrato|acuerdo|firma/i.test(lower)) {
    pushObj({ kind: "contract-paper", label: dynamicPaperWord || "CONTRATO", motion: "float" });
  } else if (/sobre|carta|invitaci[oó]n|secreto/i.test(lower)) {
    pushObj({ kind: "wax-envelope", label: dynamicPaperWord || "SECRETO", motion: "bob" });
  } else if (/expediente|archivo|registro|denuncia/i.test(lower)) {
    pushObj({ kind: "case-folder", label: dynamicPaperWord || "EXPEDIENTE", sublabel: "OFICIAL", motion: "float" });
  } else if (/factura|ticket|recibo|deuda|supermercado|cesta/i.test(lower)) {
    pushObj({ kind: "receipt-ticket", label: dynamicPaperWord || "FACTURA", motion: "float" });
  } else if (/nota|recordatorio|apunta|aviso/i.test(lower)) {
    pushObj({ kind: "sticky-note", label: dynamicPaperWord || "CLAVE", motion: "bob" });
  } else if (/diploma|certificado|justificante/i.test(lower)) {
    pushObj({ kind: "diploma-scroll", label: dynamicPaperWord || "OFICIAL", motion: "float" });
  } else if (dynamicPaperWord) {
    pushObj({
      kind: "document",
      label: dynamicPaperWord,
      color: /multa|deuda|denuncia/i.test(lower) ? "#E63926" : undefined,
      overlayBadge: /multa|deuda/i.test(lower) ? "stamp-red" : undefined,
      overlayText: dynamicPaperWord,
      motion: "float",
    });
  }

  if (/tarjeta|bizum|pago|cr[eé]dito|banco/i.test(lower)) {
    pushObj({ kind: "credit-card", motion: "float" });
  }
  if (/oro|reserva|lingote/i.test(lower)) {
    pushObj({ kind: "gold-bars", motion: "bob" });
  }
  if (/bolsa|inversi[oó]n|acciones|mercado|vela/i.test(lower)) {
    pushObj({ kind: "stock-candles", motion: "pulse" });
  }
  if (/peri[oó]dico|titular|prensa|noticia/i.test(lower)) {
    pushObj({ kind: "newspaper", label: "NOTICIA", motion: "float" });
  }
  if (/micr[oó]fono|podcast|entrevista|declara/i.test(lower)) {
    pushObj({ kind: "microphone", motion: "bob" });
  }
  if (/comentar|opini[oó]n|debate|dilo abajo/i.test(lower)) {
    pushObj({ kind: "comment-box", label: "¿OPINIÓN?", motion: "bob" });
  }
  if (/dinero|fortun|mill[oó]n|presupuesto/i.test(lower)) {
    pushObj({ kind: "money-bag", motion: "bob" });
  }

  if (/vivienda|casa|hogar|piso|alquiler|hipoteca/i.test(lower)) {
    pushObj({
      kind: "house",
      label: regions.length > 0 ? "ES" : undefined,
      color: isDecrease ? "#22C55E" : "#FACC15",
      motion: "bob",
    });
    if (/alquil|primera|llave/i.test(lower)) {
      pushObj({ kind: "key", motion: "float" });
    }
  }
  if (/okupa|puerta|inmigraci[oó]n|entrar/i.test(lower)) {
    pushObj({
      kind: "door",
      motion: "float",
      overlayBadge: isNegated ? "prohibited" : undefined,
    });
  }
  if (/papel|pasaporte|ilegal|regularizar/i.test(lower)) {
    pushObj({
      kind: "passport",
      motion: "float",
      overlayBadge: isNegated ? "cross" : undefined,
    });
  }
  if (/espa[nñ]ol|dni|residen|demostrar/i.test(lower)) {
    pushObj({ kind: "id-card", motion: "float" });
  }

  if (/impuesto|irpf|iva|tributo|fiscal|presupuesto|cuota/i.test(lower)) {
    pushObj({
      kind: "document",
      label: /\birpf\b/i.test(lower)
        ? "IRPF"
        : /\biva\b/i.test(lower)
        ? "IVA"
        : parties[0]?.title || "FISCAL",
      color: parties[0]?.accentColor,
      overlayBadge: isDecrease ? "arrow-down" : isIncrease ? "arrow-up" : isNegated ? "cross" : undefined,
      motion: "float",
    });
  }
  if (/ahorro|bolsillo|hucha|pensi[oó]n|pensiones|dinero/i.test(lower)) {
    pushObj({
      kind: "piggy-bank",
      motion: "bob",
      overlayBadge: /garantizar|proteg/i.test(lower) ? "check" : undefined,
    });
  }
  if (/salario|sueldo|n[oó]mina|euro|subsidio|ingreso|compra|cesta/i.test(lower)) {
    pushObj({
      kind: /compra|aliment|necesidad/i.test(lower) ? "shopping-basket" : "banknote",
      motion: "float",
      overlayBadge: isNegated ? "cross" : /pagada/i.test(lower) ? "stamp-green" : undefined,
      overlayText: /pagada/i.test(lower) ? "PAGADAS" : undefined,
    });
  }
  if (/cuesta|calcul|cifra|gasto/i.test(lower)) {
    pushObj({ kind: "calculator", motion: "float" });
  }

  if (/hora|horas|reloj|24\s*h|minuto|tiempo/i.test(lower)) {
    pushObj({ kind: "analog-clock", motion: "pulse" });
  }
  // Fechas y meses SIEMPRE muestran el icono Calendario (nunca Wi-Fi).
  if (/enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|plazo|calendario|d[ií]a|domingo|a[nñ]os|\b\d{1,2}\b(?!%|€)/i.test(lower)) {
    const dayMatch = lower.match(/\b(\d{1,2})\b/);
    pushObj({ kind: "calendar", label: dayMatch ? dayMatch[1] : "29", sublabel: "FECHA", motion: "bob" });
  }
  if (/guarder[ií]a|beb[eé]|natalidad/i.test(lower)) {
    pushObj({ kind: "stroller", motion: "slide-right" });
  }
  // Lupa solo si el guion dice "analizamos"/"letra pequeña" y aún no se ha usado este vídeo.
  if (allowMagnifier && /analiz|letra peque[nñ]a/i.test(lower)) {
    pushObj({ kind: "magnifying-glass", motion: "float" });
  }
  if (/segur|proteg|candado|cerrad|bloque/i.test(lower)) {
    pushObj({ kind: "padlock", motion: "pulse" });
  }
  if (/anunci|imponer|comunic|protest|meg[aá]fono|redes/i.test(lower)) {
    pushObj({ kind: "megaphone", motion: "swing" });
  }
  // Barras solo con cifras reales (%, €, millones).
  if (hasRealNumeric && /crecim|estad[ií]st|gr[aá]fica|porcentaje/i.test(lower)) {
    pushObj({ kind: "bar-chart", motion: "pulse" });
  }

  if (/familia|hijos|padres|ni[nñ]os/i.test(lower)) {
    pushObj({ kind: "pawn-family", motion: "bob" });
  } else if (/trabaja|aut[oó]nomo|empleado|jefe|turno|camarero/i.test(lower)) {
    pushObj({ kind: "pawn-worker", motion: "bob" });
  } else if (/pensi[oó]n|mayor|jubilad/i.test(lower)) {
    pushObj({ kind: "pawn-elder", motion: "float" });
  } else if (/persona|ciudadan|millon|extranjer|alumno|gente|invasor|espa[nñ]oles|sociedad/i.test(lower)) {
    pushObj({ kind: "pawn-group", motion: "bob" });
  }

  if (parties.length > 0 && candidates.length < 2) {
    pushObj({
      kind: "document",
      label: parties[0].title,
      color: parties[0].accentColor,
      overlayBadge: /oficial/i.test(lower) ? "stamp-red" : undefined,
      overlayText: "OFICIAL",
      motion: "float",
    });
  }

  if (candidates.length === 0) {
    const sem = analyzeSentenceSemantics(sentence, idx);
    const mapToKind: Record<string, FlatStickerKind> = {
      "taxes-coins": "coin",
      "bank-vault": "school-building",
      "chart-rise": "bar-chart",
      "chart-drop": "bar-chart",
      "shield-lock": "shield-check",
      "law-gavel": "gavel",
      "house-key": "house",
      "city-building": "factory",
      "clock-time": "analog-clock",
      "history-scroll": "bookshelf",
      "brain-idea": "lightbulb-bolt",
      "globe-world": "world-route",
      "energy-bolt": "lightbulb-bolt",
      "people-society": "pawn-group",
      "megaphone-news": "megaphone",
      "book-study": "bookshelf",
      "heart-health": "heart",
    };
    pushObj({
      kind: mapToKind[sem.icon] || "document",
      label: sem.shortLabel.toUpperCase(),
      motion: "float",
    });
  }
  if (candidates.length === 1) {
    const first = candidates[0].kind;
    if (first === "spain-map" || first === "cargo-ship" || first === "car" || first === "house") {
      pushObj({ kind: "pawn-citizen", color: idx % 2 === 0 ? "#2563EB" : "#16A34A", motion: "bob" });
    } else if (first === "pawn-citizen" || first === "pawn-group" || first === "pawn-worker") {
      pushObj({
        kind: isDecrease ? "banknote" : "document",
        overlayBadge: isDecrease ? "arrow-down" : isIncrease ? "arrow-up" : undefined,
        motion: "float",
      });
    } else {
      pushObj({ kind: "pawn-citizen", color: "#2563EB", motion: "bob" });
    }
  }

  const slotLayouts: Record<number, FlatStickerSlot[]> = {
    1: ["center"],
    2: ["left", "right"],
    3: ["top-left", "top-right", "center"],
    4: ["top-left", "top-right", "bottom-left", "bottom-right"],
  };

  if (toneMood !== "neutral" && !candidates.some((c) => c.kind.startsWith("pawn-")) && candidates.length < 4) {
    pushObj({
      kind: "pawn-citizen",
      color: toneMood === "alert" ? "#E63926" : "#16A34A",
      motion: "bob",
    });
  }

  if ((isNegated || isDropCrisis) && candidates[0]) {
    if (!candidates[0].overlayBadge) {
      candidates[0].overlayBadge = isNegated ? "prohibited" : "cross";
    }
    if (candidates[0].overlayBadge === "prohibited" && !candidates[0].overlayText) {
      candidates[0].overlayText = "PROHIBIDO";
    }
  }

  const slots = slotLayouts[Math.min(4, candidates.length)] || slotLayouts[2];
  const objects: FlatStickerObject[] = candidates.slice(0, 4).map((c, cIdx) => ({
    ...c,
    mood: c.kind.startsWith("pawn-") ? toneMood : c.mood,
    slot: slots[cIdx],
    scale: candidates.length >= 4 ? 0.92 : candidates.length === 3 ? 0.98 : 1.05,
    enterDelayFrames: cIdx * 7,
  }));

  const scanWithMagnifier = allowMagnifier && /analiz|letra peque[nñ]a/i.test(lower);

  const impactShake = objects.some(
    (o) => o.overlayBadge === "prohibited" || o.overlayBadge === "cross"
  );

  let comparisonRows: FlatComparisonRow[] | undefined;
  if (/6 horas|de 4 a 6|de 2 a 4|menos de 2|tramos|tabla/i.test(lower)) {
    comparisonRows = [
      { leftLabel: "6 h o más", rightIcons: ["analog-clock", "analog-clock", "analog-clock", "analog-clock"] },
      { leftLabel: "De 4 a 6 h", rightIcons: ["analog-clock", "analog-clock", "analog-clock"] },
      { leftLabel: "De 2 a 4 h", rightIcons: ["analog-clock", "analog-clock"] },
      { leftLabel: "Menos de 2 h", rightText: "✗ Ninguna", isDenied: true },
    ];
  }

  return { objects, comparisonRows, scanWithMagnifier, impactShake };
}

function pickHighlightKeyword(headline: string): string {
  const stopWords = new Set([
    "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "en", "por", "para",
    "con", "sin", "sobre", "entre", "que", "como", "cómo", "este", "esta", "esto", "más", "mas",
    "pero", "cuando", "donde", "todo", "cada", "solo", "muy", "sus", "son", "hay", "fue",
    "empieza", "muestra", "explica", "directamente", "actuales", "miramos", "cambia", "cambian",
    "primer", "segundo", "tercer", "punto", "factor", "bloque", "escena", "tu", "su", "al",
  ]);
  const words = headline
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w.toLowerCase()));
  if (words.length === 0) {
    const all = headline.split(/\s+/).filter(Boolean);
    return all[all.length - 1] || "Clave";
  }
  return words.sort((a, b) => b.length - a.length)[0];
}

const CLOSING_CTAS = [
  "¿Qué opinas sobre esto? Te leo en comentarios 👇",
  "¿Estás de acuerdo? Déjalo en comentarios 👇",
  "¿Cómo te afecta esta medida? Cuéntamelo abajo 👇",
];

const DISTINCT_SUMMARY_ICON_POOL: FlatStickerKind[] = [
  "shield-check",
  "bar-chart",
  "piggy-bank",
  "gavel",
  "spain-map",
  "house",
  "pawn-group",
  "lightbulb-bolt",
];

export function buildFlatExplainerRichPlan(
  segments: string[],
  durations: number[],
  shortTitle: string
): FlatExplainerScene[] {
  const cleanShortTitle = stripMarkdown(shortTitle);
  const totalSpoken = segments.length;
  const totalSteps = 5;
  let sunburstUsed = false;
  let magnifierUsed = false;
  let primaryTopicIcon: FlatStickerKind = "shield-check";
  let primaryRegions: string[] | undefined;

  const layoutCycle: FlatSceneLayout[] = [
    "diagonal-flow",
    "horizontal-compare",
    "hero-counter-top",
    "feature-card-list",
  ];

  const spokenScenes: FlatExplainerScene[] = segments.map((rawLine, idx) => {
    const line = stripMarkdown(rawLine);
    const lower = line.toLowerCase();
    const sem = analyzeSentenceSemantics(line, idx);
    const parties = detectParties(line);
    const regions = detectSpainRegions(line);
    const scheduleBar = detectScheduleBar(line);
    const numCards = extractNumericCards(line, Boolean(scheduleBar));
    const hasRealNumeric =
      numCards.some((c) => c.variant === "counter") ||
      /%|€|millones|millón|euros|porcentaje/i.test(lower);
    const magnifierAllowed = !magnifierUsed;
    const { objects, comparisonRows, scanWithMagnifier, impactShake } = buildObjectsForSentence(
      line,
      parties,
      regions,
      idx,
      hasRealNumeric,
      magnifierAllowed
    );
    if (objects.some((o) => o.kind === "magnifying-glass")) magnifierUsed = true;

    if (idx === 0 && objects[0]) {
      primaryTopicIcon = objects[0].kind;
      primaryRegions = objects[0].regionIds;
    }

    const cards: FlatCardItem[] = [
      ...parties.slice(0, 3).map(
        (p): FlatCardItem => ({
          title: p.title,
          accentColor: p.accentColor,
          textColor: p.textColor,
          variant: "party",
        })
      ),
      ...numCards,
    ].slice(0, 3);

    const headline = idx === 0 ? cleanShortTitle : buildFlatHeadline(line, sem.shortLabel);
    const stepNumber = Math.min(totalSteps, Math.floor((idx * totalSteps) / Math.max(1, totalSpoken)) + 1);

    const isSunburstLine =
      !sunburstUsed &&
      idx > 0 &&
      idx <= 2 &&
      (/\bpaso a paso\b/i.test(line) ||
        (totalSpoken >= 7 && idx === 1 && parties.length === 0 && regions.length === 0 && numCards.length === 0));

    if (isSunburstLine) {
      sunburstUsed = true;
    }

    const isPollCard = totalSpoken >= 4 && idx === totalSpoken - 1;
    const isSummaryGrid = totalSpoken >= 5 ? idx === totalSpoken - 2 : false;

    // "En resumen:" se construye al final con 4 conclusiones completas y gramaticales.

    let layout: FlatSceneLayout = layoutCycle[idx % layoutCycle.length];
    if (isSunburstLine) layout = "sunburst-intro";
    else if (isPollCard) layout = "poll-card";
    else if (isSummaryGrid) layout = "summary-grid";
    else if (comparisonRows) layout = "comparison-rows";
    else if (scheduleBar) layout = "schedule-timeline";
    else if (parties.length >= 2) layout = "horizontal-compare";
    else if (numCards.some((c) => c.variant === "counter") && idx > 0) {
      layout = idx % 2 === 0 ? "hero-counter-top" : layoutCycle[idx % layoutCycle.length];
    }

    const finalHeadline = isSunburstLine
      ? "Paso a paso"
      : isSummaryGrid
      ? "En resumen:"
      : isPollCard
      ? "¿Qué opinas tú?"
      : headline;

    const scales: FlatExplainerScene["cameraScale"][] = ["wide", "closeup", "pop-tilt"];
    const wordCount = line.split(/\s+/).filter(Boolean).length;

    const compareLeftLabel = toShortThreeWordConcept(
      parties[0]?.title || objects[0]?.label || sem.shortLabel,
      "Opción A"
    );
    const compareRightLabel = toShortThreeWordConcept(
      parties[1]?.title || cards[1]?.title || objects[1]?.label || "Impacto clave",
      "Opción B"
    );

    const counterCard = cards.find((c) => c.variant === "counter");
    const featurePoints = [
      toCompleteSummaryConcept(line, headline),
      parties[0]
        ? `Postura de ${parties[0].title}`
        : sem.shortLabel
        ? `Enfoque: ${sem.shortLabel}`
        : "Contexto clave",
      counterCard
        ? `Dato real: ${counterCard.counterEnd}${counterCard.counterSuffix ?? ""}`
        : "Análisis narrativo",
    ];

    return {
      id: `flat-scene-${idx + 1}`,
      durationSec: durations[idx] ?? 3,
      stepNumber,
      totalSteps,
      headline: finalHeadline,
      highlightedKeyword: isSunburstLine
        ? "paso"
        : isSummaryGrid
        ? "resumen:"
        : isPollCard
        ? "opinas"
        : pickHighlightKeyword(finalHeadline),
      stickerIcon: sem.icon,
      stickerBadge: sem.shortLabel.toUpperCase(),
      captionLine: line,
      cameraScale: scales[idx % scales.length],
      layout,
      showStepCircles: !isSunburstLine && !isSummaryGrid && !isPollCard && idx > 0,
      sunburstLabel: "PASO A PASO",
      sunburstSublabel: "CLAVES DEL TEMA",
      scheduleBar,
      objects,
      cards,
      comparisonRows,
      pollOptions: isPollCard ? ["Sí", "No", "Depende"] : undefined,
      scanWithMagnifier: !isSunburstLine && !isSummaryGrid && !isPollCard ? scanWithMagnifier : false,
      impactShake: !isSunburstLine && !isSummaryGrid && !isPollCard ? impactShake : false,
      featurePoints: layout === "feature-card-list" ? featurePoints : undefined,
      compareLeftLabel: layout === "horizontal-compare" ? compareLeftLabel : undefined,
      compareRightLabel: layout === "horizontal-compare" ? compareRightLabel : undefined,
      compareSymbol: parties.length >= 2 || /frente|contra|vs|frente a/i.test(line) ? "VS" : "→",
      spokenWordCount: wordCount,
    };
  });

  // "En resumen:": 4 tarjetas con conclusiones completas y gramaticales, cada una con icono distinto y coherente.
  const summarySceneIdx = spokenScenes.findIndex((s) => s.layout === "summary-grid");
  if (summarySceneIdx >= 0) {
    const allParties: PartyRule[] = [];
    const allRegions: string[] = [];
    let hasEconomic = false;
    let detectedDay: string | undefined;
    for (const rawLine of segments) {
      const line = stripMarkdown(rawLine);
      const lower = line.toLowerCase();
      for (const p of detectParties(line)) {
        if (!allParties.some((x) => x.title === p.title)) allParties.push(p);
      }
      for (const r of detectSpainRegions(line)) {
        if (!allRegions.includes(r)) allRegions.push(r);
      }
      if (/%|€|millones|millón|euros|porcentaje/i.test(lower)) hasEconomic = true;
      if (!detectedDay) {
        const m = line.match(/\b(\d{1,2})\b(?!%|€)/);
        if (m) detectedDay = m[1];
        else if (/enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre/i.test(lower)) {
          detectedDay = "fecha";
        }
      }
    }

    const DISTINCT_POOL: FlatStickerKind[] = [
      "hemicycle-seats",
      "calendar",
      "piggy-bank",
      "gavel",
      "shield-check",
      "spain-map",
      "lightbulb-bolt",
      "pawn-group",
    ];
    const usedIcons = new Set<FlatStickerKind>();
    const finalSummary: FlatSummaryItem[] = [];

    const addSummary = (text: string, preferredIcon: FlatStickerKind) => {
      let icon = preferredIcon;
      if (usedIcons.has(icon)) {
        const alt = DISTINCT_POOL.find((k) => !usedIcons.has(k));
        if (!alt) return;
        icon = alt;
      }
      usedIcons.add(icon);
      finalSummary.push({ icon, text });
    };

    // 1. Quién / debate
    if (allParties.length >= 2) addSummary(`Debate a ${allParties.length}`, "hemicycle-seats");
    else if (allParties.length === 1) addSummary(`Postura de ${allParties[0].title}`, "pawn-citizen");
    else addSummary("Tema del día", "shield-check");

    // 2. Fecha
    if (detectedDay && detectedDay !== "fecha") addSummary(`Fecha: ${detectedDay}-N`, "calendar");
    else addSummary("Fecha clave", "calendar");

    // 3. Alcance / tema
    if (hasEconomic) addSummary("Impacto económico", "piggy-bank");
    else if (allRegions.length > 0) addSummary("Alcance en España", "spain-map");
    else addSummary("Clave del asunto", "lightbulb-bolt");

    // 4. Propuestas
    addSummary("Propuestas clave", "gavel");

    while (finalSummary.length < 4) {
      const alt = DISTINCT_POOL.find((k) => !usedIcons.has(k));
      if (!alt) break;
      usedIcons.add(alt);
      finalSummary.push({ icon: alt, text: "Clave del asunto" });
    }

    spokenScenes[summarySceneIdx].summaryItems = finalSummary.slice(0, 4);
  }

  // Dedicated 2.5s closing card AFTER voiceover ends, showing clean full topic title + viral comment CTA
  const cleanClosingTopic = cleanShortTitle.replace(/[.?!:]+$/, "").trim() || "Conclusión clave";
  const ctaLine = CLOSING_CTAS[totalSpoken % CLOSING_CTAS.length];
  const closingScene: FlatExplainerScene = {
    id: `flat-scene-${spokenScenes.length + 1}`,
    durationSec: 2.5,
    stepNumber: totalSteps,
    totalSteps,
    headline: cleanClosingTopic,
    highlightedKeyword: pickHighlightKeyword(cleanClosingTopic),
    stickerIcon: "shield-lock",
    stickerBadge: "CIERRE",
    captionLine: "",
    cameraScale: "pop-tilt",
    layout: "closing-card",
    showStepCircles: false,
    closingIcon: primaryTopicIcon,
    objects: primaryRegions
      ? [{ kind: primaryTopicIcon, regionIds: primaryRegions, slot: "center", motion: "none" }]
      : undefined,
    sourcesLine: ctaLine,
    spokenWordCount: 0,
  };

  return [...spokenScenes, closingScene];
}
