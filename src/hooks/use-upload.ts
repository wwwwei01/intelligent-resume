import { useUploadStore } from "@/store/upload-store";
import { useCallback } from "react";
import type { UploadResponse, ParseSSEEvent, UploadItem } from "@/types";
import { validateFile } from "@/lib/utils";

export function useUpload() {
  const {
    queue,
    addToQueue,
    updateProgress,
    updateStatus,
    setCandidateId,
    removeFromQueue,
    clearCompleted,
    clearAll,
  } = useUploadStore();

  const uploadFile = useCallback(
    async (itemId: string) => {
      const item = queue.find((i) => i.id === itemId);
      if (!item || item.status !== "pending") return;

      // Validate file before upload
      const validationError = validateFile(item.file);
      if (validationError) {
        updateStatus(itemId, "error", validationError.message);
        return;
      }

      updateStatus(itemId, "uploading");

      try {
        const formData = new FormData();
        formData.append("file", item.file);

        const xhr = new XMLHttpRequest();

        // Track upload progress
        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 80); // 0-80% for upload
            updateProgress(itemId, progress);
          }
        });

        const response = await new Promise<UploadResponse>((resolve, reject) => {
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(JSON.parse(xhr.responseText) as UploadResponse);
            } else {
              try {
                const errBody = JSON.parse(xhr.responseText) as { error?: string };
                reject(new Error(errBody.error || `Upload failed with status ${xhr.status}`));
              } catch {
                reject(new Error(`Upload failed with status ${xhr.status}`));
              }
            }
          };
          xhr.onerror = () => reject(new Error("Network error during upload"));
          xhr.open("POST", "/api/upload");
          xhr.send(formData);
        });

        setCandidateId(itemId, response.id);
        updateStatus(itemId, "parsing");
        updateProgress(itemId, 80);

        // Start SSE parsing with reconnect support
        await new Promise<void>((resolve, reject) => {
          let retryCount = 0;
          const maxRetries = 3;
          let eventSource: EventSource | null = null;
          let timeout: NodeJS.Timeout | null = null;

          const cleanup = () => {
            if (timeout) {
              clearTimeout(timeout);
              timeout = null;
            }
            if (eventSource) {
              eventSource.close();
              eventSource = null;
            }
          };

          const connect = () => {
            cleanup();
            eventSource = new EventSource(`/api/parse/${response.id}`);

            eventSource.onmessage = (event) => {
              try {
                const data = JSON.parse(event.data) as ParseSSEEvent;
                if (data.type === "progress") {
                  // Scale progress from 80-100% during parsing
                  const parseProgress = Math.min(80 + (data.progress / 100) * 20, 99);
                  updateProgress(itemId, Math.round(parseProgress));
                } else if (data.type === "error") {
                  updateStatus(itemId, "error", data.message);
                  cleanup();
                  reject(new Error(data.message));
                }
              } catch {
                // Ignore malformed SSE data
              }
            };

            eventSource.addEventListener("complete", () => {
              updateStatus(itemId, "completed");
              updateProgress(itemId, 100);
              cleanup();
              resolve();
            });

            eventSource.addEventListener("error", () => {
              if (retryCount < maxRetries) {
                retryCount++;
                updateStatus(itemId, "parsing");
                // Reconnect after a delay
                setTimeout(connect, 1000 * retryCount);
              } else {
                const errorMsg = "Connection lost during parsing";
                updateStatus(itemId, "error", errorMsg);
                cleanup();
                reject(new Error(errorMsg));
              }
            });

            // Timeout after 5 minutes
            timeout = setTimeout(() => {
              cleanup();
              const errorMsg = "Parsing timed out";
              updateStatus(itemId, "error", errorMsg);
              reject(new Error(errorMsg));
            }, 5 * 60 * 1000);
          };

          connect();
        });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Unknown upload error";
        updateStatus(itemId, "error", message);
      }
    },
    [queue, updateProgress, updateStatus, setCandidateId]
  );

  const uploadAll = useCallback(async () => {
    const pendingItems = queue.filter((item) => item.status === "pending");
    if (pendingItems.length === 0) return;

    // Upload 3 at a time
    const batchSize = 3;
    for (let i = 0; i < pendingItems.length; i += batchSize) {
      const batch = pendingItems.slice(i, i + batchSize);
      await Promise.allSettled(batch.map((item) => uploadFile(item.id)));
    }
  }, [queue, uploadFile]);

  const retryFile = useCallback(
    (itemId: string) => {
      const item = queue.find((i) => i.id === itemId);
      if (!item || item.status !== "error") return;
      updateStatus(itemId, "pending");
      updateProgress(itemId, 0);
    },
    [queue, updateStatus, updateProgress]
  );

  const pendingCount = queue.filter((i) => i.status === "pending").length;
  const uploadingCount = queue.filter(
    (i) => i.status === "uploading" || i.status === "parsing"
  ).length;
  const completedCount = queue.filter((i) => i.status === "completed").length;
  const errorCount = queue.filter((i) => i.status === "error").length;

  return {
    queue,
    addToQueue,
    uploadFile,
    uploadAll,
    retryFile,
    removeFromQueue,
    clearCompleted,
    clearAll,
    pendingCount,
    uploadingCount,
    completedCount,
    errorCount,
    isUploading: uploadingCount > 0,
  };
}
