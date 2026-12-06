import fs from "node:fs";
import path from "node:path";

const SFX_DIR = path.resolve(process.cwd(), "public", "sfx");
fs.mkdirSync(SFX_DIR, { recursive: true });

function writeMonoWav(filePath: string, sampleRate: number, samples: Float32Array) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

// 1. Crisp wooden/bubble "pop" SFX (~0.11s)
function generatePop() {
  const sr = 24000;
  const dur = 0.11;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const freq = 340 + 540 * Math.exp(-t * 45);
    const env = Math.sin(Math.min(1, t / 0.006) * (Math.PI / 2)) * Math.exp(-t * 36);
    out[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.55;
  }
  writeMonoWav(path.join(SFX_DIR, "pop.wav"), sr, out);
}

// 2. Soft airy "whoosh" transition SFX (~0.24s)
function generateWhoosh() {
  const sr = 24000;
  const dur = 0.24;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  let lp = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const progress = t / dur;
    const env = Math.sin(progress * Math.PI) ** 1.6;
    const alpha = 0.06 + 0.18 * Math.sin(progress * Math.PI);
    lp = lp + alpha * (rand() - lp);
    const tone = Math.sin(2 * Math.PI * (160 + 180 * progress) * t) * 0.12;
    out[i] = (lp * 0.65 + tone) * env * 0.45;
  }
  writeMonoWav(path.join(SFX_DIR, "whoosh.wav"), sr, out);
}

// 3. Gentle warm ambient background loop (~8.0s seamless loop)
function generateAmbientLoop() {
  const sr = 24000;
  const dur = 8.0;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);

  // Seamless integer-cycle harmonics over 8 seconds (base freqs multiples of 0.125 Hz)
  const chords: Array<[number, number, number[]]> = [
    [0.0, 4.0, [261.625, 329.625, 392.0, 493.875]], // Cmaj7
    [4.0, 8.0, [220.0, 261.625, 329.625, 392.0]], // Am7
  ];

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let sample = 0;
    for (const [start, end, freqs] of chords) {
      const mid = (start + end) / 2;
      const half = (end - start) / 2;
      const dist = Math.abs(t - mid);
      if (dist <= half) {
        const w = Math.cos((dist / half) * (Math.PI / 2)) ** 0.7;
        for (const f of freqs) {
          sample += Math.sin(2 * Math.PI * f * t) * 0.12 * w;
        }
      }
    }
    // Gentle rhythmic pulse every 0.5s
    const beat = 0.85 + 0.15 * Math.sin(2 * Math.PI * 1.0 * t);
    out[i] = sample * beat * 0.5;
  }
  writeMonoWav(path.join(SFX_DIR, "ambient_loop.wav"), sr, out);
}

// 4. Tactile UI "click" SFX (~0.045s)
function generateClick() {
  const sr = 24000;
  const dur = 0.045;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const freq = 1450 - 700 * (t / dur);
    const env = Math.exp(-t * 95);
    out[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.65;
  }
  writeMonoWav(path.join(SFX_DIR, "click.wav"), sr, out);
}

// 5. Cinematic bass drop / stamp impact (~0.38s)
function generateBassDrop() {
  const sr = 24000;
  const dur = 0.38;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const freq = 115 * Math.exp(-t * 4.5) + 38;
    const attack = Math.min(1, t / 0.012);
    const decay = Math.exp(-t * 7.2);
    const punch = Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 18);
    out[i] = punch * attack * decay * 0.65;
  }
  writeMonoWav(path.join(SFX_DIR, "bass_drop.wav"), sr, out);
}

// 6. Modern subtle tech/news pulse loop (~8.0s seamless loop)
function generateTechPulseLoop() {
  const sr = 24000;
  const dur = 8.0;
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  const rootNotes = [130.8125, 164.8125, 196.0, 246.9375]; // C3 Em7 pad
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let pad = 0;
    for (const f of rootNotes) {
      pad += Math.sin(2 * Math.PI * f * t) * 0.1;
    }
    const pulseEnv = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * 2.0 * t), 2);
    const subPulse = Math.sin(2 * Math.PI * 65.40625 * t) * 0.14 * pulseEnv;
    out[i] = (pad + subPulse) * 0.45;
  }
  writeMonoWav(path.join(SFX_DIR, "tech_pulse_loop.wav"), sr, out);
}

generatePop();
generateWhoosh();
generateAmbientLoop();
generateClick();
generateBassDrop();
generateTechPulseLoop();
console.log("Generated public/sfx/{pop,whoosh,ambient_loop,click,bass_drop,tech_pulse_loop}.wav");
