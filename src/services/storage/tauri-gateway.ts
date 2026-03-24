import { invoke } from "@tauri-apps/api/core";
import type {
  AppSettings,
  ChatMessage,
  DashboardData,
  ImportExportPayload,
  Problem,
  ProblemDraft,
  ProblemFilter,
  ProblemStatus,
  StatisticsData,
} from "@/types";
import type { DataGateway } from "./data-gateway";
import type { ProblemChatPayload } from "./data-gateway";

export class TauriDataGateway implements DataGateway {
  private async call<T>(command: string, payload?: Record<string, unknown>) {
    return invoke<T>(command, payload);
  }

  init() {
    return this.call<void>("initialize_database");
  }

  listProblems(filter?: ProblemFilter) {
    return this.call<Problem[]>("list_problems", { filter });
  }

  getProblem(id: string) {
    return this.call<Problem | null>("get_problem", { id });
  }

  createProblem(draft: ProblemDraft) {
    return this.call<Problem>("create_problem", { draft });
  }

  updateProblem(id: string, draft: ProblemDraft) {
    return this.call<Problem>("update_problem", { id, draft });
  }

  deleteProblem(id: string) {
    return this.call<void>("delete_problem", { id });
  }

  batchDeleteProblems(ids: string[]) {
    return this.call<void>("batch_delete_problems", { ids });
  }

  batchUpdateProblemStatus(ids: string[], status: ProblemStatus) {
    return this.call<void>("batch_update_problem_status", { ids, status });
  }

  incrementReview(problemId: string, nextStatus?: ProblemStatus) {
    return this.call<Problem | null>("increment_review", { problemId, nextStatus });
  }

  getDashboardData() {
    return this.call<DashboardData>("get_dashboard_data");
  }

  getStatistics(days?: 7 | 30) {
    return this.call<StatisticsData>("get_statistics", { days });
  }

  listAllTags() {
    return this.call<string[]>("list_all_tags");
  }

  getProblemChat(problemId: string) {
    return this.call<ProblemChatPayload | null>("get_problem_chat", { problemId });
  }

  appendChatMessage(problemId: string, role: ChatMessage["role"], content: string) {
    return this.call<ProblemChatPayload>("append_chat_message", { problemId, role, content });
  }

  getSettings() {
    return this.call<AppSettings>("get_settings");
  }

  saveSettings(settings: AppSettings) {
    return this.call<AppSettings>("save_settings", { settings });
  }

  exportJsonData() {
    return this.call<ImportExportPayload>("export_json_data");
  }

  importJsonData(payload: ImportExportPayload) {
    return this.call<void>("import_json_data", { payload });
  }

  backupDatabase(path: string) {
    return this.call<void>("backup_database", { path });
  }

  restoreDatabase(path: string) {
    return this.call<void>("restore_database", { path });
  }

  readFileAsBase64(path: string) {
    return this.call<string>("read_file_as_base64", { path });
  }
}

