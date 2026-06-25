"use client";

import { useCompareStore } from "@/store/compare-store";
import { useCompareCandidates } from "@/hooks/use-candidates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getStatusLabel,
  getStatusColor,
  getScoreColor,
  parseJsonArray,
} from "@/lib/utils";
import { ScoreRadarChart } from "@/components/charts/radar-chart";
import {
  GitCompare,
  ArrowLeft,
  Trophy,
  X,
  BarChart3,
  Table2,
  User,
} from "lucide-react";
import Link from "next/link";
import type { CandidateWithRelations, ScoreDimensionData } from "@/types";

export default function ComparePage() {
  const { selectedIds, clearSelection, toggleSelect } = useCompareStore();
  const { data: candidates, isLoading } = useCompareCandidates(selectedIds);

  if (selectedIds.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground animate-fade-in-up">
        <GitCompare className="h-16 w-16 mb-4 opacity-30" />
        <p className="text-lg font-medium">请选择至少 2 位候选人进行对比</p>
        <p className="text-sm mt-1">在候选人列表中勾选候选人后返回此页面</p>
        <Link href="/candidates">
          <Button variant="link" className="mt-4 gap-2">
            <ArrowLeft className="h-4 w-4" />
            返回候选人列表
          </Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-[400px]" />
      </div>
    );
  }

  if (!candidates || candidates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-lg">候选人数据加载失败</p>
      </div>
    );
  }

  // Get best scores for highlighting
  const getBestScore = (field: keyof ScoreDimensionData) => {
    const scores = candidates.map((c: CandidateWithRelations) => {
      const score = c.scores?.[0];
      if (!score) return 0;
      return (score[field] as number) || 0;
    });
    return Math.max(...scores);
  };

  const dimensions = [
    { key: "skillMatch" as keyof ScoreDimensionData, label: "技能匹配度" },
    { key: "experienceMatch" as keyof ScoreDimensionData, label: "经验相关性" },
    { key: "educationMatch" as keyof ScoreDimensionData, label: "教育背景契合度" },
    { key: "overallScore" as keyof ScoreDimensionData, label: "综合评分" },
  ];

  // Chart colors for each candidate
  const chartColors = [
    { stroke: "hsl(221, 83%, 53%)", fill: "hsl(221, 83%, 53%)" },
    { stroke: "hsl(142, 71%, 45%)", fill: "hsl(142, 71%, 45%)" },
    { stroke: "hsl(262, 83%, 58%)", fill: "hsl(262, 83%, 58%)" },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">候选人对比</h2>
          <p className="text-muted-foreground mt-1">
            对比 {candidates.length} 位候选人的各维度评分
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/candidates">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回列表
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={clearSelection}>
            清除选择
          </Button>
        </div>
      </div>

      {/* Candidate avatars */}
      <div className="flex items-center gap-4 flex-wrap">
        {candidates.map((candidate: CandidateWithRelations, index: number) => (
          <div
            key={candidate.id}
            className="flex items-center gap-3 rounded-lg border p-3"
            style={{
              borderLeftColor: chartColors[index]?.stroke,
              borderLeftWidth: "3px",
            }}
          >
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-medium text-primary">
                {(candidate.name || "?")[0]}
              </span>
            </div>
            <div>
              <p className="font-medium">{candidate.name || "未解析"}</p>
              <Badge
                variant="secondary"
                className={`text-xs ${getStatusColor(candidate.status || "pending")}`}
              >
                {getStatusLabel(candidate.status || "pending")}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 ml-2"
              onClick={() => toggleSelect(candidate.id)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>

      <Tabs defaultValue="table" className="w-full">
        <TabsList>
          <TabsTrigger value="table" className="gap-2">
            <Table2 className="h-4 w-4" />
            表格对比
          </TabsTrigger>
          <TabsTrigger value="chart" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            图表对比
          </TabsTrigger>
        </TabsList>

        <TabsContent value="table" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[160px] font-semibold">
                      对比维度
                    </TableHead>
                    {candidates.map((candidate: CandidateWithRelations) => (
                      <TableHead key={candidate.id} className="text-center font-semibold">
                        {candidate.name || "未解析"}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Basic Info */}
                  <TableRow>
                    <TableCell className="font-medium text-muted-foreground">
                      邮箱
                    </TableCell>
                    {candidates.map((candidate: CandidateWithRelations) => (
                      <TableCell
                        key={candidate.id}
                        className="text-center text-sm"
                      >
                        {candidate.email || "-"}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium text-muted-foreground">
                      城市
                    </TableCell>
                    {candidates.map((candidate: CandidateWithRelations) => (
                      <TableCell
                        key={candidate.id}
                        className="text-center text-sm"
                      >
                        {candidate.city || "-"}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium text-muted-foreground">
                      技能
                    </TableCell>
                    {candidates.map((candidate: CandidateWithRelations) => {
                      const skills =
                        candidate.skills?.flatMap((s) =>
                          parseJsonArray(s.skills || "[]")
                        ) || [];
                      return (
                        <TableCell key={candidate.id}>
                          <div className="flex flex-wrap justify-center gap-1">
                            {skills
                              .slice(0, 5)
                              .map((skill: string, i: number) => (
                                <Badge
                                  key={i}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {skill}
                                </Badge>
                              ))}
                            {skills.length > 5 && (
                              <Badge variant="outline" className="text-xs">
                                +{skills.length - 5}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Score Dimensions */}
                  {dimensions.map((dim) => {
                    const best = getBestScore(dim.key);
                    return (
                      <TableRow key={dim.key}>
                        <TableCell className="font-medium">
                          {dim.label}
                        </TableCell>
                        {candidates.map((candidate: CandidateWithRelations) => {
                          const score = candidate.scores?.[0];
                          const value = score ? (score[dim.key as keyof typeof score] as number) || 0 : 0;
                          const isBest = value === best && value > 0;
                          return (
                            <TableCell
                              key={candidate.id}
                              className="text-center"
                            >
                              {score ? (
                                <div className="flex flex-col items-center gap-1">
                                  <span
                                    className={`text-xl font-bold ${isBest ? "text-green-600 dark:text-green-400" : getScoreColor(value)}`}
                                  >
                                    {isBest && (
                                      <Trophy className="inline h-4 w-4 mr-1" />
                                    )}
                                    {Math.round(value)}
                                  </span>
                                  {/* Mini progress bar */}
                                  <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all duration-500 ${
                                        isBest ? "bg-green-500" : "bg-primary"
                                      }`}
                                      style={{ width: `${value}%` }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}

                  {/* AI Comment */}
                  <TableRow>
                    <TableCell className="font-medium">AI 评语</TableCell>
                    {candidates.map((candidate: CandidateWithRelations) => {
                      const score = candidate.scores?.[0];
                      return (
                        <TableCell key={candidate.id}>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {score?.aiComment || "暂无评语"}
                          </p>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chart" className="mt-4">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Radar Chart Comparison */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">雷达图对比</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {candidates.map((candidate: CandidateWithRelations, index: number) => {
                    const score = candidate.scores?.[0];
                    if (!score) return null;
                    return (
                      <div key={candidate.id}>
                        <p className="text-sm font-medium mb-2 flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{
                              backgroundColor: chartColors[index]?.stroke,
                            }}
                          />
                          {candidate.name || "未解析"}
                        </p>
                        <ScoreRadarChart
                          data={{
                            skillMatch: score.skillMatch || 0,
                            experienceMatch: score.experienceMatch || 0,
                            educationMatch: score.educationMatch || 0,
                          }}
                          showTooltip={false}
                        />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Score Comparison Bars */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">评分对比</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {dimensions.map((dim) => (
                    <div key={dim.key}>
                      <p className="text-sm font-medium mb-2">{dim.label}</p>
                      <div className="space-y-2">
                        {candidates.map((candidate: CandidateWithRelations, index: number) => {
                          const score = candidate.scores?.[0];
                          const value = score ? (score[dim.key as keyof typeof score] as number) || 0 : 0;
                          return (
                            <div
                              key={candidate.id}
                              className="flex items-center gap-3"
                            >
                              <span className="text-xs text-muted-foreground w-20 truncate">
                                {candidate.name || "未解析"}
                              </span>
                              <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-700 flex items-center justify-end pr-2"
                                  style={{
                                    width: `${value}%`,
                                    backgroundColor:
                                      chartColors[index]?.stroke,
                                  }}
                                >
                                  {value > 20 && (
                                    <span className="text-xs text-white font-medium">
                                      {Math.round(value)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {value <= 20 && (
                                <span className="text-xs font-medium">
                                  {Math.round(value)}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
