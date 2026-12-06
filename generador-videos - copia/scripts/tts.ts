import fs from "node:fs";
import path from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
  startSec: number;
  endSec: number;
}

export interface VoiceoverResult {
  audioPath: string;
  metadataPath: string;
  voice: string;
  durationSec: number;
  words: WordTiming[];
  lineTimings?: Array<{ startSec: number; endSec: number }>;
}

interface RawWordBoundaryItem {
  Type?: string;
  Data?: {
    Offset?: number;
    Duration?: number;
    text?: {
      Text?: string;
    };
  };
}

export const VOICE_PRESETS = {
  esFemale: "es-ES-XimenaNeural",
  esMale: "es-ES-AlvaroNeural",
  esFemaleAlt: "es-ES-ElviraNeural",
  esLatamFemale: "es-MX-DaliaNeural",
  esLatam: "es-MX-JorgeNeural",
  enStory: "en-US-AndrewMultilingualNeural",
  enFemale: "en-US-AvaMultilingualNeural",
  enMale: "en-US-BrianNeural",
  ptMale: "pt-BR-AntonioNeural",
  ptFemale: "pt-BR-FranciscaNeural",
} as const;

const VOICE_FALLBACKS: Record<string, string> = {
  "es-ES-XimenaNeural": "es-ES-ElviraNeural",
  "es-MX-DaliaNeural": "es-MX-JorgeNeural",
  "en-US-AndrewMultilingualNeural": "en-US-AndrewNeural",
  "en-US-AvaMultilingualNeural": "en-US-AvaNeural",
  "pt-BR-FranciscaNeural": "pt-BR-AntonioNeural",
};

const TICKS_PER_MS = 10_000;

function normalizeSiglasYFechas(text: string): string {
  return text
    // Fechas tipo "29N" -> "veintinueve ene" para que edge-tts las lea de forma natural
    .replace(/\b29N\b/gi, "veintinueve ene")
    // Siglas leídas como palabra, no letra por letra: "PSOE" -> "Psoe"
    .replace(/\bPSOE\b/gi, "Psoe")
    .replace(/\b26N\b/gi, "veintiséis ene")
    .replace(/\b(\d{1,2})N\b/gi, "$1 ene");
}

function sanitizeForSpeech(text: string): string {
  return normalizeSiglasYFechas(text)
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/[#`~]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[<>&]/g, (ch) => {
      if (ch === "<") return " ";
      if (ch === ">") return " ";
      return " ";
    })
    .trim();
}

/**
 * Adds natural breathing micro-pauses on commas/colons and extracts prosody segments.
 */
function buildProsodySegments(
  cleanText: string,
  baseRate: string
): Array<{ text: string; rate: string; pitch: string; pauseMsAfter: number }> {
  const sentences = cleanText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) {
    return [{ text: cleanText, rate: baseRate, pitch: "+0Hz", pauseMsAfter: 180 }];
  }

  const baseNum = parseInt(baseRate.replace(/[^\d+-]/g, ""), 10) || 6;

  return sentences.map((sentence) => {
    // Micro respiratory pause hint for commas/colons
    const naturalText = sentence
      .replace(/,\s+/g, ", ")
      .replace(/:\s+/g, ". ");

    const isQuestion = /[?¿]/.test(sentence);
    const isExclamationOrReveal =
      /[!¡]/.test(sentence) ||
      /\b(pero|cuidado|atenci[oó]n|secreto|dato|revel|impact|espera|mira|wait|shocking)\b/i.test(sentence);

    if (isQuestion) {
      return {
        text: naturalText,
        rate: `+${Math.min(18, Math.max(4, baseNum + 3))}%`,
        pitch: "+4Hz",
        pauseMsAfter: 160,
      };
    }

    if (isExclamationOrReveal) {
      return {
        text: naturalText,
        rate: `${baseNum >= 3 ? `+${Math.max(1, baseNum - 4)}` : baseRate}%`.replace("%%", "%"),
        pitch: "-2Hz",
        pauseMsAfter: 210,
      };
    }

    return {
      text: naturalText,
      rate: baseRate,
      pitch: "+0Hz",
      pauseMsAfter: 140,
    };
  });
}

