import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isToday, parseISO, subDays } from "date-fns";
import type { Problem } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(value?: string) {
  if (!value) return "-";
  try {
    return format(parseISO(value), "yyyy-MM-dd HH:mm");
  } catch {
    return value;
  }
}

export function formatDateOnly(value?: string) {
  if (!value) return "-";
  try {
    return format(parseISO(value), "yyyy-MM-dd");
  } catch {
    return value;
  }
}

export function nowISO() {
  return new Date().toISOString();
}

export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function isProblemDueToday(problem: Problem, reviewReminderDays: number) {
  if (problem.status === "不懂" || problem.status === "待复习" || problem.status === "没看") {
    return true;
  }
  if (!problem.reviewedAt) return true;
  const reviewedDate = parseISO(problem.reviewedAt);
  if (isToday(reviewedDate)) return false;
  return reviewedDate <= subDays(new Date(), reviewReminderDays);
}

export function createId(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export function uniqueStringList(items: string[]) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

export function toDateInputValue(date = new Date()) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

