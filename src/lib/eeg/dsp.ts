/**
 * Digital signal processing for EEG time-series.
 * Pure, dependency-free TypeScript so it can run on the server runtime.
 *
 * Everything here is real math: IIR Butterworth band-pass filtering
 * (bilinear transform, cascaded biquads, zero-phase forward-backward pass),
 * a radix-2 FFT periodogram, and standard time/frequency-domain features.
 */

export type Biquad = { b0: number; b1: number; b2: number; a1: number; a2: number };

/**
 * Design a cascade of band-pass biquad sections approximating a Butterworth
 * response of the given order (order must be even; each section is 2nd order
 * band-pass = 2 poles, so `order / 2` sections).
 */
export function designButterworthBandpass(
  lowHz: number,
  highHz: number,
  fs: number,
  order = 4,
): Biquad[] {
  const nyq = fs / 2;
  const lo = Math.max(lowHz, 0.01) / nyq;
  const hi = Math.min(highHz, nyq * 0.999) / nyq;
  if (!(hi > lo)) throw new Error("Invalid band: high cutoff must exceed low cutoff");

  const w0 = Math.PI * Math.sqrt(lo * hi);
  const bw = Math.PI * (hi - lo);
  const sections = Math.max(1, Math.round(order / 2));
  const out: Biquad[] = [];

  for (let k = 0; k < sections; k++) {
    // Butterworth pole angles give the per-section Q factors.
    const theta = (Math.PI * (2 * k + 1)) / (2 * sections);
    const q = 1 / (2 * Math.sin(theta) || 1);
    const alpha = (Math.sin(w0) * bw) / (2 * Math.sin(w0) || 1e-9) / q;
    const a = alpha;
    const cosw = Math.cos(w0);
    const a0 = 1 + a;
    out.push({
      b0: a / a0,
      b1: 0,
      b2: -a / a0,
      a1: (-2 * cosw) / a0,
      a2: (1 - a) / a0,
    });
  }
  return out;
}

function biquad(x: number[], s: Biquad): number[] {
  const y = new Array<number>(x.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i]!;
    const yi = s.b0 * xi + s.b1 * x1 + s.b2 * x2 - s.a1 * y1 - s.a2 * y2;
    x2 = x1;
    x1 = xi;
    y2 = y1;
    y1 = yi;
    y[i] = yi;
  }
  return y;
}

/** Zero-phase filtering: forward then reverse pass through the cascade. */
export function filtfilt(signal: number[], sections: Biquad[]): number[] {
  let y = signal.slice();
  for (const s of sections) y = biquad(y, s);
  y.reverse();
  for (const s of sections) y = biquad(y, s);
  y.reverse();
  return y;
}

export function removeBaseline(signal: number[]): number[] {
  const m = mean(signal);
  return signal.map((v) => v - m);
}

/**
 * Artifact reduction: clip samples beyond `k` robust standard deviations
 * (median absolute deviation based), which suppresses eye-blink / EMG spikes
 * without destroying the underlying oscillation.
 */
export function reduceArtifacts(signal: number[], k = 5): { signal: number[]; clipped: number } {
  const med = median(signal);
  const mad = median(signal.map((v) => Math.abs(v - med))) || 1e-12;
  const sigma = 1.4826 * mad;
  const limit = k * sigma;
  let clipped = 0;
  const out = signal.map((v) => {
    const d = v - med;
    if (Math.abs(d) > limit) {
      clipped++;
      return med + Math.sign(d) * limit;
    }
    return v;
  });
  return { signal: out, clipped };
}

export function mean(x: number[]): number {
  if (!x.length) return 0;
  let s = 0;
  for (const v of x) s += v;
  return s / x.length;
}

export function median(x: number[]): number {
  if (!x.length) return 0;
  const a = x.slice().sort((p, q) => p - q);
  const m = a.length >> 1;
  return a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2;
}

export function variance(x: number[]): number {
  const m = mean(x);
  if (x.length < 2) return 0;
  let s = 0;
  for (const v of x) s += (v - m) * (v - m);
  return s / (x.length - 1);
}

