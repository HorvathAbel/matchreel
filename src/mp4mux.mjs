// Minimal, dependency-free MP4 (ISO BMFF) muxer for H.264 (AVC) video in "avc" sample format
// (length-prefixed NAL units, as produced by WebCodecs VideoEncoder with avc: { format: "avc" }).
// Layout: ftyp + moov (faststart, before mdat) + mdat. One video track plus optional AAC/Opus audio, no B-frames assumed
// (decode order == presentation order, which is what WebCodecs canvas encoding produces).

const te = new TextEncoder();

function fourcc(s) { return te.encode(s); }

function concat(parts) {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function u16(v) { return new Uint8Array([(v >>> 8) & 255, v & 255]); }
function u32(v) { v = Number(v); return new Uint8Array([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]); }
function u64(v) { v = BigInt(v); const out = new Uint8Array(8); for (let i = 7; i >= 0; i--) { out[i] = Number(v & 255n); v >>= 8n; } return out; }
function zeros(n) { return new Uint8Array(n); }

// Plain box: 32-bit size + type (+ 64-bit largesize when > 4 GiB).
export function box(type, ...parts) {
  const payload = concat(parts);
  const size = 8 + payload.length;
  if (size > 0xffffffff) return concat([u32(1), fourcc(type), u64(BigInt(size) + 8n), payload]);
  return concat([u32(size), fourcc(type), payload]);
}

// Full box: version (1 byte) + flags (3 bytes).
export function fullBox(type, version, flags, ...parts) {
  return box(type, new Uint8Array([version & 255, (flags >>> 16) & 255, (flags >>> 8) & 255, flags & 255]), ...parts);
}

function ftyp() {
  return box("ftyp", fourcc("isom"), u32(0x200), fourcc("isom"), fourcc("iso2"), fourcc("avc1"), fourcc("mp41"));
}

const UNITY_MATRIX = concat([u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000)]);

function mvhd(timescale, duration) {
  return fullBox("mvhd", 0, 0, u32(0), u32(0), u32(timescale), u32(duration), u32(0x00010000), u16(0x0100), u16(0), zeros(8), UNITY_MATRIX, zeros(24), u32(2));
}

function tkhd(duration, width, height) {
  return fullBox("tkhd", 0, 7, u32(0), u32(0), u32(1), u32(0), u32(duration), zeros(8), u16(0), u16(0), u16(0), u16(0), UNITY_MATRIX, u32(width * 65536), u32(height * 65536));
}

function mdhd(timescale, duration) {
  return fullBox("mdhd", 0, 0, u32(0), u32(0), u32(timescale), u32(duration), u16(0x55c4), u16(0));
}

function hdlr() {
  return fullBox("hdlr", 0, 0, u32(0), fourcc("vide"), zeros(12), te.encode("VideoHandler\0"));
}

function dinf() {
  return box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1)));
}

function avc1(width, height, avcC) {
  const name = new Uint8Array(32);
  const label = te.encode("RouteReel");
  name[0] = label.length; name.set(label, 1);
  return box("avc1", zeros(6), u16(1), u16(0), u16(0), zeros(12), u16(width), u16(height), u32(0x00480000), u32(0x00480000), u32(0), u16(1), name, u16(0x0018), u16(0xffff), box("avcC", avcC));
}

function stbl(width, height, avcC, sizes, deltas, sync, chunkOffset, useCo64) {
  const sttsEntries = [];
  for (const d of deltas) {
    const last = sttsEntries[sttsEntries.length - 1];
    if (last && last.delta === d) last.count++; else sttsEntries.push({ count: 1, delta: d });
  }
  const stts = fullBox("stts", 0, 0, u32(sttsEntries.length), ...sttsEntries.flatMap(e => [u32(e.count), u32(e.delta)]));
  const stss = fullBox("stss", 0, 0, u32(sync.length), ...sync.map(u32));
  const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(sizes.length), u32(1));
  const stsz = fullBox("stsz", 0, 0, u32(0), u32(sizes.length), ...sizes.map(u32));
  const offsets = useCo64 ? fullBox("co64", 0, 0, u32(1), u64(chunkOffset)) : fullBox("stco", 0, 0, u32(1), u32(chunkOffset));
  return box("stbl", fullBox("stsd", 0, 0, u32(1), avc1(width, height, avcC)), stts, stss, stsc, stsz, offsets);
}

