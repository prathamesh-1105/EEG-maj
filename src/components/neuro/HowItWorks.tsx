import { motion } from "framer-motion";
import { Reveal, SectionShell } from "./Section";
import { FEATURE_META, FEATURE_ORDER } from "@/lib/eeg/pipeline";

const PREPROCESS = [
  { k: "Remove baseline noise", v: "Subtract the DC offset / slow drift so the signal is zero-mean." },
  { k: "Band-pass filtering", v: "4th-order Butterworth IIR, zero-phase (forward–backward), 13–30 Hz." },
  { k: "Artifact reduction", v: "Robust MAD-based clipping suppresses blink and muscle spikes." },
];

const SAMPLE_ROWS = [
  ["0.00", "0.18"],
  ["0.01", "0.23"],
  ["0.02", "0.31"],
  ["0.03", "0.28"],
  ["0.04", "0.21"],
];

const STAGES = ["Wave", "Numbers", "Mathematical Features", "Pattern Recognition"];

export function HowItWorks() {
  return (
    <SectionShell
      id="how-it-works"
      eyebrow="Section 02"
      title="How Recognition Works"
      lead="An EEG recording is nothing more than a sequence of voltage measurements sampled at a fixed rate. Recognition is therefore a mathematics problem: turn that sequence into a small set of numbers that describe it, then compare those numbers against patterns learned from labelled data."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <div className="glass h-full rounded-2xl p-6">
            <h3 className="font-mono text-xs uppercase tracking-[0.28em] text-accent">Raw EEG dataset → Pre-processing</h3>
            <ul className="mt-5 space-y-4">
              {PREPROCESS.map((p) => (
                <li key={p.k} className="border-l border-primary/40 pl-4">
                  <p className="text-sm font-medium">{p.k}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.v}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-xl border border-accent/30 bg-accent/5 p-4">
              <p className="font-mono text-xs text-accent">Beta band extraction · 13–30 Hz</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Everything outside the beta band is attenuated before features are computed.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="glass h-full rounded-2xl p-6">
            <h3 className="font-mono text-xs uppercase tracking-[0.28em] text-accent">Mathematical representation</h3>
            <p className="mt-4 text-sm text-muted-foreground">
              The waveform <em>is</em> numerical data — each sample is a (time, voltage) pair.
            </p>
            <div className="mt-5 overflow-hidden rounded-xl border border-border">
              <table className="w-full font-mono text-sm">
                <thead className="bg-secondary/60 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 text-left font-normal">Time (s)</th>
                    <th className="px-4 py-2 text-left font-normal">Voltage (µV)</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE_ROWS.map((r, i) => (
                    <motion.tr
                      key={r[0]}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.07, duration: 0.5 }}
                      className="border-t border-border/60"
                    >
                      <td className="px-4 py-2 text-muted-foreground">{r[0]}</td>
                      <td className="px-4 py-2 text-cyan">{r[1]}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURE_ORDER.map((f, i) => (
          <Reveal key={f} delay={i * 0.05}>
            <motion.div
              whileHover={{ y: -6, scale: 1.01 }}
              transition={{ type: "spring", stiffness: 240, damping: 20 }}
              className="glass h-full rounded-2xl p-5"
            >
              <p className="text-sm font-semibold">{FEATURE_META[f].label}</p>
              <p className="mt-3 font-mono text-xs leading-relaxed text-accent">{FEATURE_META[f].formula}</p>
              <p className="mt-2 font-mono text-[11px] text-muted-foreground">unit · {FEATURE_META[f].unit}</p>
            </motion.div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1}>
        <div className="glass mt-10 grid gap-6 rounded-2xl p-6 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-accent">Feature vector</p>
            <p className="mt-3 text-sm text-muted-foreground">
              These scalar values are stacked into a single vector. That vector — not the raw waveform — is what the
              recognition model compares against learned patterns.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-xl border border-border bg-background/60 p-4 font-mono text-xs text-cyan">
{`x = [ 0.28,   // mean
      0.05,   // variance
      7.84,   // energy
     18.0,    // peak frequency (Hz)
      0.92,   // spectral entropy
      ... ]`}
            </pre>
          </div>
          <ol className="flex flex-row flex-wrap items-center gap-3 lg:flex-col lg:items-start">
            {STAGES.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full border border-primary/50 font-mono text-[11px] text-primary">
                  {i + 1}
                </span>
                <span className="text-sm">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
    </SectionShell>
  );
}
