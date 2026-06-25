"use client";

import { memo } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  cn,
  getStatusLabel,
  getStatusColor,
  getScoreColor,
  formatDate,
  parseJsonArray,
} from "@/lib/utils";
import { Eye, ChevronUp, ChevronDown, ArrowUpDown } from "lucide-react";
import { useCompareStore } from "@/store/compare-store";
import type { CandidateWithRelations, CandidateSortField } from "@/types";

interface CandidateTableProps {
  candidates: CandidateWithRelations[];
  sort?: string;
  order?: "asc" | "desc";
  onSort?: (field: string) => void;
}

function SortIcon({ field, sort, order }: { field: string; sort?: string; order?: "asc" | "desc" }) {
  if (sort !== field)
    return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/50" />;
  return order === "asc" ? (
    <ChevronUp className="h-4 w-4 text-primary" />
  ) : (
    <ChevronDown className="h-4 w-4 text-primary" />
  );
}

export const CandidateTable = memo(function CandidateTable({
  candidates,
  sort,
  order,
  onSort,
}: CandidateTableProps) {
  const { toggleSelect, isSelected, canAdd } = useCompareStore();

  const getLatestScore = (candidate: CandidateWithRelations) => {
    if (!candidate.scores || candidate.scores.length === 0) return null;
    return candidate.scores[0];
  };

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-12">
              <span className="sr-only">选择</span>
            </TableHead>
            <TableHead className="font-semibold">姓名</TableHead>
            <TableHead className="font-semibold">邮箱</TableHead>
            <TableHead className="font-semibold">城市</TableHead>
            <TableHead className="font-semibold">状态</TableHead>
            <TableHead className="font-semibold">技能标签</TableHead>
            <TableHead
              className="cursor-pointer font-semibold hover:text-foreground transition-colors"
              onClick={() => onSort?.("overallScore")}
            >
              <div className="flex items-center gap-1">
                评分
                <SortIcon field="overallScore" sort={sort} order={order} />
              </div>
            </TableHead>
            <TableHead
              className="cursor-pointer font-semibold hover:text-foreground transition-colors"
              onClick={() => onSort?.("createdAt")}
            >
              <div className="flex items-center gap-1">
                上传时间
                <SortIcon field="createdAt" sort={sort} order={order} />
              </div>
            </TableHead>
            <TableHead className="w-20 font-semibold">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {candidates.map((candidate, index) => {
            const score = getLatestScore(candidate);
            const selected = isSelected(candidate.id);
            return (
              <TableRow
                key={candidate.id}
                className={cn(
                  "transition-colors hover:bg-muted/50",
                  selected && "bg-primary/5"
                )}
                style={{
                  animation: `fade-in-up 0.2s ease-out ${index * 30}ms both`,
                }}
              >
                <TableCell>
                  <Checkbox
                    checked={selected}
                    onCheckedChange={() => toggleSelect(candidate.id)}
                    disabled={!selected && !canAdd()}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <Link
                    href={`/candidates/${candidate.id}`}
                    className="hover:text-primary transition-colors"
                  >
                    {candidate.name || "未解析"}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground max-w-[200px] truncate">
                  {candidate.email || "-"}
                </TableCell>
                <TableCell>{candidate.city || "-"}</TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-xs",
                      getStatusColor(candidate.status || "pending")
                    )}
                  >
                    {getStatusLabel(candidate.status || "pending")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                    {(() => {
                      const allSkills = candidate.skills?.flatMap((s) => parseJsonArray(s.skills || "[]")) || [];
                      return (
                        <>
                          {allSkills.slice(0, 3).map((skill, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                          {allSkills.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{allSkills.length - 3}
                            </Badge>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </TableCell>
                <TableCell>
                  {score ? (
                    <span
                      className={cn(
                        "font-bold text-lg",
                        getScoreColor(score.overallScore || 0)
                      )}
                    >
                      {Math.round(score.overallScore || 0)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-sm">-</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {candidate.createdAt
                    ? formatDate(candidate.createdAt)
                    : "-"}
                </TableCell>
                <TableCell>
                  <Link href={`/candidates/${candidate.id}`}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:bg-primary/10"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
});
