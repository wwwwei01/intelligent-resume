import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Job, CreateJobInput, UpdateJobInput } from "@/types";

// ============================================================
// Query Hooks
// ============================================================

/** Fetch all jobs */
export function useJobs() {
  return useQuery({
    queryKey: ["jobs"],
    queryFn: async () => {
      const res = await fetch("/api/jobs");
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to fetch jobs" }));
        throw new Error(error.error || "Failed to fetch jobs");
      }
      return res.json() as Promise<Job[]>;
    },
  });
}

/** Fetch a single job by ID */
export function useJob(id: string) {
  return useQuery({
    queryKey: ["job", id],
    queryFn: async () => {
      const res = await fetch(`/api/jobs/${id}`);
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to fetch job" }));
        throw new Error(error.error || "Failed to fetch job");
      }
      return res.json() as Promise<Job>;
    },
    enabled: !!id,
  });
}

/** Fetch only active jobs */
export function useActiveJobs() {
  const { data: jobs, ...rest } = useJobs();
  return {
    ...rest,
    data: jobs?.filter((job) => job.isActive) ?? [],
  };
}

// ============================================================
// Mutation Hooks
// ============================================================

/** Create a new job */
export function useCreateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateJobInput) => {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to create job" }));
        throw new Error(error.error || "Failed to create job");
      }
      return res.json() as Promise<Job>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}

/** Update an existing job */
export function useUpdateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateJobInput }) => {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to update job" }));
        throw new Error(error.error || "Failed to update job");
      }
      return res.json() as Promise<Job>;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["job", variables.id] });
    },
  });
}

/** Delete a job by ID */
export function useDeleteJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to delete job" }));
        throw new Error(error.error || "Failed to delete job");
      }
      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}

/** Toggle a job's active status */
export function useToggleJobActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to toggle job status" }));
        throw new Error(error.error || "Failed to toggle job status");
      }
      return res.json() as Promise<Job>;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["job", variables.id] });
    },
  });
}
