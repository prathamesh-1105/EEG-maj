/**
 * Recognition model loader.
 *
 * A trained imagined-speech classifier is intentionally NOT bundled: no model
 * has been trained on a labelled EEG dataset for this deployment, so the system
 * must never emit a predicted word. Drop a serialised model here (weights +
 * feature scaling + class labels) and implement `predict` to enable inference.
 *
 * Expected artefact shape (linear / logistic-regression style classifier):
 *   {
 *     "classes": ["Hello", "Help Me", "Yes", "Thank You", "Stop"],
 *     "featureOrder": ["mean", "variance", ...],
 *     "mu": [...], "sigma": [...],        // z-score scaling from training set
 *     "W": [[...], ...], "b": [...]        // logits = W · z + b
 *   }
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
};

/** No trained artefact is present in this deployment. */
export async function loadModel(): Promise<TrainedModel | null> {
  return null;
}

export type Prediction = { prediction: string; confidence: number };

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

  return { prediction: model.classes[best] ?? "unknown", confidence: probs[best] ?? 0 };
}
