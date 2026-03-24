import type { AppSettings, ProblemStatus, ProviderName } from "@/types";

export const DEFAULT_SUBJECTS = [
  "数学",
  "物理",
  "化学",
  "生物",
  "语文",
  "英语",
  "政治",
  "历史",
  "地理",
  "自定义科目",
];

export const DEFAULT_ERROR_REASONS = [
  "粗心",
  "概念不清",
  "公式不会",
  "审题错误",
  "计算失误",
  "方法不会",
];

export const DEFAULT_STATUS_OPTIONS: ProblemStatus[] = [
  "已弄懂",
  "不懂",
  "没看",
  "待复习",
];

export const MODEL_LABELS: Record<ProviderName, string> = {
  openai: "ChatGPT / OpenAI",
  qwen: "Qwen",
  doubao: "豆包",
  gemini: "Gemini",
  grok: "Grok",
  claude: "Claude",
};

export const DEFAULT_PROVIDER_MODELS: Record<ProviderName, string> = {
  openai: "gpt-4.1-mini",
  qwen: "qwen-vl-max",
  doubao: "doubao-1-5-vision-pro-32k-250115",
  gemini: "gemini-2.0-flash",
  grok: "grok-2-latest",
  claude: "claude-3-7-sonnet-latest",
};

export const DEFAULT_PROVIDER_BASE_URLS: Record<ProviderName, string> = {
  openai: "https://api.openai.com/v1",
  qwen: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  doubao: "https://ark.cn-beijing.volces.com/api/v3",
  gemini: "https://generativelanguage.googleapis.com/v1beta",
  grok: "https://api.x.ai/v1",
  claude: "https://api.anthropic.com/v1",
};

export const DEFAULT_TAGS = [
  "二次函数",
  "立体几何",
  "牛顿定律",
  "阅读理解",
  "易错点",
  "经典题",
];

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: "system",
  currentModelProvider: "openai",
  providerConfigs: {
    openai: {
      provider: "openai",
      enabled: true,
      baseUrl: DEFAULT_PROVIDER_BASE_URLS.openai,
      model: DEFAULT_PROVIDER_MODELS.openai,
      timeoutMs: 45_000,
      maxRetries: 2,
    },
    qwen: {
      provider: "qwen",
      enabled: true,
      baseUrl: DEFAULT_PROVIDER_BASE_URLS.qwen,
      model: DEFAULT_PROVIDER_MODELS.qwen,
      timeoutMs: 45_000,
      maxRetries: 2,
    },
    doubao: {
      provider: "doubao",
      enabled: true,
      baseUrl: DEFAULT_PROVIDER_BASE_URLS.doubao,
      model: DEFAULT_PROVIDER_MODELS.doubao,
      timeoutMs: 45_000,
      maxRetries: 2,
      appId: "",
    },
    gemini: {
      provider: "gemini",
      enabled: true,
      baseUrl: DEFAULT_PROVIDER_BASE_URLS.gemini,
      model: DEFAULT_PROVIDER_MODELS.gemini,
      timeoutMs: 45_000,
      maxRetries: 2,
    },
    grok: {
      provider: "grok",
      enabled: true,
      baseUrl: DEFAULT_PROVIDER_BASE_URLS.grok,
      model: DEFAULT_PROVIDER_MODELS.grok,
      timeoutMs: 45_000,
      maxRetries: 2,
    },
    claude: {
      provider: "claude",
      enabled: true,
      baseUrl: DEFAULT_PROVIDER_BASE_URLS.claude,
      model: DEFAULT_PROVIDER_MODELS.claude,
      timeoutMs: 45_000,
      maxRetries: 2,
    },
  },
  subjectOptions: DEFAULT_SUBJECTS,
  statusOptions: DEFAULT_STATUS_OPTIONS,
  reviewReminderDays: 2,
  enableDevMockFallback: true,
};

export const STATUS_COLOR: Record<ProblemStatus, string> = {
  已弄懂: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  不懂: "bg-rose-500/15 text-rose-300 border-rose-400/30",
  没看: "bg-slate-500/20 text-slate-300 border-slate-400/20",
  待复习: "bg-amber-500/15 text-amber-300 border-amber-400/30",
};

export const APP_NAME = "Mistake Manager 错题管理程序";
export const APP_VERSION = "v1.0.0";