function parseMp3DurationSec(mp3Buffer: Buffer): number {
  let offset = 0;
  // Skip ID3v2 header if present
  if (
    mp3Buffer.length >= 10 &&
    mp3Buffer[0] === 0x49 &&
    mp3Buffer[1] === 0x44 &&
    mp3Buffer[2] === 0x33
  ) {
    const tagSize =
      ((mp3Buffer[6] & 0x7f) << 21) |
      ((mp3Buffer[7] & 0x7f) << 14) |
      ((mp3Buffer[8] & 0x7f) << 7) |
      (mp3Buffer[9] & 0x7f);
    offset = 10 + tagSize;
  }

  const bitratesMpeg1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
  const bitratesMpeg2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
  const sampleRatesMpeg1 = [44100, 48000, 32000, 0];
  const sampleRatesMpeg2 = [22050, 24000, 16000, 0];

  let totalSec = 0;
  while (offset + 4 <= mp3Buffer.length) {
    if (mp3Buffer[offset] !== 0xff || (mp3Buffer[offset + 1] & 0xe0) !== 0xe0) {
      offset++;
      continue;
    }

    const versionBits = (mp3Buffer[offset + 1] >> 3) & 0x03; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
    const layerBits = (mp3Buffer[offset + 1] >> 1) & 0x03; // 1 = Layer III
    const bitrateIdx = (mp3Buffer[offset + 2] >> 4) & 0x0f;
    const srIdx = (mp3Buffer[offset + 2] >> 2) & 0x03;
    const padding = (mp3Buffer[offset + 2] >> 1) & 0x01;

    if (layerBits !== 1 || bitrateIdx === 0 || bitrateIdx === 15 || srIdx === 3) {
      offset++;
      continue;
    }

    const isMpeg1 = versionBits === 3;
    const bitrate = (isMpeg1 ? bitratesMpeg1L3[bitrateIdx] : bitratesMpeg2L3[bitrateIdx]) * 1000;
    const srBase = isMpeg1 ? sampleRatesMpeg1[srIdx] : sampleRatesMpeg2[srIdx];
    const sampleRate = versionBits === 0 ? srBase / 2 : srBase;
    if (!bitrate || !sampleRate) {
      offset++;
      continue;
    }

    const samplesPerFrame = isMpeg1 ? 1152 : 576;
    const frameLen = Math.floor(((samplesPerFrame / 8) * bitrate) / sampleRate) + padding;
    if (frameLen < 4 || offset + frameLen > mp3Buffer.length) break;

    totalSec += samplesPerFrame / sampleRate;
    offset += frameLen;
  }

  return Number(totalSec.toFixed(3));
}

function createSilentMp3Frames(durationMs: number): Buffer {
  // Valid silent MPEG-2 Layer III frame @ 24kHz mono 96kbps (288 bytes, 24ms each)
  const frameLen = 288;
  const frameCount = Math.max(1, Math.round(durationMs / 24));
  const frame = Buffer.alloc(frameLen, 0);
  // Header: FFF3 A4 C0 (sync, MPEG2, Layer III, no CRC, 96kbps, 24kHz, no pad, mono)
  frame[0] = 0xff;
  frame[1] = 0xf3;
  frame[2] = 0xa4;
  frame[3] = 0xc0;
  return Buffer.concat(Array.from({ length: frameCount }, () => frame));
}

function parseBoundaryItems(rawItems: RawWordBoundaryItem[], offsetMs = 0): WordTiming[] {
  const words: WordTiming[] = [];
  for (const item of rawItems) {
    if (item.Type !== "WordBoundary") continue;
    const text = item.Data?.text?.Text?.trim();
    if (!text) continue;
    const offsetTicks = item.Data?.Offset ?? 0;
    const durationTicks = item.Data?.Duration ?? 2_500_000;
    const startMs = Math.round(offsetTicks / TICKS_PER_MS) + offsetMs;
    const endMs = Math.max(
      startMs + 80,
      Math.round((offsetTicks + durationTicks) / TICKS_PER_MS) + offsetMs
    );
    words.push({
      word: text,
      startMs,
      endMs,
      startSec: Number((startMs / 1000).toFixed(3)),
      endSec: Number((endMs / 1000).toFixed(3)),
    });
  }
  return words;
}

function estimateFallbackWordTimings(text: string, durationSec = 4, offsetMs = 0): WordTiming[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const stepMs = Math.max(180, Math.round((durationSec * 1000) / tokens.length));
  return tokens.map((word, idx) => {
    const startMs = idx * stepMs + offsetMs;
    const endMs = startMs + Math.max(140, stepMs - 30);
    return {
      word,
      startMs,
      endMs,
      startSec: Number((startMs / 1000).toFixed(3)),
      endSec: Number((endMs / 1000).toFixed(3)),
    };
  });
}

