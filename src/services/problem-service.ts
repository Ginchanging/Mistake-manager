import type {
  ChatMessage,
  DashboardData,
  ProblemDraft,
  ProblemFilter,
  ProblemStatus,
  StatisticsData,
} from "@/types";
import { dataGateway } from "./storage";

export const problemService = {
  init() {
    return dataGateway.init();
  },
  listProblems(filter?: ProblemFilter) {
    return dataGateway.listProblems(filter);
  },
  getProblem(id: string) {
    return dataGateway.getProblem(id);
  },
  createProblem(draft: ProblemDraft) {
    return dataGateway.createProblem(draft);
  },
  updateProblem(id: string, draft: ProblemDraft) {
    return dataGateway.updateProblem(id, draft);
  },
  deleteProblem(id: string) {
    return dataGateway.deleteProblem(id);
  },
  batchDeleteProblems(ids: string[]) {
    return dataGateway.batchDeleteProblems(ids);
  },
  batchUpdateProblemStatus(ids: string[], status: ProblemStatus) {
    return dataGateway.batchUpdateProblemStatus(ids, status);
  },
  incrementReview(problemId: string, nextStatus?: ProblemStatus) {
    return dataGateway.incrementReview(problemId, nextStatus);
  },
  listAllTags() {
    return dataGateway.listAllTags();
  },
  getDashboardData(): Promise<DashboardData> {
    return dataGateway.getDashboardData();
  },
  getStatistics(days?: 7 | 30): Promise<StatisticsData> {
    return dataGateway.getStatistics(days);
  },
  getProblemChat(problemId: string) {
    return dataGateway.getProblemChat(problemId);
  },
  appendChatMessage(problemId: string, role: ChatMessage["role"], content: string) {
    return dataGateway.appendChatMessage(problemId, role, content);
  },
};
