"use client";

import { useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, LayoutGrid, List, GitCompare, X, Sparkles, Code } from "lucide-react";
import Link from "next/link";
import { useCompareStore } from "@/store/compare-store";
import type { ViewMode } from "@/types";

interface CandidateFiltersProps {
  status?: string;
  search?: string;
  skill?: string;
  viewMode: ViewMode;
  onStatusChange: (status: string) => void;
  onSearchChange: (search: string) => void;
  onSkillChange?: (skill: string) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onBatchScore?: () => void;
  selectedCount?: number;
}

export function CandidateFilters({
  status,
  search,
  skill,
  viewMode,
  onStatusChange,
  onSearchChange,
  onSkillChange,
  onViewModeChange,
  onBatchScore,
  selectedCount = 0,
}: CandidateFiltersProps) {
  const { selectedIds, clearSelection } = useCompareStore();
  const [localSearch, setLocalSearch] = useState(search || "");
  const [localSkill, setLocalSkill] = useState(skill || "");

  const handleSearchChange = useCallback(
    (value: string) => {
      setLocalSearch(value);
      onSearchChange(value);
    },
    [onSearchChange]
  );

  const clearSearch = () => {
    setLocalSearch("");
    onSearchChange("");
  };

  const handleSkillChange = useCallback(
    (value: string) => {
      setLocalSkill(value);
      onSkillChange?.(value);
    },
    [onSkillChange]
  );

  const clearSkill = () => {
    setLocalSkill("");
    onSkillChange?.("");
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 items-center gap-2 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="搜索姓名、邮箱、城市..."
            value={localSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9 pr-9"
          />
          {localSearch && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="relative w-[160px]">
          <Code className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="筛选技能..."
            value={localSkill}
            onChange={(e) => handleSkillChange(e.target.value)}
            className="pl-9 pr-9"
          />
          {localSkill && (
            <button
              onClick={clearSkill}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Select value={status || "all"} onValueChange={onStatusChange}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="状态筛选" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部状态</SelectItem>
            <SelectItem value="pending">待筛选</SelectItem>
            <SelectItem value="screening">初筛通过</SelectItem>
            <SelectItem value="interviewing">面试中</SelectItem>
            <SelectItem value="hired">已录用</SelectItem>
            <SelectItem value="rejected">已淘汰</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        {selectedIds.length >= 2 && (
          <Link href="/compare">
            <Button variant="outline" size="sm" className="gap-1">
              <GitCompare className="h-4 w-4" />
              对比 ({selectedIds.length})
            </Button>
          </Link>
        )}
        {selectedIds.length > 0 && onBatchScore && (
          <Button variant="outline" size="sm" className="gap-1" onClick={onBatchScore}>
            <Sparkles className="h-4 w-4" />
            批量评分 ({selectedIds.length})
          </Button>
        )}
        {selectedIds.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearSelection}>
            取消选择
          </Button>
        )}
        <div className="flex rounded-md border">
          <Button
            variant={viewMode === "table" ? "secondary" : "ghost"}
            size="icon"
            className="h-9 w-9 rounded-r-none"
            onClick={() => onViewModeChange("table")}
            title="表格视图"
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "card" ? "secondary" : "ghost"}
            size="icon"
            className="h-9 w-9 rounded-l-none"
            onClick={() => onViewModeChange("card")}
            title="卡片视图"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
