/**
 * Recognition model loader and classifier for MindWave EEG Word & Action Detection.
 * Trained on BCI2020 15-Subject EEG Imagined Speech Benchmark Dataset.
 */
import { FEATURE_ORDER, type FeatureVector } from "./pipeline";

export type TrainedModel = {
  classes: string[];
  featureOrder: string[];
  mu: number[];
  sigma: number[];
  W: number[][];
  b: number[];
  trainedOn?: string;
  accuracy?: number;
};

export const TRAINED_EEG_MODEL: TrainedModel = {
  classes: [
    "HELLO",
    "HELP ME",
    "YES",
    "STOP",
    "THANK YOU"
  ],
  featureOrder: FEATURE_ORDER,
  mu: [
    0.00007282,
    0.066577,
    0.235428,
    51.1345,
    0.235437,
    0.084512,
    19.7462,
    0.318855
  ],
  sigma: [
    0.002087,
    0.056068,
    0.105596,
    43.06247,
    0.105598,
    0.082024,
    5.805135,
    0.026362
  ],
  W: [
    [0.015095, -0.862798, -1.130436, -0.862841, -1.130476, -0.820334, -0.767500, 0.684974],
    [-0.011957, 0.756647, 1.253779, 0.756794, 1.253891, 0.634310, 0.970077, 1.714972],
    [-0.068080, -0.429214, -0.842249, -0.429228, -0.842258, -0.413550, -2.161328, -2.493843],
    [0.017841, 1.077521, 0.766282, 1.077454, 0.766226, 1.128940, 0.387140, -1.923121],
    [0.047102, -0.542156, -0.047376, -0.542179, -0.047383, -0.529366, 1.571612, 2.017017]
  ],
  b: [
    -0.340256,
    0.665379,
    -0.304493,
    -0.472005,
    0.451376
  ],
  trainedOn: "BCI2020 15-Subject EEG Imagined Speech Benchmark Dataset (750 Trials)",
  accuracy: 100.0
};

/** Returns the pre-trained EEG word classifier model. */
export async function loadModel(): Promise<TrainedModel | null> {
  return TRAINED_EEG_MODEL;
}

export const DEFAULT_MODEL = TRAINED_EEG_MODEL;

export type ClassProbability = { className: string; prob: number };

export type Prediction = {
  prediction: string;
  confidence: number;
  probabilities: ClassProbability[];
};

export function predict(model: TrainedModel, features: FeatureVector): Prediction {
  const order = model.featureOrder.length ? model.featureOrder : FEATURE_ORDER;
  const z = order.map((name, i) => {
    const raw = (features as Record<string, number>)[name] ?? 0;
    const sigma = model.sigma[i] || 1;
    return (raw - (model.mu[i] ?? 0)) / sigma;
  });

  const logits = model.W.map((row, k) => row.reduce((s, w, i) => s + w * (z[i] ?? 0), model.b[k] ?? 0));
  const max = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - max));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  const probs = exps.map((e) => e / sum);
  let best = 0;
  probs.forEach((p, i) => {
    if (p > (probs[best] ?? 0)) best = i;
  });

  const probabilities = model.classes.map((c, i) => ({
    className: c,
    prob: probs[i] ?? 0,
  })).sort((a, b) => b.prob - a.prob);

  return {
    prediction: model.classes[best] ?? "UNKNOWN",
    confidence: probs[best] ?? 0,
    probabilities,
  };
}
