import { useEffect, useRef } from "react";

/** Animated synthetic EEG trace rendered on canvas (illustrative, not data). */
export function EegTrace({
  height = 140,
  color = "cyan",
  speed = 1,
  className,
}: {
  height?: number;
  color?: "cyan" | "violet" | "electric";
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const stroke =
      color === "violet" ? "rgba(170,120,255,0.85)" : color === "electric" ? "rgba(90,150,255,0.85)" : "rgba(70,235,220,0.85)";
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let raf = 0;
    let w = 0;
    let t = 0;

    const resize = () => {
      w = canvas.clientWidth;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      t += 0.02 * speed;
      ctx.clearRect(0, 0, w, height);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const p = x * 0.03 - t * 3;
        const y =
          height / 2 +
          Math.sin(p) * height * 0.16 +
          Math.sin(p * 2.3 + 1.1) * height * 0.1 +
          Math.sin(p * 4.9 + 0.4) * height * 0.06 +
          Math.sin(p * 11.3) * height * 0.025;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.shadowBlur = 12;
      ctx.shadowColor = stroke;
      ctx.stroke();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [height, color, speed]);

  return (
    <canvas
      ref={ref}
      style={{ height }}
      className={className ? `w-full ${className}` : "w-full"}
      aria-hidden="true"
    />
  );
}

/** Static polyline plot for real, processed data. */
export function SignalPlot({
  data,
  height = 120,
  label,
  tone = "cyan",
}: {
  data: number[];
  height?: number;
  label: string;
  tone?: "cyan" | "violet";
}) {
  if (!data.length) return null;
  const max = Math.max(...data.map(Math.abs)) || 1;
  const points = data
    .map((v, i) => `${(i / (data.length - 1)) * 100},${50 - (v / max) * 44}`)
    .join(" ");

  return (
    <figure className="glass rounded-xl p-4">
      <figcaption className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        {label}
      </figcaption>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height }} className="w-full">
        <polyline
          points={points}
          fill="none"
          stroke={tone === "violet" ? "var(--violet)" : "var(--cyan)"}
          strokeWidth="0.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </figure>
  );
}