async function synthesizeSingleChunk(params: {
  text: string;
  tempDir: string;
  voice: string;
  rate: string;
  pitch: string;
}): Promise<{ buffer: Buffer; words: WordTiming[]; durationSec: number; activeVoice: string }> {
  const { text, tempDir, voice, rate, pitch } = params;
  let lastError: unknown;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const tts = new MsEdgeTTS();
    const activeVoice = attempt >= 2 && VOICE_FALLBACKS[voice] ? VOICE_FALLBACKS[voice] : voice;
    try {
      await tts.setMetadata(activeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, {
        wordBoundaryEnabled: true,
        sentenceBoundaryEnabled: false,
      });

      const subDir = path.join(tempDir, `chunk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      fs.mkdirSync(subDir, { recursive: true });

      const { audioFilePath, metadataFilePath } = await tts.toFile(subDir, text, {
        rate,
        pitch,
      });

      const buffer = fs.readFileSync(audioFilePath);
      let words: WordTiming[] = [];
      if (metadataFilePath && fs.existsSync(metadataFilePath)) {
        const parsed = JSON.parse(fs.readFileSync(metadataFilePath, "utf8")) as {
          Metadata?: RawWordBoundaryItem[];
        };
        words = parseBoundaryItems(parsed.Metadata ?? [], 0);
      }

      const parsedDuration = parseMp3DurationSec(buffer);
      const lastWordEnd = words.length > 0 ? words[words.length - 1].endSec : 1.5;
      const durationSec = Math.max(parsedDuration, lastWordEnd);
      if (words.length === 0) {
        words = estimateFallbackWordTimings(text, durationSec, 0);
      }

      fs.rmSync(subDir, { recursive: true, force: true });
      return { buffer, words, durationSec, activeVoice };
    } catch (err) {
      lastError = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    } finally {
      tts.close();
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function generateVoiceover(params: {
  text: string;
  outputDir: string;
  baseName?: string;
  voice?: string;
  rate?: string;
}): Promise<VoiceoverResult> {
  const {
    text,
    outputDir,
    baseName = `voice_${Date.now()}`,
    voice = VOICE_PRESETS.esMale,
    rate = "+7%",
  } = params;

  const cleanText = sanitizeForSpeech(text);
  if (!cleanText) {
    throw new Error("El guion está vacío; no se puede generar la voz en off.");
  }

  fs.mkdirSync(outputDir, { recursive: true });
  const tempSubdir = path.join(outputDir, `.tmp_${baseName}`);
  fs.mkdirSync(tempSubdir, { recursive: true });

  const finalAudioPath = path.join(outputDir, `${baseName}.mp3`);
  const finalMetaPath = path.join(outputDir, `${baseName}.words.json`);

  try {
    const segments = buildProsodySegments(cleanText, rate);
    const buffers: Buffer[] = [];
    const allWords: WordTiming[] = [];
    let cursorMs = 0;
    let activeVoiceUsed = voice;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const chunk = await synthesizeSingleChunk({
        text: seg.text,
        tempDir: tempSubdir,
        voice,
        rate: seg.rate,
        pitch: seg.pitch,
      });

      activeVoiceUsed = chunk.activeVoice;
      buffers.push(chunk.buffer);

      for (const w of chunk.words) {
        allWords.push({
          word: w.word,
          startMs: w.startMs + cursorMs,
          endMs: w.endMs + cursorMs,
          startSec: Number(((w.startMs + cursorMs) / 1000).toFixed(3)),
          endSec: Number(((w.endMs + cursorMs) / 1000).toFixed(3)),
        });
      }

      const chunkDurMs = Math.round(chunk.durationSec * 1000);
      cursorMs += chunkDurMs;

      if (i < segments.length - 1 && seg.pauseMsAfter > 0) {
        const silentBuf = createSilentMp3Frames(seg.pauseMsAfter);
        const realPauseMs = Math.round(parseMp3DurationSec(silentBuf) * 1000) || seg.pauseMsAfter;
        buffers.push(silentBuf);
        cursorMs += realPauseMs;
      }
    }

    const combinedBuffer = Buffer.concat(buffers);
    fs.writeFileSync(finalAudioPath, combinedBuffer);

    const realMp3Sec = parseMp3DurationSec(combinedBuffer);
    const lastEndSec = allWords.length > 0 ? allWords[allWords.length - 1].endSec : 4;
    // 100% del audio .mp3 + 1.5 segundos finales para que nada se corte
    const durationSec = Number((Math.max(realMp3Sec, lastEndSec) + 1.5).toFixed(2));

    const payload: VoiceoverResult = {
      audioPath: finalAudioPath,
      metadataPath: finalMetaPath,
      voice: activeVoiceUsed,
      durationSec,
      words: allWords,
    };

    fs.writeFileSync(finalMetaPath, JSON.stringify(payload, null, 2), "utf8");
    return payload;
  } finally {
    fs.rmSync(tempSubdir, { recursive: true, force: true });
  }
}

export async function generateDialogueVoiceover(params: {
  lines: Array<{ speaker: "me" | "other"; text: string }>;
  outputDir: string;
  baseName?: string;
  voiceMe?: string;
  voiceOther?: string;
}): Promise<VoiceoverResult> {
  const {
    lines,
    outputDir,
    baseName = `chat_${Date.now()}`,
    voiceMe = VOICE_PRESETS.esMale,
    voiceOther = VOICE_PRESETS.esFemale,
  } = params;

  fs.mkdirSync(outputDir, { recursive: true });
  const tempSubdir = path.join(outputDir, `.tmp_${baseName}`);
  fs.mkdirSync(tempSubdir, { recursive: true });

  const finalAudioPath = path.join(outputDir, `${baseName}.mp3`);
  const finalMetaPath = path.join(outputDir, `${baseName}.words.json`);

  try {
    const buffers: Buffer[] = [];
    const allWords: WordTiming[] = [];
    const lineTimings: Array<{ startSec: number; endSec: number }> = [];
    let cursorMs = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const clean = sanitizeForSpeech(line.text);
      if (!clean) {
        lineTimings.push({ startSec: cursorMs / 1000, endSec: cursorMs / 1000 + 1 });
        continue;
      }

      const targetVoice = line.speaker === "me" ? voiceMe : voiceOther;
      const chunk = await synthesizeSingleChunk({
        text: clean,
        tempDir: tempSubdir,
        voice: targetVoice,
        rate: line.speaker === "me" ? "+8%" : "+5%",
        pitch: line.speaker === "me" ? "+1Hz" : "+3Hz",
      });

      const lineStartSec = Number((cursorMs / 1000).toFixed(3));
      buffers.push(chunk.buffer);

      for (const w of chunk.words) {
        allWords.push({
          word: w.word,
          startMs: w.startMs + cursorMs,
          endMs: w.endMs + cursorMs,
          startSec: Number(((w.startMs + cursorMs) / 1000).toFixed(3)),
          endSec: Number(((w.endMs + cursorMs) / 1000).toFixed(3)),
        });
      }

      const chunkDurMs = Math.round(chunk.durationSec * 1000);
      const typingPauseMs = i < lines.length - 1 ? 580 : 280;
      const silentBuf = createSilentMp3Frames(typingPauseMs);
      const realPauseMs = Math.round(parseMp3DurationSec(silentBuf) * 1000) || typingPauseMs;
      buffers.push(silentBuf);

      cursorMs += chunkDurMs + realPauseMs;
      lineTimings.push({
        startSec: lineStartSec,
        endSec: Number((cursorMs / 1000).toFixed(3)),
      });
    }

    const combinedBuffer = Buffer.concat(buffers);
    fs.writeFileSync(finalAudioPath, combinedBuffer);

    const realMp3Sec = parseMp3DurationSec(combinedBuffer);
    const lastEndSec = allWords.length > 0 ? allWords[allWords.length - 1].endSec : 4;
    const durationSec = Number((Math.max(realMp3Sec, lastEndSec) + 0.4).toFixed(2));

    const payload: VoiceoverResult = {
      audioPath: finalAudioPath,
      metadataPath: finalMetaPath,
      voice: `${voiceMe} / ${voiceOther}`,
      durationSec,
      words: allWords,
      lineTimings,
    };

    fs.writeFileSync(finalMetaPath, JSON.stringify(payload, null, 2), "utf8");
    return payload;
  } finally {
    fs.rmSync(tempSubdir, { recursive: true, force: true });
  }
}

export type CartoonSpeakerRole =
  | "narrator"
  | "protagonist"
  | "mentor"
  | "girl"
  | "rival"
  | "grandma";

const CARTOON_VOICE_MAP: Record<
  CartoonSpeakerRole,
  { voice: string; rate: string; pitch: string }
> = {
  narrator: { voice: VOICE_PRESETS.esMale, rate: "+12%", pitch: "+0Hz" },
  protagonist: { voice: VOICE_PRESETS.esLatam, rate: "+13%", pitch: "+5Hz" },
  mentor: { voice: VOICE_PRESETS.esMale, rate: "+3%", pitch: "-8Hz" },
  girl: { voice: VOICE_PRESETS.esFemale, rate: "+11%", pitch: "+6Hz" },
  rival: { voice: VOICE_PRESETS.esLatam, rate: "+12%", pitch: "-3Hz" },
  grandma: { voice: VOICE_PRESETS.esFemaleAlt, rate: "-2%", pitch: "-4Hz" },
};

export async function generateCartoonMultiVoiceover(params: {
  lines: Array<{ speaker: CartoonSpeakerRole; text: string }>;
  outputDir: string;
  baseName?: string;
}): Promise<VoiceoverResult> {
  const { lines, outputDir, baseName = `cartoon_${Date.now()}` } = params;

  fs.mkdirSync(outputDir, { recursive: true });
  const tempSubdir = path.join(outputDir, `.tmp_${baseName}`);
  fs.mkdirSync(tempSubdir, { recursive: true });

  const finalAudioPath = path.join(outputDir, `${baseName}.mp3`);
  const finalMetaPath = path.join(outputDir, `${baseName}.words.json`);

  try {
    const buffers: Buffer[] = [];
    const allWords: WordTiming[] = [];
    const lineTimings: Array<{ startSec: number; endSec: number }> = [];
    let cursorMs = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const clean = sanitizeForSpeech(line.text);
      if (!clean) {
        lineTimings.push({ startSec: cursorMs / 1000, endSec: cursorMs / 1000 + 1.5 });
        continue;
      }

      const preset = CARTOON_VOICE_MAP[line.speaker] || CARTOON_VOICE_MAP.narrator;
      const chunk = await synthesizeSingleChunk({
        text: clean,
        tempDir: tempSubdir,
        voice: preset.voice,
        rate: preset.rate,
        pitch: preset.pitch,
      });

      const lineStartSec = Number((cursorMs / 1000).toFixed(3));
      buffers.push(chunk.buffer);

      for (const w of chunk.words) {
        allWords.push({
          word: w.word,
          startMs: w.startMs + cursorMs,
          endMs: w.endMs + cursorMs,
          startSec: Number(((w.startMs + cursorMs) / 1000).toFixed(3)),
          endSec: Number(((w.endMs + cursorMs) / 1000).toFixed(3)),
        });
      }

      const chunkDurMs = Math.round(chunk.durationSec * 1000);
      const pauseMs = i < lines.length - 1 ? 140 : 120;
      const silentBuf = createSilentMp3Frames(pauseMs);
      const realPauseMs = Math.round(parseMp3DurationSec(silentBuf) * 1000) || pauseMs;
      buffers.push(silentBuf);

      cursorMs += chunkDurMs + realPauseMs;
      lineTimings.push({
        startSec: lineStartSec,
        endSec: Number((cursorMs / 1000).toFixed(3)),
      });
    }

    const combinedBuffer = Buffer.concat(buffers);
    fs.writeFileSync(finalAudioPath, combinedBuffer);

    const realMp3Sec = parseMp3DurationSec(combinedBuffer);
    const lastEndSec = allWords.length > 0 ? allWords[allWords.length - 1].endSec : 4;
    const durationSec = Number((Math.max(realMp3Sec, lastEndSec) + 1.5).toFixed(2));

    const payload: VoiceoverResult = {
      audioPath: finalAudioPath,
      metadataPath: finalMetaPath,
      voice: "multi-voice-cartoon",
      durationSec,
      words: allWords,
      lineTimings,
    };

    fs.writeFileSync(finalMetaPath, JSON.stringify(payload, null, 2), "utf8");
    return payload;
  } finally {
    fs.rmSync(tempSubdir, { recursive: true, force: true });
  }
}

async function runCli() {
  const args = process.argv.slice(2);
  const getArg = (flag: string) => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };

  const text = getArg("--text") ?? args.find((a) => !a.startsWith("--"));
  if (!text) {
    console.error('Uso: npx tsx scripts/tts.ts --text "Tu guion" [--voice es-ES-AlvaroNeural] [--outDir public/audio] [--name voice]');
    process.exit(1);
  }

  const voice = getArg("--voice") ?? VOICE_PRESETS.esMale;
  const outputDir = path.resolve(getArg("--outDir") ?? "public/audio");
  const baseName = getArg("--name") ?? "voiceover";
  const rate = getArg("--rate") ?? "+7%";

  const result = await generateVoiceover({
    text,
    outputDir,
    baseName,
    voice,
    rate,
  });

  console.log(JSON.stringify(result, null, 2));
}

if (require.main === module) {
  runCli().catch((err) => {
    console.error("TTS Error:", err);
    process.exit(1);
  });
}
