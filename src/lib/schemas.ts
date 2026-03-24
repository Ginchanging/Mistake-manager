import { z } from "zod";
import { DEFAULT_STATUS_OPTIONS } from "./constants";

export const problemSchema = z.object({
  subject: z.string().min(1, "请选择科目"),
  title: z.string().min(1, "请输入标题"),
  questionText: z.string().min(1, "请输入题干"),
  answerText: z.string().optional().default(""),
  analysisText: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  myThoughts: z.string().optional().default(""),
  errorSummary: z.string().optional().default(""),
  correctSummary: z.string().optional().default(""),
  status: z.enum(DEFAULT_STATUS_OPTIONS),
  errorReason: z.string().optional().default(""),
  tags: z.array(z.string()).default([]),
  imagePaths: z.array(z.string()).default([]),
  ocrRawText: z.string().optional().default(""),
  aiExplanation: z.string().optional().default(""),
});

export type ProblemFormValues = z.infer<typeof problemSchema>;

export const filterSchema = z.object({
  keyword: z.string().optional(),
  subjects: z.array(z.string()).optional(),
  status: z.array(z.enum(DEFAULT_STATUS_OPTIONS)).optional(),
  tags: z.array(z.string()).optional(),
  withImages: z.boolean().optional(),
  withAIExplanation: z.boolean().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});
