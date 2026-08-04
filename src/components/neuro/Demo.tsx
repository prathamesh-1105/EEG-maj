import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { analyzeEeg, type AnalyzeResponse } from "@/lib/eeg.functions";
import { FEATURE_META, FEATURE_ORDER } from "@/lib/eeg/pipeline";
import { Reveal, SectionShell } from "./Section";
import { SignalPlot } from "./Waveforms";

const STEPS = [
  "Loading Dataset…",
  "Filtering EEG…",
  "Extracting Beta Waves…",
  "Converting Signal to Mathematical Representation…",
  "Generating Feature Vector…",
  "Matching with Learned Patterns…",
];

function fmt(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a !== 0 && (a < 0.001 || a >= 100000)) return v.toExponential(2);
  return v.toFixed(a >= 100 ? 1 : 4);
}

export function Demo() {
  const analyze = useServerFn(analyzeEeg);
  const [fileName, setFileName] = useState<string | null>(null);
  const [step, setStep] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [assumedFs, setAssumedFs] = useState(256);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  const handleFile = async (file: File) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setError(null);
    setResult(null);
    setFileName(file.name);
    setBusy(true);
    setStep(0);
    STEPS.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setStep(i), i * 480));
    });

    try {
      const csv = await file.text();
      const res = await analyze({ data: { csv, assumedFs } });
      timers.current.forEach((t) => window.clearTimeout(t));
      setStep(STEPS.length);
      setResult(res);
    } catch (e) {
      timers.current.forEach((t) => window.clearTimeout(t));
      setStep(-1);
      setError(e instanceof Error ? e.message : "Could not process that file.");
    } finally {
      setBusy(false);
    }
  };

  const features = result?.pipeline.features;

  return (
    <SectionShell
      id="demo"
      eyebrow="Section 05"
      title="Interactive Demo"
      lead="Upload an EEG recording as CSV. Your file is filtered and measured with the real pipeline on the server — Butterworth band-pass, beta extraction and mathematical feature extraction. Nothing is simulated and no result is hardcoded."
    >
      <Reveal>
        <div className="glass rounded-3xl p-6 sm:p-9">
          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files[0];
                  if (f) void handleFile(f);
                }}
                className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-8 text-center transition-colors hover:border-accent/70"
              >
                <p className="text-sm font-medium">Drop an EEG CSV here</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Accepted: a single voltage column, or <span className="font-mono">time,voltage</span>, or a
                  multi-channel export.
                </p>
                <button
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                  className="glow-ring mt-5 inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03] disabled:opacity-60"
                >
                  {busy ? "Processing…" : "Choose EEG file"}
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,.txt,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFile(f);
                  }}
                />
                {fileName ? <p className="mt-4 font-mono text-[11px] text-accent">{fileName}</p> : null}
                <p className="mt-4 text-[11px] text-muted-foreground">
                  No recording handy?{" "}
                  <a href="/sample-eeg.csv" download className="text-accent underline-offset-4 hover:underline">
                    Download a synthetic 4 s test signal
                  </a>
                </p>
              </div>

              <label className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border p-4">
                <span className="text-xs text-muted-foreground">
                  Fallback sampling rate (used only when the file has no time column)
                </span>
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    min={16}
                    max={20000}
                    value={assumedFs}
                    onChange={(e) => setAssumedFs(Number(e.target.value))}
                    className="w-24 rounded-md border border-input bg-background px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-primary"
                  />
                  <span className="font-mono text-xs text-muted-foreground">Hz</span>
                </span>
              </label>
            </div>

            <ol className="space-y-3">
              {STEPS.map((s, i) => {
                const done = step > i || (result != null && step >= STEPS.length);
                const current = step === i && busy;
                return (
                  <li key={s} className="flex items-center gap-3">
                    <span
                      className={
                        done
                          ? "grid h-6 w-6 place-items-center rounded-full border border-accent/60 bg-accent/15 font-mono text-[10px] text-accent"
                          : current
                            ? "grid h-6 w-6 animate-pulse place-items-center rounded-full border border-primary bg-primary/20 font-mono text-[10px] text-primary"
                            : "grid h-6 w-6 place-items-center rounded-full border border-border font-mono text-[10px] text-muted-foreground"
                      }
                    >
                      {done ? "✓" : i + 1}
                    </span>
                    <span className={done || current ? "text-sm" : "text-sm text-muted-foreground"}>{s}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <AnimatePresence>
            {error ? (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-6 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive-foreground"
              >
                {error}
              </motion.p>
            ) : null}
          </AnimatePresence>

          <AnimatePresence>
            {result && features ? (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="mt-9 space-y-6"
              >
                <div className="grid gap-4 sm:grid-cols-4">
                  {[
                    ["Channel", result.pipeline.channel],
                    ["Samples", String(result.pipeline.samples)],
                    ["Sampling rate", `${result.pipeline.fs.toFixed(1)} Hz`],
                    ["Duration", `${result.pipeline.durationSec.toFixed(2)} s`],
                  ].map(([k, v]) => (
                    <div key={k} className="glass rounded-xl p-4">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{k}</p>
                      <p className="mt-1 font-mono text-sm text-cyan">{v}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <SignalPlot data={result.pipeline.preview.raw} label="Pre-processed signal (baseline removed)" />
                  <SignalPlot data={result.pipeline.preview.beta} label="Beta band 13–30 Hz" tone="violet" />
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-accent">Feature vector</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {FEATURE_ORDER.map((f, i) => (
                      <motion.div
                        key={f}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.06 * i, duration: 0.5 }}
                        className="glass rounded-xl p-4"
                      >
                        <p className="text-xs text-muted-foreground">{FEATURE_META[f].label}</p>
                        <p className="mt-1 font-mono text-base text-cyan">{fmt(features[f])}</p>
                        <p className="font-mono text-[10px] text-muted-foreground">{FEATURE_META[f].unit}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {result.pipeline.warnings.length ? (
                  <ul className="space-y-2">
                    {result.pipeline.warnings.map((w) => (
                      <li key={w} className="rounded-xl border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
                        ⚠ {w}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {result.recognition.status === "predicted" ? (
                  <div className="glass-strong rounded-2xl p-8 text-center">
                    <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                      Recognized command
                    </p>
                    <p className="mt-3 text-4xl font-semibold text-aurora sm:text-6xl">
                      {result.recognition.prediction.toUpperCase()}
                    </p>
                    <p className="mt-3 font-mono text-sm text-accent">
                      confidence {(result.recognition.confidence * 100).toFixed(1)}%
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-accent/40 bg-accent/5 p-6">
                    <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">
                      No trained model loaded
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{result.recognition.message}</p>
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </Reveal>
    </SectionShell>
  );
}
