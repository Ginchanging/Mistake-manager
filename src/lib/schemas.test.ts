import { describe, expect, it } from "vitest";
import { problemSchema } from "./schemas";

describe("problemSchema", () => {
  it("should validate required fields", () => {
    const result = problemSchema.safeParse({
      subject: "数学",
      title: "测试题",
      questionText: "求解 x^2=1",
      status: "待复习",
    });
    expect(result.success).toBe(true);
  });

  it("should reject when title is empty", () => {
    const result = problemSchema.safeParse({
      subject: "数学",
      title: "",
      questionText: "题干",
      status: "待复习",
    });
    expect(result.success).toBe(false);
  });
});

