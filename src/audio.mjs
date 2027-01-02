// MatchReel: eredeti, helyben generált zene és a jelenetekhez illesztett hanghatások.
import { timeline, normalizeAudio } from "./engine.mjs";
export { AUDIO_MODES, normalizeAudio, hasAudio } from "./engine.mjs";

export const AUDIO_RATE = 48000;
export const AUDIO_BITRATE = 128000;
/** Sound cues aligned with the animation in renderer.mjs. */
export function soundCues(p) {
  const cues = [];
  const whistleSport = ["football", "futsal"].includes(p.sport);
  const add = (time, type, pan = 0) => { if (time < p.duration) cues.push({ time, type, pan }); };
  for (const s of timeline(p)) {
    if (s.id === "intro") add(s.start + .12, whistleSport ? "whistle" : "chime");
    else {
      add(Math.max(0, s.start - .25), "whoosh");
      if (s.id === "main") {
        if (p.mode === "result") add(s.start + .2, "reveal");
        else add(s.start + .35, "chime");
      } else if (s.id === "events") {
        p.events.slice(s.page * 4, s.page * 4 + 4).forEach((e, i) => {
          const pan = e.side === "home" ? -.5 : e.side === "away" ? .5 : 0;
          const t = s.start + .12 + i * .18;
          if (t < s.end) add(t, "tick", pan);
        });
      } else if (s.id === "lineup") {
        p.players.forEach((_, i) => {
          const t = s.start + .1 + i * .07;
          if (t < s.end) add(t, "tick", i % 2 ? .35 : -.35);
        });
      } else if (s.id === "outro") {
        const decisive = p.mode === "result" && p.homeScore !== null && p.homeScore !== undefined && p.awayScore !== null && p.awayScore !== undefined && p.homeScore !== p.awayScore;
        add(s.start + .12, decisive ? "celebrate" : "finish");
      }
    }
  }
  return cues.sort((a, b) => a.time - b.time);
}

const STYLES = {
  arena: { bpm: 124, chords: [[45, 57, 60, 64, 69], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], steps: 2, decay: 4.5, drums: 2 },
  anthem: { bpm: 96, chords: [[48, 60, 64, 67, 72], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [41, 53, 57, 60, 65]], steps: 1, decay: 1.8, drums: 1 },
  calm: { bpm: 80, chords: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 64, 65], [43, 55, 59, 62, 67]], steps: 1, decay: 1.8, drums: 0 }
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const TAU = 2 * Math.PI;

