import { beforeEach, describe, expect, it } from "vitest";
import { LocalStorageDataGateway } from "./local-storage-gateway";

describe("LocalStorageDataGateway", () => {
  let gateway: LocalStorageDataGateway;

  beforeEach(async () => {
    localStorage.clear();
    gateway = new LocalStorageDataGateway();
    await gateway.init();
  });

  it("should create and query problems", async () => {
    const created = await gateway.createProblem({
      subject: "数学",
      title: "函数题",
      questionText: "题干",
      answerText: "",
      analysisText: "",
      notes: "备注",
      myThoughts: "",
      errorSummary: "",
      correctSummary: "",
      status: "待复习",
      errorReason: "",
      tags: ["二次函数"],
      imagePaths: [],
      ocrRawText: "",
      aiExplanation: "",
    });
    const list = await gateway.listProblems({ keyword: "函数题" });
    expect(list.some((item) => item.id === created.id)).toBe(true);
  });

  it("should produce statistics", async () => {
    const stats = await gateway.getStatistics();
    expect(stats.totalProblems).toBeGreaterThan(0);
    expect(stats.bySubject.length).toBeGreaterThan(0);
    expect(stats.trend30d.length).toBe(30);
  });
});
