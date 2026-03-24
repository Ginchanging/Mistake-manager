import { create } from "zustand";
import type { DashboardData, Problem, ProblemDraft, ProblemFilter, ProblemStatus, StatisticsData } from "@/types";
import { problemService } from "@/services/problem-service";

interface ProblemState {
  problems: Problem[];
  tags: string[];
  selectedIds: string[];
  filter: ProblemFilter;
  loading: boolean;
  error?: string;
  dashboard?: DashboardData;
  statistics?: StatisticsData;
  loadProblems: (filter?: ProblemFilter) => Promise<void>;
  loadTags: () => Promise<void>;
  loadDashboard: () => Promise<void>;
  loadStatistics: (days?: 7 | 30) => Promise<void>;
  createProblem: (draft: ProblemDraft) => Promise<Problem>;
  updateProblem: (id: string, draft: ProblemDraft) => Promise<Problem>;
  deleteProblem: (id: string) => Promise<void>;
  batchDelete: () => Promise<void>;
  batchUpdateStatus: (status: ProblemStatus) => Promise<void>;
  incrementReview: (problemId: string, nextStatus?: ProblemStatus) => Promise<void>;
  setFilter: (filter: Partial<ProblemFilter>) => void;
  resetFilter: () => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
}

const initialFilter: ProblemFilter = {
  keyword: "",
  sortBy: "updatedAt",
  sortOrder: "desc",
};

export const useProblemStore = create<ProblemState>((set, get) => ({
  problems: [],
  tags: [],
  selectedIds: [],
  filter: initialFilter,
  loading: false,
  async loadProblems(filter) {
    const nextFilter = filter ?? get().filter;
    set({ loading: true, error: undefined });
    try {
      const problems = await problemService.listProblems(nextFilter);
      set({ problems, filter: nextFilter, loading: false });
    } catch (error) {
      set({ loading: false, error: (error as Error).message });
    }
  },
  async loadTags() {
    try {
      const tags = await problemService.listAllTags();
      set({ tags });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },
  async loadDashboard() {
    try {
      const dashboard = await problemService.getDashboardData();
      set({ dashboard });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },
  async loadStatistics(days) {
    try {
      const statistics = await problemService.getStatistics(days);
      set({ statistics });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },
  async createProblem(draft) {
    const created = await problemService.createProblem(draft);
    await get().loadProblems();
    await get().loadTags();
    await get().loadDashboard();
    await get().loadStatistics(30);
    return created;
  },
  async updateProblem(id, draft) {
    const updated = await problemService.updateProblem(id, draft);
    await get().loadProblems();
    await get().loadTags();
    await get().loadDashboard();
    await get().loadStatistics(30);
    return updated;
  },
  async deleteProblem(id) {
    await problemService.deleteProblem(id);
    set((state) => ({
      selectedIds: state.selectedIds.filter((value) => value !== id),
    }));
    await get().loadProblems();
    await get().loadDashboard();
    await get().loadStatistics(30);
  },
  async batchDelete() {
    const ids = get().selectedIds;
    if (!ids.length) return;
    await problemService.batchDeleteProblems(ids);
    set({ selectedIds: [] });
    await get().loadProblems();
    await get().loadDashboard();
    await get().loadStatistics(30);
  },
  async batchUpdateStatus(status) {
    const ids = get().selectedIds;
    if (!ids.length) return;
    await problemService.batchUpdateProblemStatus(ids, status);
    set({ selectedIds: [] });
    await get().loadProblems();
    await get().loadDashboard();
    await get().loadStatistics(30);
  },
  async incrementReview(problemId, nextStatus) {
    await problemService.incrementReview(problemId, nextStatus);
    await get().loadProblems();
    await get().loadDashboard();
    await get().loadStatistics(30);
  },
  setFilter(filter) {
    set((state) => ({
      filter: {
        ...state.filter,
        ...filter,
      },
    }));
  },
  resetFilter() {
    set({ filter: initialFilter });
  },
  toggleSelect(id) {
    set((state) => {
      const selected = state.selectedIds.includes(id)
        ? state.selectedIds.filter((value) => value !== id)
        : [...state.selectedIds, id];
      return { selectedIds: selected };
    });
  },
  clearSelection() {
    set({ selectedIds: [] });
  },
}));

