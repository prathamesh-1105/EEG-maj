import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Reveal, SectionShell } from "./Section";

const BLOCKS = [
  { id: "dataset", label: "Dataset", note: "Labelled EEG recordings, CSV / EDF" },
  { id: "dsp", label: "Signal Processing", note: "Baseline removal · Butterworth 13–30 Hz · artifact clipping" },
  { id: "features", label: "Feature Extraction", note: "Mean · variance · energy · RMS · band power · entropy" },
  { id: "engine", label: "Recognition Engine", note: "Scaled feature vector → trained classifier" },
  { id: "output", label: "Detected Command", note: "Label + confidence, only from a trained model" },
];

export function Engine() {
  const [active, setActive] = useState(-1);
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const run = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setRunning(true);
    setActive(-1);
    BLOCKS.forEach((_, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setActive(i);
          if (i === BLOCKS.length - 1) {
            timers.current.push(window.setTimeout(() => setRunning(false), 900));
          }
        }, 700 * (i + 1)),
      );
    });
  };

  return (
    <SectionShell
      id="engine"
      eyebrow="Section 03"
      title="Recognition Engine"
      lead="Each stage is an isolated module with a defined input and output, so the dataset loader, signal processing, feature extraction and classifier can each be swapped or retrained independently."
    >
      <Reveal>
        <div className="glass rounded-3xl p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
              Pipeline visualiser
            </p>
            <button
              onClick={run}
              className="glow-ring inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-transform duration-300 hover:scale-[1.03] disabled:opacity-60"
              disabled={running}
            >
              {running ? "Running…" : "Run Demo"}
            </button>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-5">
            {BLOCKS.map((b, i) => (
              <div key={b.id} className="relative">
                <motion.div
                  animate={
                    active === i
                      ? { borderColor: "var(--cyan)", boxShadow: "0 0 34px -8px var(--cyan)", y: -6 }
                      : active > i
                        ? { borderColor: "var(--primary)", boxShadow: "0 0 0 rgba(0,0,0,0)", y: 0 }
                        : { borderColor: "var(--border)", boxShadow: "0 0 0 rgba(0,0,0,0)", y: 0 }
                  }
                  transition={{ duration: 0.4 }}
                  className="h-full rounded-2xl border bg-card/40 p-5 backdrop-blur-md"
                >
                  <p className="font-mono text-[11px] text-accent">STAGE {i + 1}</p>
                  <h3 className="mt-2 text-sm font-semibold">{b.label}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{b.note}</p>
                  <AnimatePresence>
                    {active >= i ? (
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        exit={{ scaleX: 0 }}
                        transition={{ duration: 0.5 }}
                        className="mt-4 block h-px origin-left bg-gradient-to-r from-cyan to-violet"
                      />
                    ) : null}
                  </AnimatePresence>
                </motion.div>

                {i < BLOCKS.length - 1 ? (
                  <div className="relative mx-auto my-2 h-6 w-px bg-border lg:absolute lg:-right-3 lg:top-1/2 lg:my-0 lg:h-px lg:w-6">
                    <AnimatePresence>
                      {active === i ? (
                        <motion.span
                          initial={{ offsetDistance: "0%", opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal shadow-[0_0_10px_var(--signal)]"
                        />
                      ) : null}
                    </AnimatePresence>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <p className="mt-8 text-xs text-muted-foreground">
            The visualiser above animates the architecture. Real numbers are produced in the{" "}
            <a href="#demo" className="text-accent underline-offset-4 hover:underline">
              interactive demo
            </a>
            , where your uploaded recording is actually filtered and measured on the server.
          </p>
        </div>
      </Reveal>
    </SectionShell>
  );
}
