// ============================================================
// Core Enums & Literal Unions
// ============================================================

/** Candidate status in the recruitment pipeline */
export type CandidateStatus = "pending" | "screening" | "interviewing" | "hired" | "rejected";

/** Upload item lifecycle status */
export type UploadStatus = "pending" | "uploading" | "parsing" | "completed" | "error";

/** View mode for candidate list */
export type ViewMode = "table" | "card";

/** Sort direction */
export type SortOrder = "asc" | "desc";

/** Sortable field names for candidate list */
export type CandidateSortField = "createdAt" | "updatedAt" | "name" | "overallScore";

/** Score rating level derived from numeric score */
export type ScoreLevel = "excellent" | "good" | "average" | "below_average" | "poor";

/** Theme mode */
export type ThemeMode = "light" | "dark" | "system";

// ============================================================
// Database Entity Types (aligned with Drizzle schema)
// ============================================================

export interface Education {
  id: string;
  candidateId: string;
  school: string;
  major: string;
  degree: string;
  graduationDate: string;
  order: number;
}

export interface Experience {
  id: string;
  candidateId: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
  order: number;
}

export interface Project {
  id: string;
  candidateId: string;
  name: string;
  /** JSON-encoded string array of tech stack items */
  techStack: string;
  role: string;
  highlights: string;
  order: number;
}

export interface Skill {
  id: string;
  candidateId: string;
  /** JSON-encoded string array of skill tags */
  skills: string;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  /** JSON-encoded string array */
  requiredSkills: string;
  /** JSON-encoded string array */
  preferredSkills: string;
  isActive: boolean;
  createdAt: Date;
}

export interface Score {
  id: string;
  candidateId: string;
  jobId: string;
  overallScore: number;
  skillMatch: number;
  experienceMatch: number;
  educationMatch: number;
  aiComment: string;
  createdAt: Date;
}

export interface ScoreWithJob extends Score {
  job: Job;
}

export interface CandidateWithRelations {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  status: CandidateStatus;
  pdfPath: string;
  rawText: string;
  createdAt: Date;
  updatedAt: Date;
  educations: Education[];
  experiences: Experience[];
  projects: Project[];
  skills: Skill[];
  scores: ScoreWithJob[];
}

// ============================================================
// Input / Insert Types (for creating new records)
// ============================================================

export interface CreateCandidateInput {
  name?: string;
  pdfPath?: string;
  rawText?: string;
  status?: CandidateStatus;
}

export interface CreateJobInput {
  title: string;
  description?: string;
  requiredSkills?: string;
  preferredSkills?: string;
  isActive?: boolean;
}

export interface UpdateJobInput {
  title?: string;
  description?: string;
  requiredSkills?: string;
  preferredSkills?: string;
  isActive?: boolean;
}

export interface UpdateCandidateBasicInfo {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
}

export interface InsertEducationInput {
  candidateId: string;
  school: string;
  major: string;
  degree: string;
  graduationDate: string;
  order?: number;
}

export interface InsertExperienceInput {
  candidateId: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
  order?: number;
}

export interface InsertProjectInput {
  candidateId: string;
  name: string;
  techStack: string[];
  role: string;
  highlights: string;
  order?: number;
}

export interface InsertScoreInput {
  candidateId: string;
  jobId: string;
  overallScore: number;
  skillMatch: number;
  experienceMatch: number;
  educationMatch: number;
  aiComment: string;
}

// ============================================================
// Upload Types
// ============================================================

export interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: UploadStatus;
  error?: string;
  candidateId?: string;
}

export interface UploadResponse {
  id: string;
  filename: string;
  path: string;
  textLength: number;
}

// ============================================================
// SSE Event Types
// ============================================================

/** Progress event during parsing */
export interface SSEProgressEvent {
  type: "progress";
  progress: number;
  message: string;
}

/** Error event during any SSE stream */
export interface SSEErrorEvent {
  type: "error";
  message: string;
}

/** Completion event */
export interface SSECompleteEvent {
  type: "complete";
  message: string;
}

/** Score result event (from single scoring) */
export interface SSEScoreEvent {
  type: "score";
  data: ScoreDimensionData;
}

/** AI text delta event (streaming comment) */
export interface SSETextEvent {
  type: "text";
  text: string;
}

