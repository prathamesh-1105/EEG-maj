import { motion } from "framer-motion";
import { Reveal, SectionShell } from "./Section";
import { EegTrace } from "./Waveforms";

const CHAIN = [
  { title: "Human Brain", detail: "Billions of neurons fire, producing tiny post-synaptic voltage changes." },
  { title: "Electrodes", detail: "Scalp electrodes (10–20 system) sample those potentials, typically in microvolts." },
  { title: "Electrical Signals", detail: "The result is a multi-channel time-series: voltage measured against time." },
  { title: "Computer Processing", detail: "Amplification, digitisation, filtering and mathematical feature extraction." },
  { title: "Recognized Command", detail: "A trained classifier maps the feature pattern to a predefined command." },
];

const BANDS = [
  { name: "Delta", range: "0.5–4 Hz" },
  { name: "Theta", range: "4–8 Hz" },
  { name: "Alpha", range: "8–13 Hz" },
  { name: "Beta", range: "13–30 Hz", active: true },
  { name: "Gamma", range: "30–100 Hz" },
];

export function WhatIsEeg() {
  return (
    <SectionShell
      id="what-is-eeg"
      eyebrow="Section 01"
      title="What is EEG?"
      lead="Electroencephalography records the electrical activity of the brain from the scalp. It is a voltage-versus-time measurement — no images, no thoughts read directly, just oscillations that carry statistical structure."
    >
      <div className="grid gap-4 lg:grid-cols-5">
        {CHAIN.map((step, i) => (
          <Reveal key={step.title} delay={i * 0.08}>
            <motion.article
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="glass relative h-full rounded-2xl p-5"
            >
              <span className="font-mono text-[11px] text-accent">0{i + 1}</span>
              <h3 className="mt-3 text-base font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
              {i < CHAIN.length - 1 ? (
                <span className="absolute -right-2 top-1/2 hidden h-px w-4 bg-gradient-to-r from-primary/70 to-transparent lg:block" />
              ) : null}
            </motion.article>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.15}>
        <div className="glass mt-10 overflow-hidden rounded-2xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
              Live EEG trace · illustrative
            </p>
            <div className="flex flex-wrap gap-2">
              {BANDS.map((b) => (
                <span
                  key={b.name}
                  className={
                    b.active
                      ? "rounded-full border border-accent/50 bg-accent/10 px-3 py-1 font-mono text-[11px] text-accent"
                      : "rounded-full border border-border px-3 py-1 font-mono text-[11px] text-muted-foreground"
                  }
                >
                  {b.name} {b.range}
                </span>
              ))}
            </div>
          </div>
          <EegTrace height={150} className="mt-4" />
          <p className="mt-3 text-xs text-muted-foreground">
            NeuroSpeak focuses on the <span className="text-accent">beta band (13–30 Hz)</span>, which is associated
            with active, focused mental effort such as imagined speech.
          </p>
        </div>
      </Reveal>
    </SectionShell>
  );
}
