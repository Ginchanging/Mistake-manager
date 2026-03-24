import { describe, expect, it } from "vitest";
import { isProblemDueToday } from "./utils";
import type { Problem } from "@/types";

const baseProblem: Problem = {
  id: "p1",
  subject: "数学",
  title: "test",
  questionText: "q",
  answerText: "",
  analysisText: "",
  notes: "",
  myThoughts: "",
  errorSummary: "",
  correctSummary: "",
  status: "已弄懂",
  errorReason: "",
  tags: [],
  imagePaths: [],
  ocrRawText: "",
  aiExplanation: "",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  reviewedAt: new Date().toISOString(),
  reviewCount: 1,
};

describe("isProblemDueToday", () => {
  it("forces due when status is 待复习", () => {
    const result = isProblemDueToday({ ...baseProblem, status: "待复习" }, 2);
    expect(result).toBe(true);
  });

  it("not due when reviewed today and status understood", () => {
    const result = isProblemDueToday(baseProblem, 2);
    expect(result).toBe(false);
  });
});