function toBytes(x) {
  if (x instanceof Uint8Array) return x;
  if (x instanceof ArrayBuffer) return new Uint8Array(x);
  if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
  throw new TypeError("Expected binary data");
}

/**
 * Mux H.264 samples into an MP4 file.
 * @param {object} o
 * @param {number} o.width   coded width in pixels
 * @param {number} o.height  coded height in pixels
 * @param {number} o.fps     frames per second (media timescale = fps * 1000)
 * @param {Uint8Array|ArrayBuffer} o.description  avcC record (VideoDecoderConfig.description)
 * @param {{data: Uint8Array|ArrayBuffer, key?: boolean, duration?: number}[]} o.samples
 *        samples in decode order; duration in media timescale units (default 1000 = one frame)
 * @param {boolean} [o.faststart=true] put moov before mdat
 * @param {boolean} [o.forceCo64=false] always write 64-bit chunk offsets (testing)
 * @returns {Uint8Array}
 */
function descriptor(tag, ...parts) {
  const body = concat(parts);
  let n = body.length;
  const len = [n & 127];
  while ((n = n >>> 7)) len.unshift((n & 127) | 128);
  return concat([new Uint8Array([tag]), new Uint8Array(len), body]);
}

function prepareAudioTrack(audio) {
  const { codec } = audio;
  if (codec !== "aac" && codec !== "opus") throw new Error("Unsupported audio codec");
  if (!audio.samples || !audio.samples.length) throw new Error("No audio samples to mux");
  const sampleRate = Number(audio.sampleRate), channels = Number(audio.channels);
  if (!(sampleRate > 0 && sampleRate <= 65535)) throw new Error("Invalid audio sample rate");
  if (channels !== 1 && channels !== 2) throw new Error("Only mono or stereo audio is supported");
  if (!audio.description) throw new Error("Missing audio decoder configuration");
  const desc = toBytes(audio.description);
  const data = audio.samples.map(s => toBytes(s.data));
  const deltas = audio.samples.map(s => Math.max(1, Math.round(s.duration ?? (codec === "aac" ? 1024 : 960))));
  const bitrate = Math.round(audio.bitrate || 128000);
  const header = concat([zeros(6), u16(1), zeros(8), u16(channels), u16(16), zeros(4), u32(sampleRate * 65536)]);
  let entry;
  if (codec === "aac") {
    const dec = descriptor(4, new Uint8Array([0x40, 0x15, 0, 0, 0]), u32(bitrate), u32(bitrate), descriptor(5, desc));
    const es = descriptor(3, u16(2), new Uint8Array([0]), dec, descriptor(6, new Uint8Array([2])));
    entry = box("mp4a", header, fullBox("esds", 0, 0, es));
  } else {
    if (desc.length < 19 || String.fromCharCode(...desc.subarray(0, 8)) !== "OpusHead") throw new Error("Invalid Opus decoder configuration");
    const v = new DataView(desc.buffer, desc.byteOffset, desc.byteLength);
    entry = box("Opus", header, box("dOps", new Uint8Array([0, v.getUint8(9)]), u16(v.getUint16(10, true)), u32(v.getUint32(12, true)), u16(v.getUint16(16, true)), new Uint8Array([0])));
  }
  return { data, deltas, entry, timescale: codec === "opus" ? 48000 : sampleRate, delay: Math.max(0, Math.round(audio.delay || 0)) };
}

