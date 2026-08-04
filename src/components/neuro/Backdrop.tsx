import { useEffect, useRef } from "react";

/**
 * Ambient canvas layer: neural particles with proximity links, drifting
 * gradient lights and travelling EEG waveforms. Runs on a single rAF loop
 * with device-pixel clamping to stay at 60 FPS.
 */
export function NeuralBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    type P = { x: number; y: number; vx: number; vy: number; r: number };
    let particles: P[] = [];

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(110, Math.floor((w * h) / 16000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.5 + 0.6,
      }));
    };

    resize();
    window.addEventListener("resize", resize);

    const mouse = { x: -9999, y: -9999 };
    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let t = 0;
    const draw = () => {
      t += reduced ? 0 : 0.006;
      ctx.clearRect(0, 0, w, h);

      // travelling EEG waveforms
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const amp = 16 + k * 9;
        const yBase = h * (0.24 + k * 0.26);
        for (let x = 0; x <= w; x += 6) {
          const phase = x * 0.012 - t * (2.2 + k * 0.7);
          const y =
            yBase +
            Math.sin(phase) * amp * 0.5 +
            Math.sin(phase * 2.7 + k) * amp * 0.28 +
            Math.sin(phase * 5.3 + k * 2) * amp * 0.14;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = k === 1 ? "rgba(155,107,255,0.16)" : "rgba(66,245,224,0.13)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // particles + synaptic links
      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
        }
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;
      }

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]!;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 15000) {
            const alpha = (1 - d2 / 15000) * 0.22;
            ctx.strokeStyle = `rgba(96,150,255,${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        const near = md < 140;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r * (near ? 2 : 1), 0, Math.PI * 2);
        ctx.fillStyle = near ? "rgba(130,225,255,0.9)" : "rgba(150,190,255,0.55)";
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}

const EQUATIONS = [
  "x(t) = Σ Aₖ sin(2πfₖt + φₖ)",
  "S(f) = |X(f)|²",
  "H = −Σ pᵢ log pᵢ",
  "P₍β₎ = ∫₁₃³⁰ S(f) df",
  "RMS = √( (1/N) Σ xᵢ² )",
  "σ² = E[(x − μ)²]",
  "y[n] = Σ bₖx[n−k] − Σ aₖy[n−k]",
  "f* = argmaxf S(f)",
];

export function FloatingEquations() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {EQUATIONS.map((eq, i) => (
        <span
          key={eq}
          className="absolute font-mono text-[10px] text-primary/25 sm:text-xs"
          style={{
            left: `${(i * 13 + 6) % 88}%`,
            top: `${(i * 29 + 11) % 86}%`,
            animation: `drift ${16 + i * 3}s ease-in-out ${i * 0.7}s infinite`,
          }}
        >
          {eq}
        </span>
      ))}
    </div>
  );
}

export function AmbientLights() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -left-32 top-[-10%] h-[42rem] w-[42rem] rounded-full bg-primary/20 blur-[140px] animate-pulse-glow" />
      <div className="absolute right-[-15%] top-[20%] h-[36rem] w-[36rem] rounded-full bg-violet/20 blur-[150px] animate-pulse-glow [animation-delay:1.5s]" />
      <div className="absolute bottom-[-20%] left-[30%] h-[34rem] w-[34rem] rounded-full bg-cyan/15 blur-[150px] animate-pulse-glow [animation-delay:3s]" />
    </div>
  );
}

export function GridFloor() {
  return (
    <div
      className="pointer-events-none absolute inset-0 grid-floor opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      aria-hidden="true"
    />
  );
}
