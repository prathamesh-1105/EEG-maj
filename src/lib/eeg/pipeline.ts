/**
 * The recognition pipeline: pre-processing -> beta band extraction ->
 * mathematical feature vector. Shared by the server function and (for the
 * static explainers) the UI.
 */
import {
  bandPower,
  designButterworthBandpass,
  energy,
  filtfilt,
  mean,
  peakFrequency,
  reduceArtifacts,
  removeBaseline,
  rms,
  spectralEntropy,
  variance,
  welchPsd,
} from "./dsp";
import type { ParsedEeg } from "./csv";

export const BETA_LOW = 13;
export const BETA_HIGH = 30;

export type FeatureName =
  | "mean"
  | "variance"
  | "stdDev"
  | "energy"
  | "rms"
  | "betaBandPower"
  | "peakFrequency"
  | "spectralEntropy";

export type FeatureVector = Record<FeatureName, number>;

export const FEATURE_ORDER: FeatureName[] = [
  "mean",
  "variance",
  "stdDev",
  "energy",
  "rms",
  "betaBandPower",
  "peakFrequency",
  "spectralEntropy",
];

export const FEATURE_META: Record<FeatureName, { label: string; unit: string; formula: string }> = {
  mean: { label: "Mean", unit: "µV", formula: "μ = (1/N) Σ xᵢ" },
  variance: { label: "Variance", unit: "µV²", formula: "σ² = (1/(N−1)) Σ (xᵢ − μ)²" },
  stdDev: { label: "Std. Deviation", unit: "µV", formula: "σ = √σ²" },
  energy: { label: "Signal Energy", unit: "µV²", formula: "E = Σ xᵢ²" },
  rms: { label: "Root Mean Square", unit: "µV", formula: "RMS = √((1/N) Σ xᵢ²)" },
  betaBandPower: { label: "Beta Band Power", unit: "µV²/Hz", formula: "P = ∫₁₃³⁰ S(f) df" },
  peakFrequency: { label: "Peak Frequency", unit: "Hz", formula: "f* = argmaxf S(f)" },
  spectralEntropy: { label: "Spectral Entropy", unit: "norm", formula: "H = −Σ pᵢ log pᵢ / log N" },
};

export type PipelineResult = {
  fs: number;
  fsSource: ParsedEeg["fsSource"];
  channel: string;
  samples: number;
  durationSec: number;
  artifactsClipped: number;
  features: FeatureVector;
  /** Downsampled traces for plotting. */
  preview: { raw: number[]; beta: number[] };
  spectrum: { freqs: number[]; psd: number[] };
  warnings: string[];
};

function downsample(x: number[], target = 400): number[] {
  if (x.length <= target) return x.slice();
  const out: number[] = [];
  const bucket = x.length / target;
  for (let i = 0; i < target; i++) {
    const s = Math.floor(i * bucket);
    const e = Math.max(s + 1, Math.floor((i + 1) * bucket));
    let acc = 0;
    for (let j = s; j < e; j++) acc += x[j]!;
    out.push(acc / (e - s));
  }
  return out;
}

export function runPipeline(parsed: ParsedEeg): PipelineResult {
  const warnings: string[] = [];
  const nyquist = parsed.fs / 2;
  if (nyquist <= BETA_HIGH) {
    warnings.push(
      `Sampling rate ${parsed.fs.toFixed(1)} Hz gives a Nyquist limit of ${nyquist.toFixed(
        1,
      )} Hz, below the 30 Hz beta ceiling. Beta features are unreliable.`,
    );
  }
  if (parsed.fsSource === "assumed") {
    warnings.push(
      `No time column found — sampling rate assumed to be ${parsed.fs} Hz. Include a time column for accurate frequency features.`,
    );
  }

  const centered = removeBaseline(parsed.voltage);
  const { signal: cleaned, clipped } = reduceArtifacts(centered);

  const highCut = Math.min(BETA_HIGH, nyquist * 0.95);
  const lowCut = Math.min(BETA_LOW, highCut * 0.5);
  const beta = filtfilt(cleaned, designButterworthBandpass(lowCut, highCut, parsed.fs, 4));

  const spec = welchPsd(cleaned, parsed.fs, 512);
  const v = variance(beta);

  const features: FeatureVector = {
    mean: mean(beta),
    variance: v,
    stdDev: Math.sqrt(v),
    energy: energy(beta),
    rms: rms(beta),
    betaBandPower: bandPower(spec, lowCut, highCut),
    peakFrequency: peakFrequency(spec, lowCut, highCut),
    spectralEntropy: spectralEntropy(spec, 1, Math.min(45, nyquist)),
  };

  return {
    fs: parsed.fs,
    fsSource: parsed.fsSource,
    channel: parsed.channel,
    samples: parsed.samples,
    durationSec: parsed.samples / parsed.fs,
    artifactsClipped: clipped,
    features,
    preview: { raw: downsample(cleaned), beta: downsample(beta) },
    spectrum: {
      freqs: spec.freqs.filter((f) => f <= Math.min(45, nyquist)),
      psd: spec.psd.slice(0, spec.freqs.filter((f) => f <= Math.min(45, nyquist)).length),
    },
    warnings,
  };
}
