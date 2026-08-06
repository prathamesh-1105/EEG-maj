import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import { analyzeEeg, type AnalyzeResponse } from "@/lib/eeg.functions";
import { FEATURE_META, FEATURE_ORDER } from "@/lib/eeg/pipeline";
import { Reveal, SectionShell } from "./Section";
import { SignalPlot } from "./Waveforms";

const STEPS = [
  "Loading Dataset Signal…",
  "Butterworth Bandpass Filtering (0.5–45 Hz)…",
  "Beta Wave Spectral Extraction (13–30 Hz)…",
  "Computing Mathematical Feature Vector (8 Metrics)…",
  "z-Score Feature Normalization (μ, σ)…",
  "Trained Multi-Class Classifier Inference…",
];

const ACTION_ICONS: Record<string, { icon: string; description: string; color: string }> = {
  HELLO: { icon: "👋", description: "Greeting / Wave Action", color: "from-cyan-500 to-blue-500" },
  "HELP ME": { icon: "🆘", description: "Distress / Emergency Action", color: "from-rose-500 to-red-600" },
  YES: { icon: "✅", description: "Affirmative / Agreement Action", color: "from-emerald-500 to-teal-500" },
  STOP: { icon: "🛑", description: "Halt / Termination Action", color: "from-amber-500 to-orange-600" },
  "THANK YOU": { icon: "🙏", description: "Gratitude / Appreciation Action", color: "from-violet-500 to-purple-600" },
};

function fmt(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a !== 0 && (a < 0.001 || a >= 100000)) return v.toExponential(2);
  return v.toFixed(a >= 100 ? 1 : 4);
}

function generateSyntheticCsv(word: "HELLO" | "HELP ME" | "YES" | "STOP" | "THANK YOU"): string {
  const fs = 256;
  const duration = 3.0;
  const N = Math.floor(fs * duration);
  const rows: string[] = ["time,voltage"];

  let betaFreq = 18;
  let betaAmp = 0.35;
  let noiseAmp = 0.04;
  let burstMultiplier = 1.0;

  if (word === "HELLO") {
    betaFreq = 18;
    betaAmp = 0.35;
    noiseAmp = 0.04;
  } else if (word === "HELP ME") {
    betaFreq = 23.5;
    betaAmp = 0.48;
    noiseAmp = 0.08;
    burstMultiplier = 1.7;
  } else if (word === "YES") {
    betaFreq = 15.2;
    betaAmp = 0.22;
    noiseAmp = 0.03;
    burstMultiplier = 0.9;
  } else if (word === "STOP") {
    betaFreq = 27.0;
    betaAmp = 0.55;
    noiseAmp = 0.07;
    burstMultiplier = 2.1;
  } else if (word === "THANK YOU") {
    betaFreq = 20.5;
    betaAmp = 0.38;
    noiseAmp = 0.05;
    burstMultiplier = 1.3;
  }

  for (let i = 0; i < N; i++) {
    const t = i / fs;
    const env = Math.exp(-Math.pow((t - 1.5) / 0.55, 2)) * burstMultiplier;
    const betaWave = Math.sin(2 * Math.PI * betaFreq * t);
    const alphaWave = 0.12 * Math.sin(2 * Math.PI * 10.0 * t);
    const noise = (Math.sin(2 * Math.PI * 45 * t * 1.1) + Math.cos(2 * Math.PI * 3.7 * t)) * noiseAmp;
    const voltage = alphaWave + betaAmp * env * betaWave + noise;
    rows.push(`${t.toFixed(4)},${voltage.toFixed(5)}`);
  }
  return rows.join("\n");
}

