import { createServerFn } from "@tanstack/react-start";
import { parseEegCsv } from "./eeg/csv";
import { runPipeline, type PipelineResult } from "./eeg/pipeline";

export type AnalyzeResponse = {
  ok: true;
  pipeline: PipelineResult;
  recognition:
    | { status: "predicted"; prediction: string; confidence: number }
    | { status: "no_model"; message: string };
};

const MAX_CHARS = 4_000_000;

export const analyzeEeg = createServerFn({ method: "POST" })
  .inputValidator((input: { csv: string; assumedFs?: number }) => {
    if (typeof input?.csv !== "string" || input.csv.trim().length === 0) {
      throw new Error("An EEG CSV file is required.");
    }
    if (input.csv.length > MAX_CHARS) {
      throw new Error("File is too large — please upload a recording under ~4 MB.");
    }
    const fs = Number(input.assumedFs ?? 256);
    if (!Number.isFinite(fs) || fs < 16 || fs > 20000) {
      throw new Error("Assumed sampling rate must be between 16 and 20000 Hz.");
    }
    return { csv: input.csv, assumedFs: fs };
  })
  .handler(async ({ data }): Promise<AnalyzeResponse> => {
    const parsed = parseEegCsv(data.csv, data.assumedFs);
    const pipeline = runPipeline(parsed);

    const { loadModel, predict } = await import("./eeg/model.server");
    const model = await loadModel();

    if (!model) {
      return {
        ok: true,
        pipeline,
        recognition: {
          status: "no_model",
          message:
            "Signal processing and feature extraction completed on your data. No trained recognition model is loaded in this deployment, so no imagined word can be reported — a classifier must first be trained on a labelled imagined-speech EEG dataset.",
        },
      };
    }

    const { prediction, confidence } = predict(model, pipeline.features);
    return { ok: true, pipeline, recognition: { status: "predicted", prediction, confidence } };
  });