export async function generateSoundtrack(p, checkCancel = () => {}) {
  const a = normalizeAudio(p.audio);
  if (a.mode === "none") return null;
  const sr = AUDIO_RATE;
  const duration = p.duration;
  const n = Math.max(1, Math.round(duration * sr));
  const left = new Float32Array(n), right = new Float32Array(n);
  let seed = 24681;
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const yieldNow = async () => { checkCancel(); await new Promise(r => setTimeout(r, 0)); checkCancel(); };

  function add(start, len, fn, amp = 1, pan = 0) {
    const first = Math.round(start * sr);
    const end = Math.min(n, first + Math.round(len * sr));
    const gl = amp * (1 - .5 * pan), gr = amp * (1 + .5 * pan);
    for (let i = Math.max(0, first); i < end; i++) {
      const x = (i - first) / sr;
      const env = Math.min(1, x / .004) * Math.min(1, (first + Math.round(len * sr) - i) / sr / .025);
      const v = fn(x) * env;
      left[i] += v * gl;
      right[i] += v * gr;
    }
  }
  const tone = (start, len, midi, amp, pan = 0, decay = 4) => {
    const w = TAU * hz(midi);
    add(start, len, x => Math.sin(w * x) * Math.exp(-x * decay) + .25 * Math.sin(2 * w * x) * Math.exp(-x * decay * 1.5), amp, pan);
  };

  const st = STYLES[a.mode];
  if (st) {
    const beat = 60 / st.bpm;
    const pattern = a.mode === "anthem" ? [1, 3, 2, 4, 3, 2, 3, 1] : [1, 2, 3, 4, 3, 2, 4, 2];
    for (let bar = 0; bar * 4 * beat < duration; bar++) {
      await yieldNow();
      const start = bar * 4 * beat;
      const ch = st.chords[bar % st.chords.length];
      for (let k = 1; k < ch.length; k++) {
        const w = TAU * hz(ch[k]), len = beat * 4 + .1;
        add(start, len, x => Math.min(1, x / .25) * Math.min(1, (len - x) / .3) * (Math.sin(w * x) + .25 * Math.sin(2 * w * x)), a.mode === "anthem" ? .05 : .035, (k - 2.5) * .35);
      }
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0 || st.drums) tone(start + b * beat, beat * 1.4, ch[0], .17, 0, 2.2);
      }
      for (let s = 0; s < 4 * st.steps; s++) {
        tone(start + s * beat / st.steps, Math.min(1.6, beat * 2), ch[pattern[(s + bar) % pattern.length]] + (a.mode === "arena" && s % 2 ? 12 : 0), .09, s % 2 ? .6 : -.6, st.decay);
      }
      if (st.drums) {
        for (let b = 0; b < 4; b++) {
          if (st.drums === 2 || b % 2 === 0) {
            add(start + b * beat, .2, x => Math.sin(TAU * (48 * x + 70 * (1 - Math.exp(-x * 30)) / 30)) * Math.exp(-x * 20), .2);
          }
          if (b % 2 === 1) {
            add(start + b * beat, .12, x => (noise() * .65 + Math.sin(TAU * 190 * x) * .35) * Math.exp(-x * 32), st.drums === 2 ? .11 : .07);
          }
          let prev = 0;
          add(start + (b + .5) * beat, .05, x => { const q = noise(), v = q - prev; prev = q; return v * Math.exp(-x * 70); }, .035, .2);
        }
      }
    }
  }
  await yieldNow();

  if (a.effects || a.mode === "effects") {
    const cues = soundCues(p);
    // Lower the music slightly under the main transitions and results.
    if (st) {
      for (const c of cues) {
        if (!["whistle", "reveal", "celebrate", "chime", "finish"].includes(c.type)) continue;
        const first = Math.max(0, Math.round(c.time * sr));
        const end = Math.min(n, first + Math.round(.65 * sr));
        for (let i = first; i < end; i++) {
          const g = 1 - .3 * Math.sin(Math.PI * (i - first) / (.65 * sr));
          left[i] *= g; right[i] *= g;
        }
      }
    }
    let ticks = 0;
    for (const c of cues) {
      const t = c.time;
      if (c.type === "whoosh") {
        let low = 0;
        add(t, .4, x => { low += .18 * (noise() - low); return low * Math.pow(Math.sin(Math.PI * Math.min(1, x / .4)), 2); }, .32);
      } else if (c.type === "whistle") {
        // Phase-continuous frequency modulation for a referee's whistle.
        add(t, .55, x => {
          const pm = 85 / (TAU * 28) * (1 - Math.cos(TAU * 28 * x));
          return (Math.sin(TAU * 2800 * x + TAU * pm) * .8 + Math.sin(TAU * 3250 * x) * .2) * Math.min(1, (.55 - x) / .08);
        }, .075);
      } else if (c.type === "chime") {
        tone(t, .8, 76, .11, -.2, 4);
        tone(t + .1, .9, 83, .10, .2, 4);
      } else if (c.type === "reveal") {
        add(t, .5, x => Math.sin(TAU * (45 * x + 75 * (1 - Math.exp(-x * 18)) / 18)) * Math.exp(-x * 8), .32);
        [72, 76, 79].forEach((m, i) => tone(t + i * .06, .8, m, .09, (i - 1) * .4, 4));
      } else if (c.type === "tick") {
        const melody = [72, 74, 76, 79, 81, 79, 76, 74];
        tone(t, .18, melody[ticks++ % melody.length], .07, c.pan, 18);
      } else if (c.type === "celebrate") {
        [72, 76, 79, 84].forEach((m, i) => tone(t + i * .09, 1.3, m, .11, i % 2 ? .4 : -.4, 2.6));
        let low = 0;
        add(t, 1.5, x => { low += .35 * (noise() - low); return low * Math.min(1, x / .15) * Math.exp(-x * 1.7) * (1 - Math.min(1, Math.max(0, (x - 1.2) / .3))); }, .2);
      } else if (c.type === "finish") {
        [67, 72, 76].forEach((m, i) => tone(t + i * .08, 1.3, m, .1, (i - 1) * .3, 2.6));
      }
    }
    await yieldNow();
  }

  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const gain = (peak > 0 ? .88 / peak : 0) * a.volume / 100;
  for (let i = 0; i < n; i++) {
    const fade = Math.min(1, i / sr / .02, (n - 1 - i) / sr / .9);
    left[i] *= gain * fade;
    right[i] *= gain * fade;
  }
  for (const c of [left, right]) { c[0] = 0; c[n - 1] = 0; }
  return { channels: [left, right], sampleRate: sr };
}

/** Prefer AAC-LC (most compatible MP4 audio); fall back to Opus where AAC encoding is unavailable. */
export async function pickAudioConfig(AE = globalThis.AudioEncoder) {
  if (!AE || typeof AE.isConfigSupported !== "function") return null;
  for (const codec of ["mp4a.40.2", "opus"]) {
    const config = { codec, sampleRate: AUDIO_RATE, numberOfChannels: 2, bitrate: AUDIO_BITRATE };
    try {
      const r = await AE.isConfigSupported(config);
      if (r && r.supported) return config;
    } catch {}
  }
  return null;
}

