"use client";

import { useState, useCallback } from "react";
import { useCandidates } from "@/hooks/use-candidates";
import { useJobs } from "@/hooks/use-jobs";
import { useCompareStore } from "@/store/compare-store";
import { CandidateTable } from "@/components/candidates/candidate-table";
import { CandidateCard } from "@/components/candidates/candidate-card";
import { CandidateFilters } from "@/components/candidates/candidate-filters";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonCard, SkeletonTable } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Users,
  FileText,
  Sparkles,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import type { ViewMode } from "@/types";

export default function CandidatesPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [skill, setSkill] = useState<string>("");
  const [sort, setSort] = useState<import("@/types").CandidateSortField>("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const limit = 20;

  // Batch scoring state
  const [isBatchDialogOpen, setIsBatchDialogOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [isBatchScoring, setIsBatchScoring] = useState(false);
  const [batchProgress, setBatchProgress] = useState("");
  const { selectedIds, clearSelection } = useCompareStore();
  const { data: jobs } = useJobs();
  const queryClient = useQueryClient();

  const { data, isLoading } = useCandidates({
    status: status === "all" ? undefined : status,
    search: search || undefined,
    skill: skill || undefined,
    sort,
    order,
    page,
    limit,
  });

  const handleSort = (field: string) => {
    if (sort === field) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setSort(field as import("@/types").CandidateSortField);
      setOrder("desc");
    }
    setPage(1);
  };

  const handleBatchScore = async () => {
    if (!selectedJobId) {
      toast.error("请选择岗位");
      return;
    }
    if (selectedIds.length === 0) {
      toast.error("请先选择候选人");
      return;
    }

    setIsBatchScoring(true);
    setBatchProgress(`正在对 ${selectedIds.length} 位候选人进行评分...`);

    try {
      const response = await fetch("/api/score/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateIds: selectedIds,
          jobId: selectedJobId,
        }),
      });

      if (!response.ok) {
        throw new Error("Batch scoring failed");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === "progress") {
                setBatchProgress(data.message || "评分中...");
              } else if (data.type === "complete") {
                const { summary } = data;
                toast.success(
                  `批量评分完成：${summary.success} 成功，${summary.error} 失败`
                );
              }
            } catch {}
          }
        }
      }

      // Refresh data
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
      clearSelection();
      setIsBatchDialogOpen(false);
    } catch (error: any) {
      toast.error(error.message || "批量评分失败");
    } finally {
      setIsBatchScoring(false);
      setBatchProgress("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">候选人管理</h2>
        <p className="text-muted-foreground mt-1">
          管理和筛选候选人，支持多种视图和筛选条件
        </p>
      </div>

      <CandidateFilters
        status={status}
        search={search}
        skill={skill}
        viewMode={viewMode}
        onStatusChange={(s) => {
          setStatus(s);
          setPage(1);
        }}
        onSearchChange={(s) => {
          setSearch(s);
          setPage(1);
        }}
        onSkillChange={(s) => {
          setSkill(s);
          setPage(1);
        }}
        onViewModeChange={setViewMode}
        onBatchScore={() => setIsBatchDialogOpen(true)}
        selectedCount={selectedIds.length}
      />

      {isLoading ? (
        <div className="space-y-3">
          {viewMode === "table" ? (
            <SkeletonTable rows={8} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Users className="h-16 w-16 mb-4 opacity-30" />
          <p className="text-lg font-medium">暂无候选人数据</p>
          <p className="text-sm mt-1">
            {search || status !== "all"
              ? "没有符合条件的候选人，请调整筛选条件"
              : "请先上传简历开始使用"}
          </p>
          {!search && status === "all" && (
            <Link href="/upload">
              <Button variant="link" className="mt-4 gap-2">
                <FileText className="h-4 w-4" />
                上传简历
              </Button>
            </Link>
          )}
        </div>
      ) : viewMode === "table" ? (
        <CandidateTable
          candidates={data?.data || []}
          sort={sort}
          order={order}
          onSort={handleSort}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 stagger-in">
          {data?.data.map((candidate) => (
            <CandidateCard key={candidate.id} candidate={candidate} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            共 <span className="font-medium">{data.total}</span> 条记录，第{" "}
            <span className="font-medium">{data.page}</span> /{" "}
            <span className="font-medium">{data.totalPages}</span> 页
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPage(1)}
              disabled={page === 1}
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-1">
              {(() => {
                const totalPages = data.totalPages;
                const currentPage = page;
                const maxVisible = 5;

                let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
                let endPage = startPage + maxVisible - 1;

                if (endPage > totalPages) {
                  endPage = totalPages;
                  startPage = Math.max(1, endPage - maxVisible + 1);
                }

                return Array.from(
                  { length: endPage - startPage + 1 },
                  (_, i) => {
                    const pageNum = startPage + i;
                    return (
                      <Button
                        key={pageNum}
                        variant={pageNum === currentPage ? "default" : "outline"}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  }
                );
              })()}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPage(page + 1)}
              disabled={page === data.totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPage(data.totalPages)}
              disabled={page === data.totalPages}
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Batch Scoring Dialog */}
      <Dialog open={isBatchDialogOpen} onOpenChange={setIsBatchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>批量评分</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              将对选中的 <span className="font-medium">{selectedIds.length}</span> 位候选人进行 AI 评分
            </p>
            <div>
              <label className="text-sm font-medium">选择岗位</label>
              <select
                className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
              >
                <option value="">请选择岗位</option>
                {jobs?.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </div>
            {isBatchScoring && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {batchProgress}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsBatchDialogOpen(false)}
                disabled={isBatchScoring}
              >
                取消
              </Button>
              <Button
                onClick={handleBatchScore}
                disabled={isBatchScoring || !selectedJobId}
              >
                {isBatchScoring ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    评分中...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    开始评分
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