function timedChunkStbl(entry, t, base, use64, sync = null) {
  const run = [];
  for (const d of t.deltas) {
    const last = run[run.length - 1];
    if (last && last.delta === d) last.count++; else run.push({ count: 1, delta: d });
  }
  const mapping = [];
  t.counts.forEach((n, i) => { if (!mapping.length || mapping[mapping.length - 1][1] !== n) mapping.push([i + 1, n]); });
  const offsets = t.offsets.map(p => p + base);
  return box("stbl",
    fullBox("stsd", 0, 0, u32(1), entry),
    fullBox("stts", 0, 0, u32(run.length), ...run.flatMap(e => [u32(e.count), u32(e.delta)])),
    ...(sync ? [fullBox("stss", 0, 0, u32(sync.length), ...sync.map(u32))] : []),
    fullBox("stsc", 0, 0, u32(mapping.length), ...mapping.flatMap(([first, n]) => [u32(first), u32(n), u32(1)])),
    use64 ? fullBox("co64", 0, 0, u32(offsets.length), ...offsets.map(u64)) : fullBox("stco", 0, 0, u32(offsets.length), ...offsets.map(u32)),
    fullBox("stsz", 0, 0, u32(0), u32(t.data.length), ...t.data.map(d => u32(d.length))));
}
function muxWithAudio(o) {
  const { width, height, avcC, data, deltas, sync, mediaTimescale, mediaDuration, movieTimescale, movieDuration, faststart, forceCo64 } = o;
  const a = prepareAudioTrack(o.audio);
  const vt = { data, deltas, timescale: mediaTimescale, index: 0, time: 0, counts: [], offsets: [] };
  const at = { data: a.data, deltas: a.deltas, timescale: a.timescale, index: 0, time: 0, counts: [], offsets: [] };
  const pieces = [];


  let payload = 0;
  // Interleave approximately one second of video and audio.
  while (vt.index < vt.data.length || at.index < at.data.length) {
    const t = vt.index >= vt.data.length ? at : at.index >= at.data.length ? vt :
      (vt.time / vt.timescale <= at.time / at.timescale ? vt : at);
    const start = t.time;
    let count = 0;
    t.offsets.push(payload);
    while (t.index < t.data.length && (count === 0 || t.time - start < t.timescale)) {
      const d = t.data[t.index];
      pieces.push(d); payload += d.length;
      t.time += t.deltas[t.index++]; count++;
    }
    t.counts.push(count);
  }
  const total = a.deltas.reduce((x, y) => x + y, 0);
  // Skip encoder priming and trim padding so audio matches the video.
  const delay = Math.min(a.delay, Math.max(0, total - 1));
  const audioDuration = Math.min(movieDuration, Math.round((total - delay) * movieTimescale / a.timescale));
  const make = (base, use64) => {
    const movie = mvhd(movieTimescale, movieDuration);
    new DataView(movie.buffer, movie.byteOffset, movie.byteLength).setUint32(movie.length - 4, 3);
    return box("moov", movie,
      box("trak", tkhd(movieDuration, width, height),
        box("mdia", mdhd(mediaTimescale, mediaDuration), hdlr(),
          box("minf", fullBox("vmhd", 0, 1, u16(0), zeros(6)), dinf(),
            timedChunkStbl(avc1(width, height, avcC), vt, base, use64, sync)))),
      box("trak",
        fullBox("tkhd", 0, 7, u32(0), u32(0), u32(2), u32(0), u32(audioDuration), zeros(8), u16(0), u16(0), u16(0x0100), u16(0), UNITY_MATRIX, u32(0), u32(0)),
        box("edts", fullBox("elst", 0, 0, u32(1), u32(audioDuration), u32(delay), u16(1), u16(0))),
        box("mdia", mdhd(a.timescale, total),
          fullBox("hdlr", 0, 0, u32(0), fourcc("soun"), zeros(12), te.encode("SoundHandler"), zeros(1)),
          box("minf", fullBox("smhd", 0, 0, zeros(4)), dinf(), timedChunkStbl(a.entry, at, base, use64)))));
  };
  const f = ftyp();
  const header = payload + 8 > 0xffffffff ? 16 : 8;
  let use64 = !!forceCo64;
  let moov = make(0, use64);
  if (!use64 && f.length + moov.length + header + payload > 0xffffffff) { use64 = true; moov = make(0, true); }
  moov = make(faststart ? f.length + moov.length + header : f.length + header, use64);
  const mh = header === 16 ? concat([u32(1), fourcc("mdat"), u64(payload + 16)]) : concat([u32(payload + 8), fourcc("mdat")]);
  const mdat = concat([mh, ...pieces]);
  return faststart ? concat([f, moov, mdat]) : concat([f, mdat, moov]);
}

