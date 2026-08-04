import { motion } from "framer-motion";
import { Reveal, SectionShell } from "./Section";

const COMMANDS = ["Hello", "Help Me", "Yes", "Thank You", "Stop"];

const DATASETS = [
  {
    name: "Imagined-speech EEG corpora",
    detail:
      "Publicly available recordings in which participants silently imagine speaking a fixed vocabulary while EEG is recorded.",
  },
  {
    name: "Fixed vocabulary",
    detail: "Recognition is closed-set: only words present in the labelled training data can ever be recognised.",
  },
  {
    name: "Per-subject calibration",
    detail: "EEG patterns vary strongly between people, so models are typically trained or calibrated per subject.",
  },
];

export function Dataset() {
  return (
    <SectionShell
      id="dataset"
      eyebrow="Section 04"
      title="Dataset"
      lead="NeuroSpeak is designed around publicly available EEG datasets for imagined speech recognition. The vocabulary is intentionally small and predefined — a closed set of assistive commands."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {COMMANDS.map((c, i) => (
          <Reveal key={c} delay={i * 0.07}>
            <motion.div
              whileHover={{ y: -8, rotateX: 4 }}
              transition={{ type: "spring", stiffness: 240, damping: 18 }}
              className="glass relative h-full overflow-hidden rounded-2xl p-6 text-center"
            >
              <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,var(--cyan),transparent_65%)] opacity-10" />
              <p className="font-mono text-[11px] text-muted-foreground">CMD_0{i + 1}</p>
              <p className="mt-3 text-lg font-semibold text-aurora">{c}</p>
            </motion.div>
          </Reveal>
        ))}
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {DATASETS.map((d, i) => (
          <Reveal key={d.name} delay={i * 0.08}>
            <div className="glass h-full rounded-2xl p-6">
              <h3 className="text-sm font-semibold">{d.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d.detail}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}
