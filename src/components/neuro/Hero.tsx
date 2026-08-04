import { motion, useScroll, useTransform } from "framer-motion";
import { Suspense, lazy, useEffect, useState } from "react";
import { AmbientLights, FloatingEquations, GridFloor, NeuralBackdrop } from "./Backdrop";

const BrainScene = lazy(() => import("./BrainScene"));

export function Hero() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, 120]);
  const fade = useTransform(scrollY, [0, 520], [1, 0]);

  return (
    <header className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-24 pt-28 sm:px-8">
      <AmbientLights />
      <GridFloor />
      <NeuralBackdrop />
      <FloatingEquations />

      <motion.div
        style={{ y, opacity: fade }}
        className="pointer-events-auto absolute left-1/2 top-1/2 aspect-square w-[min(88vw,640px)] -translate-x-1/2 -translate-y-1/2"
      >
        {mounted ? (
          <Suspense fallback={null}>
            <BrainScene />
          </Suspense>
        ) : null}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--background)_18%,transparent_62%)] opacity-80" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-4xl text-center [text-shadow:0_2px_24px_oklch(0.13_0.03_265_/_85%)]">

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="glass mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_12px_var(--signal)]" />
          <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
            NeuroSpeak AI · Brain Computer Interface
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 26, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1.1, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 text-4xl font-semibold leading-[1.05] sm:text-6xl lg:text-7xl"
        >
          <span className="text-aurora">Decode Human Thoughts</span>
          <br />
          <span className="text-foreground/90">Using EEG Brain Waves</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg"
        >
          A Brain Computer Interface that transforms EEG signals into mathematical representations, analyses their
          patterns, and recognizes predefined imagined words using advanced signal processing and artificial
          intelligence.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <a
            href="#what-is-eeg"
            className="glow-ring group inline-flex w-full items-center justify-center rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground transition-transform duration-300 hover:scale-[1.03] sm:w-auto"
          >
            Explore System
          </a>
          <a
            href="#demo"
            className="glass inline-flex w-full items-center justify-center rounded-full px-7 py-3 text-sm font-medium text-foreground transition-all duration-300 hover:border-primary/60 hover:text-accent sm:w-auto"
          >
            Start Recognition
          </a>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 1 }}
          className="mt-8 font-mono text-[11px] tracking-[0.2em] text-muted-foreground/70"
        >
          CONVERTING BRAIN WAVES INTO MEANINGFUL COMMUNICATION
        </motion.p>
      </div>

      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-b from-transparent to-background" />
    </header>
  );
}
