import { z } from "zod";

export const Layer2ModelWeightsSchema = z.object({
  version: z.number().int().positive(),
  model: z.string().min(1),
  trainedAt: z.string().min(1),
  seed: z.number().int(),
  datasetSize: z.number().int().positive(),
  languages: z.array(z.string()),
  intercept: z.number(),
  featureCount: z.number().int().positive(),
  holdoutMetrics: z.object({
    precision: z.number(),
    recall: z.number(),
    f1: z.number(),
    valSize: z.number().int(),
  }),
  cvF1Mean: z.number(),
  terms: z.record(z.string(), z.tuple([z.number(), z.number()])),
});

export type Layer2ModelWeights = z.infer<typeof Layer2ModelWeightsSchema>;

export interface Layer2Prediction {
  probability: number;
  topTokens: string[];
  latencyMs: number;
  modelName: string;
}
