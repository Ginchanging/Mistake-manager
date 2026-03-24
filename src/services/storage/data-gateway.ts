import type {
  AppSettings,
  ChatMessage,
  ChatSession,
  DashboardData,
  ImportExportPayload,
  Problem,
  ProblemDraft,
  ProblemFilter,
  ProblemStatus,
  StatisticsData,
} from "@/types";

export interface ProblemChatPayload {
  session: ChatSession;
  messages: ChatMessage[];
}

export interface DataGateway {
  init(): Promise<void>;
  listProblems(filter?: ProblemFilter): Promise<Problem[]>;
  getProblem(id: string): Promise<Problem | null>;
  createProblem(draft: ProblemDraft): Promise<Problem>;
  updateProblem(id: string, draft: ProblemDraft): Promise<Problem>;
  deleteProblem(id: string): Promise<void>;
  batchDeleteProblems(ids: string[]): Promise<void>;
  batchUpdateProblemStatus(ids: string[], status: ProblemStatus): Promise<void>;
  incrementReview(problemId: string, nextStatus?: ProblemStatus): Promise<Problem | null>;
  getDashboardData(): Promise<DashboardData>;
  getStatistics(days?: 7 | 30): Promise<StatisticsData>;
  listAllTags(): Promise<string[]>;
  getProblemChat(problemId: string): Promise<ProblemChatPayload | null>;
  appendChatMessage(
    problemId: string,
    role: ChatMessage["role"],
    content: string,
  ): Promise<ProblemChatPayload>;
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<AppSettings>;
  exportJsonData(): Promise<ImportExportPayload>;
  importJsonData(payload: ImportExportPayload): Promise<void>;
  backupDatabase(path: string): Promise<void>;
  restoreDatabase(path: string): Promise<void>;
  readFileAsBase64(path: string): Promise<string>;
}

