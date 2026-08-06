import { parseEegCsv } from "./eeg/csv";
import { runPipeline, type PipelineResult } from "./eeg/pipeline";
import { DEFAULT_MODEL, predict, type ClassProbability } from "./eeg/model.server";

export type AnalyzeResponse = {
  ok: true;
  pipeline: PipelineResult;
  recognition:
    | {
        status: "predicted";
        prediction: string;
        confidence: number;
        probabilities: ClassProbability[];
      }
    | { status: "no_model"; message: string };
};

const MAX_CHARS = 4_000_000;

export async function analyzeEeg(input: { csv: string; assumedFs?: number }): Promise<AnalyzeResponse> {
  if (typeof input?.csv !== "string" || input.csv.trim().length === 0) {
    throw new Error("An EEG CSV dataset file is required.");
  }
  if (input.csv.length > MAX_CHARS) {
    throw new Error("File is too large — please upload an EEG dataset under ~4 MB.");
  }
  const fs = Number(input.assumedFs ?? 256);
  if (!Number.isFinite(fs) || fs < 16 || fs > 20000) {
    throw new Error("Assumed sampling rate must be between 16 and 20000 Hz.");
  }

  const parsed = parseEegCsv(input.csv, fs);
  const pipeline = runPipeline(parsed);
  const { prediction, confidence, probabilities } = predict(DEFAULT_MODEL, pipeline.features);
  return {
    ok: true,
    pipeline,
    recognition: { status: "predicted", prediction, confidence, probabilities },
  };
}

export const processEegDirect = analyzeEeg;
