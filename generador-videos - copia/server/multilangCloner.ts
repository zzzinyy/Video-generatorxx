import { VOICE_PRESETS } from "../scripts/tts";
import { StyleId } from "../src/types/video";
import { buildSocialCopyPackage, formatSocialCopyFile } from "../src/utils/socialCopy";
import { translateText } from "./translator";

/**
 * Clones props, headlines, paper labels, stamps, and summary cards into English ("en")
 * or Portuguese ("pt") for high-RPM international multi-channel dubbing.
 */
export async function translatePropsForLanguage(params: {
  props: Record<string, unknown>;
  script: string;
  styleId: StyleId;
  targetLang: "en" | "pt";
}): Promise<{
  translatedScript: string;
  translatedProps: Record<string, unknown>;
  voice: string;
  socialTxt: string;
  speechLines?: Array<{ speaker: "me" | "other"; text: string }>;
}> {
  const { props, script, styleId, targetLang } = params;
  const cloned = structuredClone(props);
  const translatedScript = await translateText(script || String(cloned.script || ""), targetLang);
  cloned.script = translatedScript;

  if (typeof cloned.title === "string") {
    cloned.title = await translateText(cloned.title, targetLang);
  }
  if (typeof cloned.subtitle === "string") {
    cloned.subtitle = await translateText(cloned.subtitle, targetLang);
  }
  if (typeof cloned.bannerTopRed === "string") {
    cloned.bannerTopRed = await translateText(cloned.bannerTopRed, targetLang);
  }
  if (typeof cloned.bannerTopYellow === "string") {
    cloned.bannerTopYellow = await translateText(cloned.bannerTopYellow, targetLang);
  }

  if (Array.isArray(cloned.scenes)) {
    for (const rawScene of cloned.scenes) {
      const sc = rawScene as Record<string, unknown>;
      for (const field of [
        "headline",
        "title",
        "text",
        "subline",
        "captionLine",
        "sourcesLine",
        "compareLeftLabel",
        "compareRightLabel",
        "sunburstLabel",
        "sunburstSublabel",
      ]) {
        if (typeof sc[field] === "string" && sc[field]) {
          sc[field] = await translateText(String(sc[field]), targetLang);
        }
      }
      if (Array.isArray(sc.objects)) {
        for (const obj of sc.objects as Array<Record<string, unknown>>) {
          if (typeof obj.label === "string" && obj.label) {
            obj.label = (await translateText(obj.label, targetLang)).toUpperCase().slice(0, 12);
          }
          if (typeof obj.overlayText === "string" && obj.overlayText) {
            obj.overlayText = (await translateText(obj.overlayText, targetLang)).toUpperCase().slice(0, 12);
          }
        }
      }
      if (Array.isArray(sc.cards)) {
        for (const card of sc.cards as Array<Record<string, unknown>>) {
          if (typeof card.title === "string" && card.title && card.variant !== "party") {
            card.title = (await translateText(card.title, targetLang)).toUpperCase();
          }
        }
      }
      if (Array.isArray(sc.summaryItems)) {
        for (const item of sc.summaryItems as Array<Record<string, unknown>>) {
          if (typeof item.text === "string" && item.text) {
            item.text = await translateText(item.text, targetLang);
          }
        }
      }
      if (Array.isArray(sc.pollOptions)) {
        sc.pollOptions = targetLang === "en" ? ["Yes", "No", "Depends"] : ["Sim", "Não", "Depende"];
      }
    }
  }

  let speechLines: Array<{ speaker: "me" | "other"; text: string }> | undefined;
  if (styleId === "chat-story" && Array.isArray(cloned.messages)) {
    speechLines = [];
    for (const rawMsg of cloned.messages as Array<Record<string, unknown>>) {
      if (typeof rawMsg.text === "string") {
        rawMsg.text = await translateText(rawMsg.text, targetLang);
        speechLines.push({
          speaker: rawMsg.sender === "me" ? "me" : "other",
          text: String(rawMsg.text),
        });
      }
    }
    cloned.contactStatus = targetLang === "en" ? "online" : "online";
  }

  const voice = targetLang === "en" ? VOICE_PRESETS.enStory : VOICE_PRESETS.ptMale;
  const pkg = buildSocialCopyPackage(cloned, styleId, translatedScript, targetLang);
  const socialTxt = formatSocialCopyFile(pkg, styleId, translatedScript);

  return {
    translatedScript,
    translatedProps: cloned,
    voice,
    socialTxt,
    speechLines,
  };
}
