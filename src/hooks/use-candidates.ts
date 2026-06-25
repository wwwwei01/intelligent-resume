import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CandidateFilters,
  PaginatedResponse,
  CandidateWithRelations,
  CandidateStatus,
  UpdateCandidateBasicInfo,
  UpdateStatusRequest,
} from "@/types";

// ============================================================
// Query Hooks
// ============================================================

/** Fetch paginated candidate list with filters */
export function useCandidates(filters: CandidateFilters = {}) {
  const {
    status,
    search,
    sort = "createdAt",
    order = "desc",
    page = 1,
    limit = 20,
    skill,
  } = filters;

  return useQuery({
    queryKey: ["candidates", { status, search, sort, order, page, limit, skill }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status && status !== "all") params.set("status", status);
      if (search) params.set("search", search);
      if (skill) params.set("skill", skill);
      params.set("sort", sort);
      params.set("order", order);
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await fetch(`/api/candidates?${params.toString()}`);
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to fetch candidates" }));
        throw new Error(error.error || "Failed to fetch candidates");
      }
      return res.json() as Promise<PaginatedResponse<CandidateWithRelations>>;
    },
  });
}

/** Fetch a single candidate by ID with full relations */
export function useCandidate(id: string) {
  return useQuery({
    queryKey: ["candidate", id],
    queryFn: async () => {
      const res = await fetch(`/api/candidates/${id}`);
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to fetch candidate" }));
        throw new Error(error.error || "Failed to fetch candidate");
      }
      return res.json() as Promise<CandidateWithRelations>;
    },
    enabled: !!id,
  });
}

/** Fetch multiple candidates by IDs (for comparison) */
export function useCompareCandidates(ids: string[]) {
  return useQuery({
    queryKey: ["compare", ids],
    queryFn: async () => {
      const res = await fetch("/api/candidates/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to compare candidates" }));
        throw new Error(error.error || "Failed to compare candidates");
      }
      return res.json() as Promise<CandidateWithRelations[]>;
    },
    enabled: ids.length >= 2,
  });
}

// ============================================================
// Mutation Hooks
// ============================================================

/** Update a candidate's pipeline status */
export function useUpdateCandidateStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: CandidateStatus }) => {
      const res = await fetch(`/api/candidates/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status } satisfies UpdateStatusRequest),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to update status" }));
        throw new Error(error.error || "Failed to update status");
      }
      return res.json() as Promise<{ id: string; status: CandidateStatus }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
    },
  });
}

/** Update candidate basic info (name, email, phone, city) */
export function useUpdateCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateCandidateBasicInfo }) => {
      const res = await fetch(`/api/candidates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to update candidate" }));
        throw new Error(error.error || "Failed to update candidate");
      }
      return res.json() as Promise<CandidateWithRelations>;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
      queryClient.invalidateQueries({ queryKey: ["candidate", variables.id] });
    },
  });
}

/** Delete a candidate by ID */
export function useDeleteCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/candidates/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to delete candidate" }));
        throw new Error(error.error || "Failed to delete candidate");
      }
      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
    },
  });
}
