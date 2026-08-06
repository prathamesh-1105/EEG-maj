import { motion, useScroll, useTransform } from "framer-motion";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { AmbientLights, FloatingEquations, GridFloor, NeuralBackdrop } from "./Backdrop";

const BrainScene = lazy(() => import("./BrainScene"));

export function Hero() {
  const [mounted, setMounted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetTimeRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);

  useEffect(() => setMounted(true), []);

  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, 120]);
  const fade = useTransform(scrollY, [0, 520], [1, 0]);

  // Silky Smooth 60 FPS Video Scrubbing Loop (Lerp + rAF)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let rafId: number;

    const handleLoadedMetadata = () => {
      if (video.duration) {
        targetTimeRef.current = video.duration * 0.3;
        currentTimeRef.current = video.duration * 0.3;
        video.currentTime = currentTimeRef.current;
      }
    };
    video.addEventListener("loadedmetadata", handleLoadedMetadata);

    const handleMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 1024 || !video.duration) return;
      // Map horizontal cursor position (0 to 1) directly to video time (0 to duration)
      const ratio = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
      targetTimeRef.current = ratio * video.duration;
    };

    const updateVideoFrame = () => {
      if (video && video.duration && window.innerWidth >= 1024) {
        const diff = targetTimeRef.current - currentTimeRef.current;
        if (Math.abs(diff) > 0.005) {
          // Smooth linear interpolation for 60 FPS video scrubbing
          currentTimeRef.current += diff * 0.12;
          video.currentTime = currentTimeRef.current;
        }
      }
      rafId = requestAnimationFrame(updateVideoFrame);
    };

    if (window.innerWidth >= 1024) {
      window.addEventListener("mousemove", handleMouseMove);
      rafId = requestAnimationFrame(updateVideoFrame);
    } else {
      video.autoplay = true;
      video.muted = true;
      video.play().catch(() => {});
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <header className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-24 pt-28 sm:px-8 bg-background">
      {/* 3D Holographic Neural Person Background Video (Silky Smooth 60 FPS Scrubbing) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-75">
        <video
          ref={videoRef}
          muted
          playsInline
          preload="auto"
          className="w-full h-full object-cover object-center lg:object-right-bottom mix-blend-screen"
        >
          <source
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260601_110537_3a579fa0-7bbc-4d94-9d25-0e816c7840f5.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,var(--background)_85%)]" />
      </div>

      <AmbientLights />
      <GridFloor />
      <NeuralBackdrop />
      <FloatingEquations />

      {/* Floating 3D Brain Neural Hologram */}
      <motion.div
        style={{ y, opacity: fade }}
        className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(88vw,640px)] -translate-x-1/2 -translate-y-1/2 z-1"
      >
        {mounted ? (
          <Suspense fallback={null}>
            <BrainScene />
          </Suspense>
        ) : null}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--background)_18%,transparent_62%)] opacity-70" />
      </motion.div>

      {/* Hero Content */}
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