export function muxMp4({ width, height, fps, description, samples, audio = null, faststart = true, forceCo64 = false }) {
  width = Math.round(width); height = Math.round(height); fps = Number(fps);
  if (!(width > 0 && height > 0)) throw new Error("Invalid video dimensions");
  if (!(fps > 0)) throw new Error("Invalid frame rate");
  if (!description) throw new Error("Missing AVC decoder configuration (avcC)");
  const avcC = toBytes(description);
  if (avcC.length < 7 || avcC[0] !== 1) throw new Error("Invalid avcC record");
  if (!samples || !samples.length) throw new Error("No video samples to mux");
  const data = samples.map(s => toBytes(s.data));
  const sizes = data.map(d => d.length);
  const deltas = samples.map(s => Math.max(1, Math.round(s.duration ?? 1000)));
  const sync = [];
  samples.forEach((s, i) => { if (s.key || i === 0) sync.push(i + 1); });
  const mediaTimescale = Math.round(fps * 1000);
  const mediaDuration = deltas.reduce((a, b) => a + b, 0);
  const movieTimescale = 1000;
  const movieDuration = Math.round(mediaDuration * movieTimescale / mediaTimescale);
  if (audio) return muxWithAudio({ audio, width, height, avcC, data, sizes, deltas, sync, mediaTimescale, mediaDuration, movieTimescale, movieDuration, faststart, forceCo64 });
  let payload = 0;
  for (const n of sizes) payload += n;

  const buildMoov = (chunkOffset, useCo64) => box("moov",
    mvhd(movieTimescale, movieDuration),
    box("trak",
      tkhd(movieDuration, width, height),
      box("mdia",
        mdhd(mediaTimescale, mediaDuration),
        hdlr(),
        box("minf", fullBox("vmhd", 0, 1, u16(0), zeros(6)), dinf(), stbl(width, height, avcC, sizes, deltas, sync, chunkOffset, useCo64)))));

  const f = ftyp();
  const mdatHeader = payload + 8 > 0xffffffff ? 16 : 8;
  let moov, chunkOffset;
  if (faststart) {
    let useCo64 = forceCo64;
    moov = buildMoov(0, useCo64);
    chunkOffset = f.length + moov.length + mdatHeader;
    if (!useCo64 && chunkOffset > 0xffffffff) { useCo64 = true; moov = buildMoov(0, true); chunkOffset = f.length + moov.length + mdatHeader; }
    moov = buildMoov(chunkOffset, useCo64);
  } else {
    moov = buildMoov(0, forceCo64);
    chunkOffset = f.length + mdatHeader;
    moov = buildMoov(chunkOffset, forceCo64 || chunkOffset > 0xffffffff);
  }
  const mdat = box("mdat", ...data);
  return faststart ? concat([f, moov, mdat]) : concat([f, mdat, moov]);
}

// ---------------------------------------------------------------- H.264 configuration helpers

// H.264 level limits: [level_idc, MaxFS (macroblocks), MaxMBPS (macroblocks per second)].
const LEVELS = [
  [0x1e, 1620, 40500], [0x1f, 3600, 108000], [0x20, 5120, 216000],
  [0x28, 8192, 245760], [0x2a, 8704, 522240],
  [0x32, 22080, 589824], [0x33, 36864, 983040], [0x34, 36864, 2073600],
  [0x3c, 139264, 4177920],
];

/** Lowest H.264 level_idc that fits the frame size and macroblock rate. */
export function h264LevelFor(width, height, fps = 30) {
  const mbs = Math.ceil(width / 16) * Math.ceil(height / 16);
  const rate = mbs * fps;
  for (const [idc, fs, mbps] of LEVELS) if (mbs <= fs && rate <= mbps) return idc;
  return 0x3c;
}

/**
 * Ordered list of H.264 codec strings to try: High, Main, then Baseline profile at the
 * minimum fitting level, followed by the same profiles at higher levels.
 */
export function h264CodecCandidates(width, height, fps = 30) {
  const min = h264LevelFor(width, height, fps);
  const levels = [min, ...LEVELS.map(l => l[0]).filter(l => l > min)];
  const out = [];
  for (const lvl of levels) {
    const hex = lvl.toString(16).padStart(2, "0");
    for (const p of ["6400", "4d00", "4200"]) out.push("avc1." + p + hex);
  }
  return out;
}

