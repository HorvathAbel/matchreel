// Függőség nélküli ZIP-író a RouteReel projekt alapján. A már tömörített médiafájlokat tömörítés nélkül tárolja.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Stored ZIP entries: media files are already compressed, and every common unzip tool can read these.
export const MAX_ZIP_BYTES = 250 * 1024 * 1024;
export async function createZip(files, { date = new Date(), maxBytes = MAX_ZIP_BYTES, isCancelled = () => false } = {}) {
  if (files.length > 65535) throw new Error("Too many files for a ZIP archive.");
  const enc = new TextEncoder();
  const chunks = [], central = [], names = new Set();
  let offset = 0;
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  for (const f of files) {
    if (isCancelled()) throw new Error("cancelled");
    const name = String(f.name);
    if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\\") || [...name].some(c => c.charCodeAt(0) < 32) || /^[a-z]:/i.test(name)) throw new Error("Invalid file name in ZIP archive.");
    if (names.has(name.toLowerCase())) throw new Error("Duplicate file name in ZIP archive: " + name);
    names.add(name.toLowerCase());
    const fname = enc.encode(name);
    const bytes = typeof f.data === "string" ? enc.encode(f.data)
      : f.data instanceof Uint8Array ? f.data
      : f.data instanceof ArrayBuffer ? new Uint8Array(f.data)
      : new Uint8Array(await f.data.arrayBuffer());
    if (offset + 30 + fname.length + bytes.length > maxBytes) throw new Error("zip_too_large");
    const crc = crc32(bytes);
    const local = new Uint8Array(30 + fname.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(4, 20, true);
    l.setUint16(6, 0x0800, true);
    l.setUint16(8, 0, true);
    l.setUint16(10, dosTime, true);
    l.setUint16(12, dosDate, true);
    l.setUint32(14, crc, true);
    l.setUint32(18, bytes.length, true);
    l.setUint32(22, bytes.length, true);
    l.setUint16(26, fname.length, true);
    local.set(fname, 30);
    chunks.push(local, bytes);

    const dir = new Uint8Array(46 + fname.length);
    const d = new DataView(dir.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x0800, true);
    d.setUint16(10, 0, true);
    d.setUint16(12, dosTime, true);
    d.setUint16(14, dosDate, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, bytes.length, true);
    d.setUint32(24, bytes.length, true);
    d.setUint16(28, fname.length, true);
    d.setUint32(42, offset, true);
    dir.set(fname, 46);
    central.push(dir);
    offset += local.length + bytes.length;
  }
  if (isCancelled()) throw new Error("cancelled");
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end], { type: "application/zip" });
}