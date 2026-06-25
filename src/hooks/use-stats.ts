import { useQuery } from "@tanstack/react-query";

export interface DashboardStats {
  total: number;
  pending: number;
  screening: number;
  interviewing: number;
  hired: number;
  rejected: number;
  withScore: number;
  avgScore: number;
}

/** Fetch dashboard statistics from the dedicated stats endpoint */
export function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats");
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Failed to fetch stats" }));
        throw new Error(error.error || "Failed to fetch stats");
      }
      return res.json() as Promise<DashboardStats>;
    },
  });
}