const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
/** MPEG-4 AudioSpecificConfig for AAC-LC. */
export function aacConfig(sampleRate = AUDIO_RATE, channels = 2) {
  const idx = AAC_RATES.indexOf(sampleRate);
  if (idx < 0) throw new Error("Unsupported AAC sample rate");
  const bits = (2 << 11) | (idx << 7) | (channels << 3);
  return new Uint8Array([bits >> 8, bits & 255]);
}

/** Number of 48 kHz samples in a raw Opus packet (RFC 6716). */
export function opusPacketSamples(p) {
  if (!p || !p.length) throw new Error("Empty Opus packet");
  const toc = p[0], config = toc >> 3, code = toc & 3;
  let size;
  if (config < 12) size = [480, 960, 1920, 2880][config % 4];
  else if (config < 16) size = [480, 960][config % 2];
  else size = [120, 240, 480, 960][config % 4];
  let count = 1;
  if (code === 1 || code === 2) count = 2;
  else if (code === 3) {
    if (p.length < 2) throw new Error("Invalid Opus packet");
    count = p[1] & 63;
  }
  if (!count) throw new Error("Invalid Opus packet");
  return size * count;
}

export function copyBytes(d) {
  if (d instanceof ArrayBuffer) return new Uint8Array(d.slice(0));
  if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
  throw new TypeError("Expected binary data");
}

/** Encode PCM with WebCodecs. checkCancel() may throw to abort. */
export async function encodeAudio(pcm, config, checkCancel = () => {}) {
  let error = null;
  let description = null;
  const samples = [];
  const enc = new AudioEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      if (!description && meta?.decoderConfig?.description) description = copyBytes(meta.decoderConfig.description);
      samples.push({ data, timestamp: chunk.timestamp, duration: chunk.duration });
    },
    error: e => { error = e; },
  });
  try {
    enc.configure(config);
    const [L, R] = pcm.channels;
    const sr = pcm.sampleRate;
    const block = 4800;
    for (let i = 0; i < L.length; i += block) {
      checkCancel();
      if (error) throw error;
      const end = Math.min(L.length, i + block);
      const frames = end - i;
      const data = new Float32Array(frames * 2);
      data.set(L.subarray(i, end), 0);
      data.set(R.subarray(i, end), frames);
      const a = new AudioData({
        format: "f32-planar", sampleRate: sr, numberOfFrames: frames, numberOfChannels: 2,
        timestamp: Math.round(i * 1e6 / sr), data,
      });
      try { enc.encode(a); } finally { a.close(); }
      while (enc.encodeQueueSize > 8 && !error) {
        checkCancel();
        await new Promise(r => setTimeout(r, 5));
      }
      if ((i / block) % 4 === 0) await new Promise(r => setTimeout(r, 0));
    }
    checkCancel();
    await enc.flush();
    checkCancel();
    if (error) throw error;
    if (!samples.length) throw new Error("The audio encoder returned no data.");
    const codec = config.codec === "opus" ? "opus" : "aac";
    let delay = 0;
    if (codec === "aac") {
      if (!description) description = aacConfig(sr, 2);
      if (samples[0].timestamp < 0) delay = Math.round(-samples[0].timestamp * sr / 1e6);
    } else {
      if (!description) {
        // Minimal OpusHead for stereo, used only if the browser omits it.
        description = opusHead(sr, 2, 0);
      }
      if (description.length >= 19 && String.fromCharCode(...description.subarray(0, 8)) === "OpusHead") {
        delay = description[10] | (description[11] << 8);
      }
      if (samples[0].timestamp < 0) delay = Math.max(delay, Math.round(-samples[0].timestamp * sr / 1e6));
    }
    return {
      codec, sampleRate: sr, channels: 2, bitrate: config.bitrate, description, delay,
      samples: samples.map(s => ({
        data: s.data,
        duration: codec === "opus" ? opusPacketSamples(s.data) : 1024,
      })),
      length: L.length,
    };
  } finally {
    try { if (enc.state !== "closed") enc.close(); } catch {}
  }
}

function opusHead(sr, channels, preSkip) {
  const b = new Uint8Array(19);
  b.set(new TextEncoder().encode("OpusHead"), 0);
  const v = new DataView(b.buffer);
  b[8] = 1; b[9] = channels;
  v.setUint16(10, preSkip, true);
  v.setUint32(12, sr, true);
  return b;
}


export function toAudioBuffer(ctx, pcm) {
  const b = ctx.createBuffer(2, pcm.channels[0].length, pcm.sampleRate);
  b.copyToChannel(pcm.channels[0], 0);
  b.copyToChannel(pcm.channels[1], 1);
  return b;
}