export function rms(x: number[]): number {
  if (!x.length) return 0;
  let s = 0;
  for (const v of x) s += v * v;
  return Math.sqrt(s / x.length);
}

export function energy(x: number[]): number {
  let s = 0;
  for (const v of x) s += v * v;
  return s;
}

/** In-place iterative radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k]!;
        const ui = im[i + k]!;
        const vr = re[i + k + len / 2]! * cr - im[i + k + len / 2]! * ci;
        const vi = re[i + k + len / 2]! * ci + im[i + k + len / 2]! * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

export type Spectrum = { freqs: number[]; psd: number[] };

/** Welch periodogram with Hann windowing and 50% overlap. */
export function welchPsd(signal: number[], fs: number, nfftHint = 512): Spectrum {
  let nfft = 1;
  while (nfft * 2 <= Math.min(nfftHint, signal.length)) nfft *= 2;
  if (nfft < 32) nfft = Math.min(32, 1 << Math.floor(Math.log2(Math.max(signal.length, 2))));
  if (nfft < 2) return { freqs: [], psd: [] };

  const step = Math.max(1, Math.floor(nfft / 2));
  const win = new Float64Array(nfft);
  let winPow = 0;
  for (let i = 0; i < nfft; i++) {
    win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (nfft - 1));
    winPow += win[i]! * win[i]!;
  }
  const bins = nfft / 2 + 1;
  const acc = new Float64Array(bins);
  let segments = 0;

  for (let start = 0; start + nfft <= signal.length; start += step) {
    const re = new Float64Array(nfft);
    const im = new Float64Array(nfft);
    for (let i = 0; i < nfft; i++) re[i] = signal[start + i]! * win[i]!;
    fft(re, im);
    for (let k = 0; k < bins; k++) {
      const p = (re[k]! * re[k]! + im[k]! * im[k]!) / (fs * winPow);
      acc[k] = acc[k]! + (k > 0 && k < bins - 1 ? 2 * p : p);
    }
    segments++;
  }
  if (!segments) return { freqs: [], psd: [] };

  const freqs: number[] = [];
  const psd: number[] = [];
  for (let k = 0; k < bins; k++) {
    freqs.push((k * fs) / nfft);
    psd.push(acc[k]! / segments);
  }
  return { freqs, psd };
}

/** Integrate PSD over a frequency band (trapezoidal rule). */
export function bandPower(spec: Spectrum, lowHz: number, highHz: number): number {
  let p = 0;
  for (let i = 1; i < spec.freqs.length; i++) {
    const f0 = spec.freqs[i - 1]!;
    const f1 = spec.freqs[i]!;
    if (f1 < lowHz || f0 > highHz) continue;
    p += ((spec.psd[i - 1]! + spec.psd[i]!) / 2) * (f1 - f0);
  }
  return p;
}

export function peakFrequency(spec: Spectrum, lowHz = 0, highHz = Infinity): number {
  let best = 0;
  let bestF = 0;
  for (let i = 0; i < spec.freqs.length; i++) {
    const f = spec.freqs[i]!;
    if (f < lowHz || f > highHz) continue;
    if (spec.psd[i]! > best) {
      best = spec.psd[i]!;
      bestF = f;
    }
  }
  return bestF;
}

/** Normalised Shannon entropy of the power spectral density. */
export function spectralEntropy(spec: Spectrum, lowHz = 0, highHz = Infinity): number {
  const p: number[] = [];
  for (let i = 0; i < spec.freqs.length; i++) {
    const f = spec.freqs[i]!;
    if (f < lowHz || f > highHz) continue;
    p.push(Math.max(spec.psd[i]!, 0));
  }
  const total = p.reduce((a, b) => a + b, 0);
  if (total <= 0 || p.length < 2) return 0;
  let h = 0;
  for (const v of p) {
    const pi = v / total;
    if (pi > 0) h -= pi * Math.log(pi);
  }
  return h / Math.log(p.length);
}
