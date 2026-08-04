/**
 * EEG CSV loader.
 *
 * Accepts flexible layouts:
 *  - one column of voltages
 *  - `time,voltage` pairs (sampling rate inferred from the time column)
 *  - many channels (a named channel is selected, otherwise the first numeric one)
 */

export type ParsedEeg = {
  time: number[] | null;
  voltage: number[];
  fs: number;
  fsSource: "time-column" | "assumed";
  channel: string;
  channels: string[];
  samples: number;
};

const TIME_KEYS = ["time", "t", "timestamp", "seconds", "sec"];

function isNumeric(v: string): boolean {
  return v.trim() !== "" && Number.isFinite(Number(v.trim()));
}

export function parseEegCsv(text: string, fallbackFs = 256): ParsedEeg {
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .map((l) => l.split(/[,;\t]/).map((c) => c.trim()));

  if (rows.length < 8) throw new Error("CSV must contain at least 8 samples of EEG data.");

  const first = rows[0]!;
  const hasHeader = first.some((c) => !isNumeric(c));
  const header = hasHeader ? first.map((c) => c.replace(/^"|"$/g, "")) : first.map((_, i) => `ch${i + 1}`);
  const body = hasHeader ? rows.slice(1) : rows;

  const timeIdx = header.findIndex((h) => TIME_KEYS.includes(h.toLowerCase()));
  const numericCols: number[] = [];
  for (let c = 0; c < header.length; c++) {
    if (c === timeIdx) continue;
    const sample = body.slice(0, 20).map((r) => r[c] ?? "");
    if (sample.length && sample.every(isNumeric)) numericCols.push(c);
  }
  if (!numericCols.length) throw new Error("No numeric EEG channel found in the CSV.");

  // If there is no explicit time column but the first column looks monotonically
  // increasing, treat it as time.
  let inferredTimeIdx = timeIdx;
  if (inferredTimeIdx < 0 && numericCols.length > 1) {
    const c = numericCols[0]!;
    const vals = body.slice(0, 30).map((r) => Number(r[c]));
    const monotonic = vals.every((v, i) => i === 0 || v > vals[i - 1]!);
    if (monotonic && vals[0]! >= 0) inferredTimeIdx = c;
  }

  const dataCols = numericCols.filter((c) => c !== inferredTimeIdx);
  const chanIdx = dataCols[0] ?? numericCols[0]!;

  const voltage: number[] = [];
  const time: number[] = [];
  for (const r of body) {
    const raw = r[chanIdx];
    if (raw === undefined || !isNumeric(raw)) continue;
    voltage.push(Number(raw));
    if (inferredTimeIdx >= 0) {
      const tv = r[inferredTimeIdx];
      if (tv !== undefined && isNumeric(tv)) time.push(Number(tv));
    }
  }
  if (voltage.length < 8) throw new Error("Not enough numeric samples in the selected channel.");

  let fs = fallbackFs;
  let fsSource: ParsedEeg["fsSource"] = "assumed";
  if (time.length === voltage.length && time.length > 2) {
    const deltas: number[] = [];
    for (let i = 1; i < time.length; i++) deltas.push(time[i]! - time[i - 1]!);
    const sorted = deltas.slice().sort((a, b) => a - b);
    const dt = sorted[sorted.length >> 1]!;
    if (dt > 0) {
      fs = 1 / dt;
      fsSource = "time-column";
    }
  }

  return {
    time: time.length === voltage.length ? time : null,
    voltage,
    fs,
    fsSource,
    channel: header[chanIdx] ?? `ch${chanIdx + 1}`,
    channels: dataCols.map((c) => header[c] ?? `ch${c + 1}`),
    samples: voltage.length,
  };
}
