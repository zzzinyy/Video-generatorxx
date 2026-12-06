export function looksLikeEnglish(text: string): boolean {
  const lower = ` ${text.toLowerCase()} `;
  const spanishHits = [
    " el ",
    " la ",
    " los ",
    " las ",
    " un ",
    " una ",
    " que ",
    " por ",
    " para ",
    " con ",
    " pero ",
    " cuando ",
    " porque ",
    " historia ",
    " colegio ",
    " banco ",
    " bosque ",
    " dinero ",
    "ñ",
    "á",
    "é",
    "í",
    "ó",
    "ú",
    "¿",
    "¡",
  ].filter((token) => lower.includes(token)).length;

  const englishHits = [
    " the ",
    " and ",
    " with ",
    " when ",
    " into ",
    " school ",
    " bank ",
    " forest ",
    " money ",
    " suddenly ",
  ].filter((token) => lower.includes(token)).length;

  if (spanishHits >= 1) return false;
  return englishHits >= 2;
}

export async function translateText(text: string, targetLang: "en" | "pt"): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (targetLang === "en" && looksLikeEnglish(trimmed)) return trimmed;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      trimmed
    )}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = (data[0] as unknown[][])
          .map((seg) => (typeof seg?.[0] === "string" ? seg[0] : ""))
          .join("")
          .trim();
        if (translated) return translated;
      }
    }
  } catch {
    // fallback below
  }

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      trimmed.slice(0, 480)
    )}&langpair=es|${targetLang}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const json = (await res.json()) as { responseData?: { translatedText?: string } };
      const t = json.responseData?.translatedText?.trim();
      if (t) return t;
    }
  } catch {
    // fallback below
  }

  if (targetLang === "pt") {
    return trimmed
      .replace(/\b(y)\b/gi, "e")
      .replace(/\b(el|la)\b/gi, "o")
      .replace(/\b(los|las)\b/gi, "os")
      .replace(/\bsobre\b/gi, "sobre")
      .replace(/\bimpuestos\b/gi, "impostos")
      .replace(/\bprecios\b/gi, "preços")
      .replace(/\bcasa\b/gi, "casa")
      .replace(/\bdinero\b/gi, "dinheiro");
  }

  return trimmed
    .replace(/\b(un|una)\b/gi, "a")
    .replace(/\b(el|la|los|las)\b/gi, "the")
    .replace(/\bcolegio\b/gi, "school")
    .replace(/\bbanco\b/gi, "bank")
    .replace(/\bbosque\b/gi, "forest")
    .replace(/\bciudad\b/gi, "city")
    .replace(/\bcasa\b/gi, "house")
    .replace(/\bcafetería\b/gi, "cafe")
    .replace(/\bdinero\b/gi, "money");
}

export async function translateToEnglish(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return "A mysterious adventure begins in the city.";
  return translateText(trimmed, "en");
}
