import { create } from "zustand";
import type { UploadItem, UploadStatus, UploadStoreState } from "@/types";

/**
 * Store for managing the file upload queue.
 * Tracks upload progress, status, and candidate IDs for each item.
 */
export const useUploadStore = create<UploadStoreState>((set, get) => ({
  queue: [],

  addToQueue: (files: File[]) => {
    const newItems: UploadItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      progress: 0,
      status: "pending" as UploadStatus,
    }));
    set((state) => ({ queue: [...state.queue, ...newItems] }));
  },

  updateProgress: (id: string, progress: number) => {
    set((state) => ({
      queue: state.queue.map((item) =>
        item.id === id ? { ...item, progress: Math.min(progress, 100) } : item
      ),
    }));
  },

  updateStatus: (id: string, status: UploadStatus, error?: string) => {
    set((state) => ({
      queue: state.queue.map((item) =>
        item.id === id
          ? { ...item, status, ...(error !== undefined ? { error } : {}) }
          : item
      ),
    }));
  },

  setCandidateId: (id: string, candidateId: string) => {
    set((state) => ({
      queue: state.queue.map((item) =>
        item.id === id ? { ...item, candidateId } : item
      ),
    }));
  },

  removeFromQueue: (id: string) => {
    set((state) => ({
      queue: state.queue.filter((item) => item.id !== id),
    }));
  },

  clearCompleted: () => {
    set((state) => ({
      queue: state.queue.filter((item) => item.status !== "completed"),
    }));
  },

  clearAll: () => {
    set({ queue: [] });
  },

  // Computed selectors
  getPendingCount: () => {
    return get().queue.filter((i) => i.status === "pending").length;
  },

  getCompletedCount: () => {
    return get().queue.filter((i) => i.status === "completed").length;
  },

  getErrorCount: () => {
    return get().queue.filter((i) => i.status === "error").length;
  },

  isUploading: () => {
    return get().queue.some(
      (i) => i.status === "uploading" || i.status === "parsing"
    );
  },
}));

// Selector hooks for optimized re-renders
export const useUploadQueue = () => useUploadStore((state) => state.queue);
export const useIsUploading = () =>
  useUploadStore((state) =>
    state.queue.some((i) => i.status === "uploading" || i.status === "parsing")
  );
export const useUploadProgress = () =>
  useUploadStore((state) => {
    const total = state.queue.length;
    if (total === 0) return 0;
    const sum = state.queue.reduce((acc, item) => acc + item.progress, 0);
    return Math.round(sum / total);
  });
