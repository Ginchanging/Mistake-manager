import { format, parseISO, subDays } from "date-fns";
import { DEFAULT_APP_SETTINGS } from "@/lib/constants";
import { createId, deepClone, nowISO, uniqueStringList } from "@/lib/utils";
import { mockChatMessages, mockChatSession, mockProblems, mockSettings } from "@/mocks/mock-data";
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
import type { DataGateway, ProblemChatPayload } from "./data-gateway";

const DB_KEY = "mistake-manager::local-db";
const DB_VERSION = "1.0.0";

interface LocalDbData {
  version: string;
  problems: Problem[];
  chats: Array<ProblemChatPayload>;
  settings: AppSettings;
}

const inMemoryFallback: { value: LocalDbData | null } = { value: null };

function supportsLocalStorage() {
  return typeof window !== "undefined" && !!window.localStorage;
}

function makeDefaultDb(): LocalDbData {
  return {
    version: DB_VERSION,
    problems: deepClone(mockProblems),
    chats: [{ session: deepClone(mockChatSession), messages: deepClone(mockChatMessages) }],
    settings: deepClone(mockSettings),
  };
}

function loadDb(): LocalDbData {
  if (!supportsLocalStorage()) {
    inMemoryFallback.value = inMemoryFallback.value ?? makeDefaultDb();
    return inMemoryFallback.value;
  }
  const raw = window.localStorage.getItem(DB_KEY);
  if (!raw) {
    const initial = makeDefaultDb();
    window.localStorage.setItem(DB_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as LocalDbData;
    return parsed;
  } catch {
    const reset = makeDefaultDb();
    window.localStorage.setItem(DB_KEY, JSON.stringify(reset));
    return reset;
  }
}

function saveDb(db: LocalDbData) {
  if (!supportsLocalStorage()) {
    inMemoryFallback.value = db;
    return;
  }
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function filterProblems(problems: Problem[], filter?: ProblemFilter) {
  if (!filter) return problems;
  const keyword = filter.keyword?.trim().toLowerCase();
  const hasDateRange = !!filter.dateRange?.from || !!filter.dateRange?.to;
  return problems
    .filter((problem) => {
      if (keyword) {
        const hit =
          problem.title.toLowerCase().includes(keyword) ||
          problem.questionText.toLowerCase().includes(keyword) ||
          problem.notes.toLowerCase().includes(keyword) ||
          problem.tags.some((tag) => tag.toLowerCase().includes(keyword));
        if (!hit) return false;
      }
      if (filter.subjects?.length && !filter.subjects.includes(problem.subject)) {
        return false;
      }
      if (filter.status?.length && !filter.status.includes(problem.status)) {
        return false;
      }
      if (filter.tags?.length) {
        const hasTag = filter.tags.every((tag) => problem.tags.includes(tag));
        if (!hasTag) return false;
      }
      if (filter.errorReasons?.length && !filter.errorReasons.includes(problem.errorReason)) {
        return false;
      }
      if (filter.withImages && problem.imagePaths.length === 0) return false;
      if (filter.withAIExplanation && !problem.aiExplanation.trim()) return false;
      if (hasDateRange) {
        const created = parseISO(problem.createdAt);
        if (filter.dateRange?.from && created < parseISO(filter.dateRange.from)) return false;
        if (filter.dateRange?.to && created > parseISO(`${filter.dateRange.to}T23:59:59.999Z`))
          return false;
      }
      return true;
    })
    .sort((a, b) => {
      const sortBy = filter.sortBy ?? "updatedAt";
      const sortOrder = filter.sortOrder ?? "desc";
      const va = a[sortBy] || "";
      const vb = b[sortBy] || "";
      if (sortOrder === "asc") return va.localeCompare(vb);
      return vb.localeCompare(va);
    });
}

function buildStatistics(problems: Problem[]): StatisticsData {
  const bySubject = new Map<string, number>();
  const byStatus = new Map<string, number>();
  const byErrorReason = new Map<string, number>();
  const trend7dMap = new Map<string, number>();
  const trend30dMap = new Map<string, number>();
  const now = new Date();

  for (let i = 0; i < 7; i += 1) {
    const key = format(subDays(now, i), "yyyy-MM-dd");
    trend7dMap.set(key, 0);
  }
  for (let i = 0; i < 30; i += 1) {
    const key = format(subDays(now, i), "yyyy-MM-dd");
    trend30dMap.set(key, 0);
  }

  problems.forEach((problem) => {
    bySubject.set(problem.subject, (bySubject.get(problem.subject) ?? 0) + 1);
    byStatus.set(problem.status, (byStatus.get(problem.status) ?? 0) + 1);
    if (problem.errorReason) {
      byErrorReason.set(problem.errorReason, (byErrorReason.get(problem.errorReason) ?? 0) + 1);
    }
    const day = format(parseISO(problem.createdAt), "yyyy-MM-dd");
    if (trend7dMap.has(day)) trend7dMap.set(day, (trend7dMap.get(day) ?? 0) + 1);
    if (trend30dMap.has(day)) trend30dMap.set(day, (trend30dMap.get(day) ?? 0) + 1);
  });

  const trend7d = [...trend7dMap.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const trend30d = [...trend30dMap.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalProblems: problems.length,
    bySubject: [...bySubject.entries()].map(([subject, count]) => ({ subject, count })),
    byStatus: [...byStatus.entries()].map(([status, count]) => ({ status, count })),
    byErrorReason: [...byErrorReason.entries()].map(([reason, count]) => ({ reason, count })),
    trend7d,
    trend30d,
  };
}

export class LocalStorageDataGateway implements DataGateway {
  async init() {
    const db = loadDb();
    saveDb(db);
  }

  async listProblems(filter?: ProblemFilter) {
    const db = loadDb();
    return deepClone(filterProblems(db.problems, filter));
  }

  async getProblem(id: string) {
    const db = loadDb();
    const found = db.problems.find((problem) => problem.id === id);
    return found ? deepClone(found) : null;
  }

  async createProblem(draft: ProblemDraft) {
    const db = loadDb();
    const now = nowISO();
    const problem: Problem = {
      ...draft,
      id: createId("problem"),
      tags: uniqueStringList(draft.tags),
      imagePaths: uniqueStringList(draft.imagePaths),
      aiExplanation: draft.aiExplanation ?? "",
      createdAt: now,
      updatedAt: now,
      reviewedAt: undefined,
      reviewCount: 0,
    };
    db.problems.unshift(problem);
    saveDb(db);
    return deepClone(problem);
  }

  async updateProblem(id: string, draft: ProblemDraft) {
    const db = loadDb();
    const index = db.problems.findIndex((problem) => problem.id === id);
    if (index < 0) throw new Error("Problem not found");
    const existing = db.problems[index];
    const next: Problem = {
      ...existing,
      ...draft,
      tags: uniqueStringList(draft.tags),
      imagePaths: uniqueStringList(draft.imagePaths),
      aiExplanation: draft.aiExplanation ?? existing.aiExplanation,
      updatedAt: nowISO(),
    };
    db.problems[index] = next;
    saveDb(db);
    return deepClone(next);
  }

  async deleteProblem(id: string) {
    const db = loadDb();
    db.problems = db.problems.filter((problem) => problem.id !== id);
    db.chats = db.chats.filter((chat) => chat.session.problemId !== id);
    saveDb(db);
  }

  async batchDeleteProblems(ids: string[]) {
    const db = loadDb();
    const idSet = new Set(ids);
    db.problems = db.problems.filter((problem) => !idSet.has(problem.id));
    db.chats = db.chats.filter((chat) => !idSet.has(chat.session.problemId));
    saveDb(db);
  }

  async batchUpdateProblemStatus(ids: string[], status: ProblemStatus) {
    const db = loadDb();
    const idSet = new Set(ids);
    db.problems = db.problems.map((problem) =>
      idSet.has(problem.id)
        ? {
            ...problem,
            status,
            updatedAt: nowISO(),
          }
        : problem,
    );
    saveDb(db);
  }

  async incrementReview(problemId: string, nextStatus?: ProblemStatus) {
    const db = loadDb();
    const index = db.problems.findIndex((problem) => problem.id === problemId);
    if (index < 0) return null;
    const reviewedAt = nowISO();
    const current = db.problems[index];
    const next: Problem = {
      ...current,
      status: nextStatus ?? current.status,
      reviewCount: current.reviewCount + 1,
      reviewedAt,
      updatedAt: reviewedAt,
    };
    db.problems[index] = next;
    saveDb(db);
    return deepClone(next);
  }

  async getDashboardData(): Promise<DashboardData> {
    const db = loadDb();
    const stats = buildStatistics(db.problems);
    const todayDueCount = db.problems.filter(
      (problem) => problem.status === "待复习" || problem.status === "不懂" || problem.status === "没看",
    ).length;
    const recentProblems = [...db.problems]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
    return {
      totalProblems: db.problems.length,
      todayDueCount,
      recentProblems,
      bySubject: stats.bySubject,
      byStatus: stats.byStatus as Array<{ status: ProblemStatus; count: number }>,
    };
  }

  async getStatistics() {
    const db = loadDb();
    return buildStatistics(db.problems);
  }

  async listAllTags() {
    const db = loadDb();
    const tags = db.problems.flatMap((problem) => problem.tags);
    return uniqueStringList(tags);
  }

  async getProblemChat(problemId: string) {
    const db = loadDb();
    const found = db.chats.find((chat) => chat.session.problemId === problemId);
    if (!found) return null;
    return deepClone(found);
  }

  async appendChatMessage(problemId: string, role: ChatMessage["role"], content: string) {
    const db = loadDb();
    const now = nowISO();
    let payload = db.chats.find((chat) => chat.session.problemId === problemId);
    if (!payload) {
      payload = {
        session: {
          id: createId("chat_session"),
          problemId,
          createdAt: now,
          updatedAt: now,
        },
        messages: [],
      };
      db.chats.push(payload);
    }
    payload.session.updatedAt = now;
    payload.messages.push({
      id: createId("chat_msg"),
      sessionId: payload.session.id,
      role,
      content,
      createdAt: now,
    });
    saveDb(db);
    return deepClone(payload);
  }

  async getSettings() {
    const db = loadDb();
    return deepClone(db.settings ?? DEFAULT_APP_SETTINGS);
  }

  async saveSettings(settings: AppSettings) {
    const db = loadDb();
    db.settings = deepClone(settings);
    saveDb(db);
    return deepClone(db.settings);
  }

  async exportJsonData() {
    const db = loadDb();
    return {
      version: db.version ?? DB_VERSION,
      exportedAt: nowISO(),
      problems: deepClone(db.problems),
      chats: deepClone(db.chats),
      settings: deepClone(db.settings),
    };
  }

  async importJsonData(payload: ImportExportPayload) {
    const db: LocalDbData = {
      version: payload.version || DB_VERSION,
      problems: payload.problems ?? [],
      chats: payload.chats ?? [],
      settings: payload.settings ?? deepClone(DEFAULT_APP_SETTINGS),
    };
    saveDb(db);
  }

  async backupDatabase() {
    throw new Error("浏览器模式不支持 SQLite 备份，请在 Tauri 模式下使用。");
  }

  async restoreDatabase() {
    throw new Error("浏览器模式不支持 SQLite 恢复，请在 Tauri 模式下使用。");
  }

  async readFileAsBase64(path: string) {
    if (!supportsLocalStorage()) {
      throw new Error("当前运行环境不支持本地文件读取。");
    }
    const response = await fetch(path);
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("读取文件失败"));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(blob);
    });
    return dataUrl;
  }
}
