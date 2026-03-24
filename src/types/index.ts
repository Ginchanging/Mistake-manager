export type ThemeMode = "system" | "light" | "dark";

export type ProviderName =
  | "openai"
  | "qwen"
  | "doubao"
  | "gemini"
  | "grok"
  | "claude";

export type ProblemStatus = "已弄懂" | "不懂" | "没看" | "待复习";

export interface DateRange {
  from?: string;
  to?: string;
}

export interface Problem {
  id: string;
  subject: string;
  title: string;
  questionText: string;
  answerText: string;
  analysisText: string;
  notes: string;
  myThoughts: string;
  errorSummary: string;
  correctSummary: string;
  status: ProblemStatus;
  errorReason: string;
  tags: string[];
  imagePaths: string[];
  ocrRawText: string;
  aiExplanation: string;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
  reviewCount: number;
}

export interface ProblemDraft {
  subject: string;
  title: string;
  questionText: string;
  answerText: string;
  analysisText: string;
  notes: string;
  myThoughts: string;
  errorSummary: string;
  correctSummary: string;
  status: ProblemStatus;
  errorReason: string;
  tags: string[];
  imagePaths: string[];
  ocrRawText: string;
  aiExplanation?: string;
}

export interface ProblemFilter {
  keyword?: string;
  subjects?: string[];
  status?: ProblemStatus[];
  tags?: string[];
  errorReasons?: string[];
  dateRange?: DateRange;
  withImages?: boolean;
  withAIExplanation?: boolean;
  sortBy?: "createdAt" | "updatedAt" | "reviewedAt";
  sortOrder?: "asc" | "desc";
}

export interface ChatSession {
  id: string;
  problemId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: "system" | "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ProviderConfig {
  provider: ProviderName;
  enabled: boolean;
  baseUrl: string;
  model: string;
  appId?: string;
  timeoutMs: number;
  maxRetries: number;
  apiKeyAlias?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  currentModelProvider: ProviderName;
  providerConfigs: Record<ProviderName, ProviderConfig>;
  subjectOptions: string[];
  statusOptions: ProblemStatus[];
  reviewReminderDays: number;
  enableDevMockFallback: boolean;
}

export interface DashboardData {
  totalProblems: number;
  todayDueCount: number;
  recentProblems: Problem[];
  bySubject: Array<{ subject: string; count: number }>;
  byStatus: Array<{ status: ProblemStatus; count: number }>;
}

export interface StatisticsData {
  totalProblems: number;
  bySubject: Array<{ subject: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
  byErrorReason: Array<{ reason: string; count: number }>;
  trend7d: Array<{ date: string; count: number }>;
  trend30d: Array<{ date: string; count: number }>;
}

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMRequestOptions {
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface LLMResult {
  content: string;
  provider: ProviderName;
  model: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
}

export interface OCRResult {
  text: string;
  source: "cloud" | "local";
}

export interface ProviderError {
  provider: ProviderName;
  code: string;
  message: string;
  recoverable: boolean;
}

export interface ImportExportPayload {
  version: string;
  exportedAt: string;
  problems: Problem[];
  chats: Array<{
    session: ChatSession;
    messages: ChatMessage[];
  }>;
  settings?: AppSettings;
}

export interface BatchOCRDraft {
  localId: string;
  imagePath: string;
  recognizedText: string;
  draft: ProblemDraft;
  status: "pending" | "processing" | "done" | "failed";
  error?: string;
}