/** Batch scoring start event */
export interface SSEBatchStartEvent {
  type: "start";
  total: number;
}

/** Batch scoring progress event */
export interface SSEBatchProgressEvent {
  type: "progress";
  current: number;
  total: number;
  candidateId: string;
  message: string;
}

/** Batch scoring result for a single candidate */
export interface SSEBatchScoredEvent {
  type: "scored";
  candidateId: string;
  index: number;
  data: ScoreDimensionData;
}

/** Batch scoring completion event */
export interface SSEBatchCompleteEvent {
  type: "complete";
  results: Array<{ candidateId: string; status: "success" | "error"; error?: string }>;
  summary: {
    total: number;
    success: number;
    error: number;
  };
}

/** Union of all SSE events for parsing */
export type ParseSSEEvent = SSEProgressEvent | SSEErrorEvent | SSECompleteEvent;

/** Union of all SSE events for scoring */
export type ScoreSSEEvent =
  | SSEProgressEvent
  | SSEErrorEvent
  | SSECompleteEvent
  | SSEScoreEvent
  | SSETextEvent;

/** Union of all SSE events for batch scoring */
export type BatchScoreSSEEvent =
  | SSEBatchStartEvent
  | SSEBatchProgressEvent
  | SSEBatchScoredEvent
  | SSEBatchCompleteEvent
  | SSEErrorEvent;

// ============================================================
// API Request / Response Types
// ============================================================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CandidateFilters {
  status?: string;
  search?: string;
  sort?: CandidateSortField;
  order?: SortOrder;
  page?: number;
  limit?: number;
  skill?: string;
}

export interface CompareRequest {
  ids: string[];
}

export interface BatchScoreRequest {
  candidateIds: string[];
  jobId: string;
}

export interface ScoreRequest {
  candidateId: string;
  jobId: string;
}

export interface UpdateStatusRequest {
  status: CandidateStatus;
}

export interface ApiError {
  error: string;
}

// ============================================================
// Chart / Visualization Data Types
// ============================================================

/** Dimension scores used by radar/bar charts */
export interface ScoreDimensionData {
  skillMatch: number;
  experienceMatch: number;
  educationMatch: number;
  overallScore?: number;
}

/** Radar chart data point */
export interface RadarDataPoint {
  dimension: string;
  score: number;
  fullMark: number;
}

/** Bar chart data point */
export interface BarDataPoint {
  name: string;
  score: number;
  fill: string;
}

// ============================================================
// Keyboard Shortcut Types
// ============================================================

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description: string;
}

export interface ShortcutHint {
  keys: string[];
  description: string;
}

// ============================================================
// Store State Types
// ============================================================

export interface UploadStoreState {
  queue: UploadItem[];
  addToQueue: (files: File[]) => void;
  updateProgress: (id: string, progress: number) => void;
  updateStatus: (id: string, status: UploadStatus, error?: string) => void;
  setCandidateId: (id: string, candidateId: string) => void;
  removeFromQueue: (id: string) => void;
  clearCompleted: () => void;
  clearAll: () => void;
  getPendingCount: () => number;
  getCompletedCount: () => number;
  getErrorCount: () => number;
  isUploading: () => boolean;
}

export interface CompareStoreState {
  selectedIds: string[];
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  isSelected: (id: string) => boolean;
  canAdd: () => boolean;
  getSelectedCount: () => number;
}

export interface ThemeStoreState {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

// ============================================================
// Utility Type Helpers
// ============================================================

/** Make specific keys required */
export type WithRequired<T, K extends keyof T> = T & Required<Pick<T, K>>;

/** Make all nullable fields non-nullable with defaults */
export type NonNullableFields<T> = {
  [P in keyof T]: NonNullable<T[P]>;
};

/** Extract the element type from an array */
export type ArrayElement<A> = A extends readonly (infer T)[] ? T : never;

/** Omit keys by value type */
export type OmitByValue<T, ValueType> = {
  [K in keyof T as T[K] extends ValueType ? never : K]: T[K];
};

/** Pick keys by value type */
export type PickByValue<T, ValueType> = {
  [K in keyof T as T[K] extends ValueType ? K : never]: T[K];
};
