import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CandidateStatus, ScoreLevel } from "@/types";

// ============================================================
// Styling Utilities
// ============================================================

/** Merge Tailwind classes with clsx */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ============================================================
// Formatting Utilities
// ============================================================

/** Format bytes into human-readable file size */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

/** Format a date to localized date string (YYYY/MM/DD) */
export function formatDate(date: Date | string | number): string {
  const d = new Date(date);
  return d.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/** Format a date to localized datetime string */
export function formatDateTime(date: Date | string | number): string {
  const d = new Date(date);
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Format a date as relative time (e.g., "3 minutes ago", "just now") */
export function formatRelativeTime(date: Date | string | number): string {
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = now - d;

  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;

  const years = Math.floor(months / 12);
  return `${years} year${years > 1 ? "s" : ""} ago`;
}

/** Format a date range as a human-readable string */
export function formatDateRange(
  startDate: string,
  endDate: string
): string {
  const start = startDate || "unknown";
  const end = endDate || "present";
  return `${start} - ${end}`;
}

// ============================================================
// Status Helpers
// ============================================================

/** Map candidate status to display label */
export function getStatusLabel(status: CandidateStatus | string): string {
  const labels: Record<string, string> = {
    pending: "待筛选",
    screening: "初筛通过",
    interviewing: "面试中",
    hired: "已录用",
    rejected: "已淘汰",
  };
  return labels[status] || status;
}

/** Map candidate status to Tailwind color classes */
export function getStatusColor(status: CandidateStatus | string): string {
  const colors: Record<string, string> = {
    pending:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    screening:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    interviewing:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
    hired:
      "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    rejected:
      "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  };
  return (
    colors[status] ||
    "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
  );
}

/** All valid candidate statuses in pipeline order */
export const CANDIDATE_STATUSES: CandidateStatus[] = [
  "pending",
  "screening",
  "interviewing",
  "hired",
  "rejected",
];

/** Get the next valid status transitions from current status */
export function getValidTransitions(
  current: CandidateStatus
): CandidateStatus[] {
  const transitions: Record<CandidateStatus, CandidateStatus[]> = {
    pending: ["screening", "rejected"],
    screening: ["interviewing", "rejected"],
    interviewing: ["hired", "rejected"],
    hired: [],
    rejected: ["pending"],
  };
  return transitions[current] || [];
}

// ============================================================
// Score Helpers
// ============================================================

/** Derive score level from numeric score */
export function getScoreLevel(score: number): ScoreLevel {
  if (score >= 90) return "excellent";
  if (score >= 70) return "good";
  if (score >= 50) return "average";
  if (score >= 30) return "below_average";
  return "poor";
}

/** Map score level to display label */
export function getScoreLevelLabel(level: ScoreLevel): string {
  const labels: Record<ScoreLevel, string> = {
    excellent: "Excellent",
    good: "Good",
    average: "Average",
    below_average: "Below Average",
    poor: "Poor",
  };
  return labels[level];
}

/** Get Tailwind text color class based on score value */
export function getScoreColor(score: number): string {
  if (score >= 90) return "text-green-600 dark:text-green-400";
  if (score >= 70) return "text-blue-600 dark:text-blue-400";
  if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
  if (score >= 30) return "text-orange-600 dark:text-orange-400";
  return "text-red-600 dark:text-red-400";
}

/** Get Tailwind background color class based on score value */
export function getScoreBgColor(score: number): string {
  if (score >= 90) return "bg-green-100 dark:bg-green-900/30";
  if (score >= 70) return "bg-blue-100 dark:bg-blue-900/30";
  if (score >= 50) return "bg-yellow-100 dark:bg-yellow-900/30";
  if (score >= 30) return "bg-orange-100 dark:bg-orange-900/30";
  return "bg-red-100 dark:bg-red-900/30";
}

/** Get color hex for chart fills based on score value */
export function getScoreHexColor(score: number): string {
  if (score >= 90) return "#22c55e";
  if (score >= 70) return "#3b82f6";
  if (score >= 50) return "#eab308";
  if (score >= 30) return "#f97316";
  return "#ef4444";
}

// ============================================================
// Type Guards
// ============================================================

/** Check if a value is not null and not undefined */
export function isNonNullable<T>(value: T): value is NonNullable<T> {
  return value !== null && value !== undefined;
}

/** Check if a string is a valid UUID */
export function isUUID(str: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    str
  );
}

/** Check if a value is a valid candidate status */
export function isCandidateStatus(value: string): value is CandidateStatus {
  return [
    "pending",
    "screening",
    "interviewing",
    "hired",
    "rejected",
  ].includes(value);
}

// ============================================================
// Data Parsing Utilities
// ============================================================

/** Safely parse a JSON string into a string array */
export function parseJsonArray(jsonStr: string | null | undefined): string[] {
  if (!jsonStr) return [];
  try {
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
    return [];
  } catch {
    return [];
  }
}

/** Extract all skill tags from a candidate's skills array */
export function extractSkills(
  skills: Array<{ skills: string }> | undefined
): string[] {
  if (!skills || skills.length === 0) return [];
  return skills.flatMap((s) => parseJsonArray(s.skills));
}

/** Parse tech stack from JSON string, with fallback */
export function parseTechStack(techStack: string | null | undefined): string[] {
  return parseJsonArray(techStack);
}

// ============================================================
// File Validation
// ============================================================

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_FILE_TYPES = ["application/pdf"];

export interface FileValidationError {
  code: "INVALID_TYPE" | "FILE_TOO_LARGE" | "EMPTY_FILE";
  message: string;
}

/** Validate a file for upload. Returns null if valid, error object otherwise. */
export function validateFile(file: File): FileValidationError | null {
  if (file.size === 0) {
    return { code: "EMPTY_FILE", message: "File is empty" };
  }
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return {
      code: "INVALID_TYPE",
      message: "Only PDF files are allowed",
    };
  }
  if (file.size > MAX_FILE_SIZE) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File size must be less than ${formatFileSize(MAX_FILE_SIZE)}`,
    };
  }
  return null;
}

/** Check if a file is a valid PDF */
export function isPdfFile(file: File): boolean {
  return file.type === "application/pdf";
}

// ============================================================
// Functional Utilities
// ============================================================

interface DebouncedFn<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  cancel: () => void;
  flush: () => void;
}

/** Create a debounced version of a function with cancel/flush support */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): DebouncedFn<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;

  const debounced = (...args: Parameters<T>) => {
    lastArgs = args;
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      timeoutId = null;
      if (lastArgs) {
        fn(...lastArgs);
        lastArgs = null;
      }
    }, delay);
  };

  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    lastArgs = null;
  };

  debounced.flush = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (lastArgs) {
      fn(...lastArgs);
      lastArgs = null;
    }
  };

  return debounced;
}

/** Clamp a number between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Generate a short random ID (non-crypto, for UI keys) */
export function generateId(length: number = 8): string {
  return Math.random()
    .toString(36)
    .substring(2, 2 + length);
}

/** Sleep for a given number of milliseconds */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Group an array by a key function */
export function groupBy<T, K extends string | number>(
  items: T[],
  keyFn: (item: T) => K
): Record<K, T[]> {
  return items.reduce(
    (acc, item) => {
      const key = keyFn(item);
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(item);
      return acc;
    },
    {} as Record<K, T[]>
  );
}

/** Remove duplicate values from an array */
export function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

/** Remove duplicate values from an array by a key function */
export function uniqueBy<T>(arr: T[], keyFn: (item: T) => string): T[] {
  const seen = new Set<string>();
  return arr.filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Truncate a string to a maximum length with ellipsis */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}

/** Capitalize the first letter of a string */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}