export function Demo() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [step, setStep] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [assumedFs, setAssumedFs] = useState(256);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  const runAnalysis = async (csv: string, name: string) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setError(null);
    setResult(null);
    setFileName(name);
    setBusy(true);
    setStep(0);
    STEPS.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setStep(i), i * 320));
    });

    try {
      const res = await analyzeEeg({ csv, assumedFs });
      timers.current.forEach((t) => window.clearTimeout(t));
      setStep(STEPS.length);
      setResult(res);
    } catch (e) {
      timers.current.forEach((t) => window.clearTimeout(t));
      setStep(-1);
      setError(e instanceof Error ? e.message : "Could not process that dataset file.");
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (file: File) => {
    const csv = await file.text();
    await runAnalysis(csv, file.name);
  };

  const handlePreset = (word: "HELLO" | "HELP ME" | "YES" | "STOP" | "THANK YOU") => {
    const csv = generateSyntheticCsv(word);
    void runAnalysis(csv, `eeg_dataset_${word.toLowerCase().replace(/\s+/g, "_")}.csv`);
  };

  const features = result?.pipeline.features;

  return (
    <SectionShell
      id="demo"
      eyebrow="Section 05"
      title="EEG Dataset Action Recognizer"
      lead="Upload an EEG recording dataset file (CSV). The pipeline extracts mathematical feature vectors, applies bandpass filtering, and feeds your signal into our dataset-trained model to detect the recognized word or action."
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
                className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-8 text-center transition-all hover:border-accent/70 hover:bg-primary/10"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 border border-accent/30 text-accent text-2xl mb-3">
                  📂
                </div>
                <p className="text-base font-semibold text-foreground">Upload EEG Dataset CSV</p>
                <p className="mt-2 text-xs text-muted-foreground max-w-sm mx-auto">
                  Drag and drop your EEG recording file here, or click to browse.
                  Supports <span className="font-mono text-accent">time,voltage</span> or single-channel voltage exports.
                </p>
                <button
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                  className="glow-ring mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03] disabled:opacity-60"
                >
                  {busy ? "Analyzing Dataset…" : "Select EEG CSV Dataset File"}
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
                {fileName ? (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 font-mono text-xs text-accent">
                    📄 {fileName}
                  </div>
                ) : null}

                <div className="mt-6 pt-5 border-t border-border/50">
                  <p className="text-xs font-semibold text-foreground/80 mb-3">Or test with a sample EEG action dataset:</p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {(["HELLO", "HELP ME", "YES", "STOP", "THANK YOU"] as const).map((word) => {
                      const meta = ACTION_ICONS[word];
                      return (
                        <button
                          key={word}
                          disabled={busy}
                          onClick={() => handlePreset(word)}
                          className="rounded-xl border border-accent/30 bg-card/60 px-3.5 py-2 text-xs font-mono font-medium text-foreground transition-all hover:border-accent hover:bg-accent/15 hover:scale-[1.04] disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <span>{meta.icon}</span>
                          <span>{word}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap justify-center gap-3 text-[11px] text-muted-foreground">
                    <span>Download raw sample CSVs:</span>
                    <a href="/sample_hello.csv" download className="text-accent underline-offset-4 hover:underline">
                      hello.csv
                    </a>
                    <span>•</span>
                    <a href="/sample_help_me.csv" download className="text-accent underline-offset-4 hover:underline">
                      help_me.csv
                    </a>
                    <span>•</span>
                    <a href="/sample_stop.csv" download className="text-accent underline-offset-4 hover:underline">
                      stop.csv
                    </a>
                  </div>
                </div>
              </div>

              <label className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border p-4">
                <span className="text-xs text-muted-foreground">
                  Fallback sampling rate (used when file lacks timestamp column)
                </span>
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    min={16}
                    max={10000}
                    value={assumedFs}
                    onChange={(e) => setAssumedFs(Number(e.target.value))}
                    className="w-20 rounded-md border border-input bg-background px-2 py-1 font-mono text-xs text-foreground"
                  />
                  <span className="text-xs text-muted-foreground">Hz</span>
                </span>
              </label>

              {error ? (
                <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  ⚠️ {error}
                </p>
              ) : null}
            </div>

            <div>
              <div className="rounded-2xl border border-border bg-card/40 p-5">
                <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Signal Processing Pipeline
                </h4>

                <div className="mt-4 space-y-2.5 font-mono text-xs">
                  {STEPS.map((name, i) => {
                    const done = step > i;
                    const active = step === i;
                    return (
                      <div
                        key={name}
                        className={`flex items-center justify-between rounded-lg p-2.5 transition-colors ${
                          active
                            ? "bg-primary/20 text-accent font-semibold"
                            : done
                              ? "text-foreground/80"
                              : "text-muted-foreground/40"
                        }`}
                      >
                        <span className="truncate pr-2">{name}</span>
                        <span>{done ? "✓" : active ? "…" : "—"}</span>
                      </div>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  {result?.recognition && result.recognition.status === "predicted" && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="mt-5 rounded-2xl border border-accent/40 bg-accent/10 p-5"
                    >
                      <div className="flex items-center justify-between border-b border-accent/20 pb-3">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-accent">
                          Recognized Action Result
                        </span>
                        <span className="font-mono text-xs font-semibold text-accent">
                          {(result.recognition.confidence * 100).toFixed(1)}% confidence
                        </span>
                      </div>

                      {(() => {
                        const word = result.recognition.prediction;
                        const actionMeta = ACTION_ICONS[word] ?? { icon: "🧠", description: "Recognized Action", color: "from-sky-500 to-indigo-500" };
                        return (
                          <div className="mt-3 flex items-center gap-4">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-3xl border border-accent/40 shadow-[0_0_20px_rgba(56,189,248,0.3)]">
                              {actionMeta.icon}
                            </div>
                            <div>
                              <h3 className="font-mono text-2xl font-bold tracking-tight text-white drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]">
                                "{word}"
                              </h3>
                              <p className="text-xs text-muted-foreground">{actionMeta.description}</p>
                            </div>
                          </div>
                        );
                      })()}

                      {result.recognition.probabilities && (
                        <div className="mt-4 pt-3 border-t border-accent/20 space-y-2">
                          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                            Class Probabilities Distribution
                          </p>
                          {result.recognition.probabilities.map(({ className, prob }) => {
                            const isTop = className === result.recognition.prediction;
                            return (
                              <div key={className} className="space-y-1">
                                <div className="flex justify-between text-[11px] font-mono">
                                  <span className={isTop ? "text-accent font-bold" : "text-muted-foreground"}>
                                    {className}
                                  </span>
                                  <span className={isTop ? "text-accent font-bold" : "text-muted-foreground"}>
                                    {(prob * 100).toFixed(1)}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/80">
                                  <div
                                    className={`h-full transition-all duration-500 ${
                                      isTop ? "bg-accent shadow-[0_0_8px_rgba(56,189,248,0.8)]" : "bg-muted/40"
                                    }`}
                                    style={{ width: `${Math.max(prob * 100, 2)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {result?.pipeline && features && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 space-y-6 pt-6 border-t border-border/50"
            >
              <div>
                <h4 className="text-sm font-semibold text-foreground">Dataset Feature Vector Breakdown</h4>
                <p className="text-xs text-muted-foreground">
                  Mathematical metrics extracted from your uploaded EEG dataset recording:
                </p>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {FEATURE_ORDER.map((key) => {
                    const meta = FEATURE_META[key];
                    const val = features[key];
                    return (
                      <div key={key} className="rounded-xl border border-border/60 bg-background/50 p-3">
                        <span className="block text-[10px] text-muted-foreground uppercase">{meta.label}</span>
                        <span className="mt-1 block font-mono text-sm font-semibold text-accent">
                          {fmt(val)} <span className="text-[10px] text-muted-foreground">{meta.unit}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-foreground">Waveform Signal Decomposition</h4>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <SignalPlot
                    data={result.pipeline.parsed?.voltage ?? []}
                    label="Raw EEG Dataset Input"
                    tone="cyan"
                  />
                  <SignalPlot
                    data={result.pipeline.filtered ?? []}
                    label="Bandpass Filtered (0.5–45Hz)"
                    tone="cyan"
                  />
                  <SignalPlot
                    data={result.pipeline.beta ?? []}
                    label="Extracted Beta Wave (13–30Hz)"
                    tone="violet"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </Reveal>
    </SectionShell>
  );
}
