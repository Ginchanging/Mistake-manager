import { subDays } from "date-fns";
import type { AppSettings, ChatMessage, ChatSession, Problem } from "@/types";
import { DEFAULT_APP_SETTINGS } from "@/lib/constants";
import { nowISO } from "@/lib/utils";

const now = new Date();

export const mockProblems: Problem[] = [
  {
    id: "p_math_001",
    subject: "数学",
    title: "二次函数最值",
    questionText: "已知 $f(x)=x^2-4x+1$，求最小值并给出取值点。",
    answerText: "最小值为 $-3$，在 $x=2$ 处取得。",
    analysisText: "配方法：$x^2-4x+1=(x-2)^2-3$。",
    notes: "注意顶点式转换。",
    myThoughts: "一开始忘记了配方法里的常数项补偿。",
    errorSummary: "概念不清 + 粗心。",
    correctSummary: "优先观察二次项系数，若为正开口向上，最值在顶点。",
    status: "待复习",
    errorReason: "概念不清",
    tags: ["二次函数", "易错点"],
    imagePaths: [],
    ocrRawText: "",
    aiExplanation: "",
    createdAt: subDays(now, 2).toISOString(),
    updatedAt: subDays(now, 1).toISOString(),
    reviewedAt: subDays(now, 1).toISOString(),
    reviewCount: 2,
  },
  {
    id: "p_phy_002",
    subject: "物理",
    title: "牛顿第二定律应用",
    questionText: "质量 $2kg$ 的物体受合力 $6N$，求加速度。",
    answerText: "加速度 $a=3m/s^2$。",
    analysisText: "根据 $F=ma$，代入得 $a=F/m=3$。",
    notes: "单位换算要稳。",
    myThoughts: "公式会，但计算时漏写单位。",
    errorSummary: "计算失误。",
    correctSummary: "每步写单位并在最后核验数量级。",
    status: "已弄懂",
    errorReason: "计算失误",
    tags: ["牛顿定律"],
    imagePaths: [],
    ocrRawText: "",
    aiExplanation: "这题核心是明确合力与质量的对应关系。",
    createdAt: subDays(now, 5).toISOString(),
    updatedAt: subDays(now, 3).toISOString(),
    reviewedAt: subDays(now, 3).toISOString(),
    reviewCount: 1,
  },
  {
    id: "p_eng_003",
    subject: "英语",
    title: "阅读理解推断题",
    questionText: "根据段落主旨推断作者态度。",
    answerText: "作者态度偏积极但保留。",
    analysisText: "定位态度词并排除极端选项。",
    notes: "先通读再定位。",
    myThoughts: "被干扰项影响。",
    errorSummary: "审题错误。",
    correctSummary: "先找中心句，再对照选项措辞强弱。",
    status: "不懂",
    errorReason: "审题错误",
    tags: ["阅读理解"],
    imagePaths: [],
    ocrRawText: "",
    aiExplanation: "",
    createdAt: subDays(now, 1).toISOString(),
    updatedAt: subDays(now, 1).toISOString(),
    reviewedAt: undefined,
    reviewCount: 0,
  },
];

export const mockChatSession: ChatSession = {
  id: "chat_session_001",
  problemId: "p_math_001",
  createdAt: nowISO(),
  updatedAt: nowISO(),
};

export const mockChatMessages: ChatMessage[] = [
  {
    id: "chat_msg_001",
    sessionId: mockChatSession.id,
    role: "user",
    content: "为什么配方后最小值就是 -3？",
    createdAt: nowISO(),
  },
  {
    id: "chat_msg_002",
    sessionId: mockChatSession.id,
    role: "assistant",
    content: "因为 $(x-2)^2 \\ge 0$，所以最小是 0，因此整体最小值是 $-3$。",
    createdAt: nowISO(),
  },
];

export const mockSettings: AppSettings = {
  ...DEFAULT_APP_SETTINGS,
};

