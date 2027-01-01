import { applyParsed, validateProject, caption, timeline, ASPECTS } from "./engine.mjs";
import { matchClubs, clubKey } from "./clubs.mjs";
import { createZip, MAX_ZIP_BYTES } from "./zip.mjs";

export const BATCH_FORMATS = ["mp4", "webm", "png", "svg"];
const slug = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30).replace(/-$/g, "");

export function batchError(code, index = -1, cause = null) {
  const e = new Error(code);
  e.index = index;
  if (cause) e.cause = cause;
  return e;
}

export function prepareBatch(rows, selected, current, clubs, { format = "mp4", mode = "auto", consistent = true } = {}) {
  if (!BATCH_FORMATS.includes(format)) throw new Error("batch_format");
  if (!Array.isArray(rows) || !rows.length) throw new Error("batch_empty");
  const indices = [...new Set(selected)].sort((a, b) => a - b);
  if (!indices.length) throw new Error("batch_empty");
  if (indices.length > 50) throw new Error("csv_limit");
  return indices.map(i => {
    if (!Number.isInteger(i) || !rows[i]) throw new Error("batch_empty");
    const row = rows[i];
    try {
      let next = applyParsed(structuredClone(current), row);
      const matched = matchClubs(next, clubs, row);
      next = matched.project;
      if (mode === "fixture") next.mode = "fixture";
      else if (mode === "lineup") {
        next.mode = "lineup";
        if (!next.players?.length && clubKey(current.home) === clubKey(row.home)) next.players = (current.players || []).slice();
      } else if (mode === "auto") next.mode = row.mode;
      else throw new Error("invalid_project");
      if (consistent) {
        next.aspect = ASPECTS.includes(current.aspect) ? current.aspect : "1:1";
        next.duration = current.duration;
      }
      const project = validateProject(next);
      const stem = [String(i + 1).padStart(2, "0"), "matchreel", slug(project.home), "vs", slug(project.away), project.mode].filter(Boolean).join("-");
      return { index: i, project, name: stem + "." + format, stem };
    } catch (e) {
      throw batchError("batch_item", i, e);
    }
  });
}

export function mainFrameTime(p) {
  const s = timeline(p).find(x => x.id === (p.mode === "lineup" ? "lineup" : "main"));
  return s.start + Math.min(s.duration - .3, 1.5);
}

export async function buildBatch(items, { render, captions = true, lang = "en", signal = {}, onProgress = () => {}, maxBytes = MAX_ZIP_BYTES } = {}) {
  if (!items.length) throw new Error("batch_empty");
  const cancelled = () => Object.assign(new Error("cancelled"), { cancelled: true });
  const check = () => { if (signal.cancelled) throw cancelled(); };
  const files = [];
  let bytes = 0;
  const texts = [];
  for (let i = 0; i < items.length; i++) {
    check();
    const item = items[i];
    onProgress(i / items.length, i, items.length);
    let data;
    try {
      data = await render(item, v => onProgress((i + Math.max(0, Math.min(1, v))) / items.length, i, items.length));
    } catch (e) {
      check();
      if (e?.name === "Cancelled" || e?.message === "cancelled") throw e;
      throw batchError("batch_item", item.index, e);
    }
    check();
    if (!data) throw batchError("batch_item", item.index, new Error("incomplete"));
    bytes += typeof data === "string" ? new TextEncoder().encode(data).length : data instanceof Blob ? data.size : data.byteLength;
    if (bytes > maxBytes) throw new Error("zip_too_large");
    files.push({ name: item.name, data });
    if (captions) texts.push(item.name + "\n" + caption(item.project));
  }
  if (captions) files.push({ name: lang === "hu" ? "posztszovegek.txt" : "post-captions.txt", data: "\uFEFF" + texts.join("\n\n--------------------\n\n") + "\n" });
  check();
  let zip;
  try {
    zip = await createZip(files, { maxBytes, isCancelled: () => !!signal.cancelled });
  } catch (e) {
    check();
    throw e;
  }
  onProgress(1, items.length, items.length);
  return zip;
}
