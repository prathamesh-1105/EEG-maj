import { motion, useScroll, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "#what-is-eeg", label: "EEG" },
  { href: "#how-it-works", label: "Recognition" },
  { href: "#engine", label: "Engine" },
  { href: "#dataset", label: "Dataset" },
  { href: "#demo", label: "Demo" },
];

export function Nav() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 });
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-50">
      <motion.div style={{ scaleX: progress }} className="h-px origin-left bg-gradient-to-r from-primary via-cyan to-violet" />
      <nav
        className={
          solid
            ? "glass-strong mx-auto mt-3 flex max-w-6xl items-center justify-between rounded-full px-5 py-2.5 transition-all duration-500 sm:px-7"
            : "mx-auto mt-3 flex max-w-6xl items-center justify-between rounded-full border border-transparent px-5 py-2.5 transition-all duration-500 sm:px-7"
        }
      >
        <a href="#top" className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_14px_var(--cyan)]" />
          <span className="font-display text-sm font-semibold tracking-tight">NeuroSpeak AI</span>
        </a>
        <div className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-accent"
            >
              {l.label}
            </a>
          ))}
        </div>
        <a
          href="#demo"
          className="rounded-full border border-primary/50 px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-primary/15"
        >
          Start Recognition
        </a>
      </nav>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-10 border-t border-border/60 px-5 py-14 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-lg font-semibold text-aurora">NeuroSpeak AI</p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Converting brain waves into meaningful communication. Research prototype — predictions are only reported
            when a model trained on labelled EEG data is loaded.
          </p>
        </div>
        <p className="font-mono text-[11px] text-muted-foreground/70">
          Dataset Loader · Signal Processing · Feature Extraction · Recognition · API · Frontend
        </p>
      </div>
    </footer>
  );
}