/** MP4 quality presets: multipliers on the standard target bitrate. */
export const MP4_QUALITIES = Object.freeze({
  draft: Object.freeze({ label: "Draft · smaller file", factor: 0.45 }),
  standard: Object.freeze({ label: "Standard", factor: 1 }),
  high: Object.freeze({ label: "High", factor: 1.8 }),
  max: Object.freeze({ label: "Maximum · largest file", factor: 3 }),
});
export const DEFAULT_MP4_QUALITY = "standard";

/** Returns a known quality key, falling back to "standard". */
export function normalizeMp4Quality(q) {
  return typeof q === "string" && Object.prototype.hasOwnProperty.call(MP4_QUALITIES, q) ? q : DEFAULT_MP4_QUALITY;
}

/** Target bitrate in bits per second for chart videos (flat colours compress well, text needs detail). */
export function mp4Bitrate(width, height, fps = 30, quality = DEFAULT_MP4_QUALITY) {
  const base = Math.min(40e6, Math.max(1.5e6, width * height * fps * 0.1));
  const factor = MP4_QUALITIES[normalizeMp4Quality(quality)].factor;
  return Math.round(Math.min(80e6, Math.max(0.6e6, base * factor)));
}

/** Rough MP4 file size in bytes for a clip (video bitrate x duration, plus ~1% container overhead). */
export function estimateMp4Size(width, height, fps, durationSec, quality = DEFAULT_MP4_QUALITY) {
  return Math.round(mp4Bitrate(width, height, fps, quality) * Math.max(0, Number(durationSec) || 0) / 8 * 1.01);
}

/** Human readable bitrate, e.g. "2.8 Mbps". */
export function formatBitrate(bps) {
  return bps >= 1e6 ? (bps / 1e6).toFixed(1).replace(/\.0$/, "") + " Mbps" : Math.round(bps / 1e3) + " kbps";
}

/**
 * Find the first supported H.264 encoder configuration.
 * @returns {Promise<object|null>} a VideoEncoder config, or null when unsupported.
 */
export async function pickH264Config(width, height, fps = 30, VE = globalThis.VideoEncoder, quality = DEFAULT_MP4_QUALITY) {
  if (!VE || typeof VE.isConfigSupported !== "function") return null;
  for (const codec of h264CodecCandidates(width, height, fps)) {
    for (const hw of ["no-preference", "prefer-software"]) {
      const config = { codec, width, height, bitrate: mp4Bitrate(width, height, fps, quality), framerate: fps, avc: { format: "avc" }, hardwareAcceleration: hw, latencyMode: "quality" };
      try {
        const r = await VE.isConfigSupported(config);
        if (r && r.supported) return r.config ? { ...config, ...r.config, avc: { format: "avc" } } : config;
      } catch {}
    }
  }
  return null;
}

/** Number of frames and per-frame progress for a deterministic render of a clip. */
export function framePlan(durationSec, fps) {
  const count = Math.max(1, Math.round(durationSec * fps));
  return { count, progress: i => (count === 1 ? 1 : Math.min(1, i / (count - 1))), timestamp: i => Math.round(i * 1e6 / fps), duration: i => Math.round((i + 1) * 1e6 / fps) - Math.round(i * 1e6 / fps) };
}

/** Walk top-level and nested boxes (used by tests and diagnostics). */
export function listBoxes(bytes, start = 0, end = bytes.length, depth = 0) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = [];
  let o = start;
  while (o + 8 <= end) {
    let size = dv.getUint32(o);
    const type = String.fromCharCode(bytes[o + 4], bytes[o + 5], bytes[o + 6], bytes[o + 7]);
    let header = 8;
    if (size === 1) { size = Number(dv.getBigUint64(o + 8)); header = 16; }
    else if (size === 0) size = end - o;
    if (size < header || o + size > end) { out.push({ type, start: o, size, header, bad: true, depth }); break; }
    const node = { type, start: o, size, header, depth };
    out.push(node);
    o += size;
  }
  return out;
}
