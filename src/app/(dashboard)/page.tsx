"use client";

import { useCandidates } from "@/hooks/use-candidates";
import { useStats } from "@/hooks/use-stats";
import { useJobs } from "@/hooks/use-jobs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton, SkeletonStats } from "@/components/ui/skeleton";
import Link from "next/link";
import {
  Upload,
  Users,
  Briefcase,
  TrendingUp,
  ArrowRight,
  FileText,
  BarChart3,
  Clock,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { getStatusLabel, getStatusColor, formatDate } from "@/lib/utils";
import type { CandidateWithRelations } from "@/types";

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: candidatesData, isLoading: candidatesLoading } = useCandidates({
    limit: 8,
  });
  const { data: jobs, isLoading: jobsLoading } = useJobs();

  const defaultStats = {
    total: 0,
    pending: 0,
    screening: 0,
    interviewing: 0,
    hired: 0,
    rejected: 0,
    withScore: 0,
    avgScore: 0,
  };

  const currentStats = stats || defaultStats;

  const statCards = [
    {
      title: "候选人总数",
      value: currentStats.total,
      icon: Users,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      title: "待筛选",
      value: currentStats.pending,
      icon: Clock,
      color: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-100 dark:bg-orange-900/30",
    },
    {
      title: "面试中",
      value: currentStats.interviewing,
      icon: Briefcase,
      color: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
    {
      title: "已录用",
      value: currentStats.hired,
      icon: CheckCircle2,
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight">
          欢迎使用智能简历分析平台
        </h2>
        <p className="text-muted-foreground mt-2">
          AI 驱动的简历解析、智能评分与候选人管理系统
        </p>
      </div>

      {/* Stats Cards */}
      {statsLoading ? (
        <SkeletonStats />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 stagger-in">
          {statCards.map((stat) => (
            <Card key={stat.title} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-full p-2 ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="hover:shadow-md transition-all hover:scale-[1.01] group">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="rounded-full p-2 bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <Upload className="h-5 w-5 text-primary" />
              </div>
              上传简历
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              支持 PDF 格式，批量上传最多 10 份简历，AI 自动解析提取信息
            </p>
            <Link href="/upload">
              <Button className="gap-2">
                开始上传
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-all hover:scale-[1.01] group">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="rounded-full p-2 bg-blue-100 dark:bg-blue-900/30 group-hover:bg-blue-200 dark:group-hover:bg-blue-900/50 transition-colors">
                <Briefcase className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              岗位管理
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              配置岗位需求，设置必备技能和加分技能，AI 智能匹配评分
            </p>
            <Link href="/jobs">
              <Button variant="outline" className="gap-2">
                管理岗位
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-all hover:scale-[1.01] group">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="rounded-full p-2 bg-green-100 dark:bg-green-900/30 group-hover:bg-green-200 dark:group-hover:bg-green-900/50 transition-colors">
                <BarChart3 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              候选人对比
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              选择 2-3 位候选人，并排对比各维度评分，快速做出决策
            </p>
            <Link href="/compare">
              <Button variant="outline" className="gap-2">
                开始对比
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Overview Stats */}
      {currentStats.withScore > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-yellow-500" />
                AI 评分概览
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    已评分候选人
                  </span>
                  <span className="font-medium">
                    {currentStats.withScore} / {currentStats.total}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    平均评分
                  </span>
                  <span className="font-bold text-lg">{currentStats.avgScore}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    活跃岗位
                  </span>
                  <span className="font-medium">{jobs?.length || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-primary" />
                状态分布
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  { label: "待筛选", count: currentStats.pending, color: "bg-gray-400" },
                  {
                    label: "初筛通过",
                    count: currentStats.screening,
                    color: "bg-blue-500",
                  },
                  {
                    label: "面试中",
                    count: currentStats.interviewing,
                    color: "bg-yellow-500",
                  },
                  { label: "已录用", count: currentStats.hired, color: "bg-green-500" },
                  { label: "已淘汰", count: currentStats.rejected, color: "bg-red-500" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-3"
                  >
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-sm text-muted-foreground flex-1">
                      {item.label}
                    </span>
                    <span className="text-sm font-medium">{item.count}</span>
                    <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color} transition-all duration-500`}
                        style={{
                          width: `${currentStats.total > 0 ? (item.count / currentStats.total) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Candidates */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>最近候选人</CardTitle>
          <Link href="/candidates">
            <Button variant="ghost" size="sm" className="gap-1">
              查看全部
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {candidatesLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : candidatesData?.data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <FileText className="h-16 w-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">暂无候选人</p>
              <p className="text-sm mt-1">上传第一份简历开始使用</p>
              <Link href="/upload">
                <Button variant="link" className="mt-4 gap-2">
                  <Upload className="h-4 w-4" />
                  上传简历
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2 stagger-in">
              {candidatesData?.data.slice(0, 8).map((candidate: CandidateWithRelations) => (
                <Link
                  key={candidate.id}
                  href={`/candidates/${candidate.id}`}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-all duration-200 hover:scale-[1.005]"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {(candidate.name || "?")[0]}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">
                        {candidate.name || "未解析"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {candidate.email || "无邮箱"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {candidate.scores?.[0] && (
                      <span className="text-lg font-bold text-primary">
                        {Math.round(
                          candidate.scores[0].overallScore || 0
                        )}
                      </span>
                    )}
                    <Badge
                      variant="secondary"
                      className={getStatusColor(
                        candidate.status || "pending"
                      )}
                    >
                      {getStatusLabel(candidate.status || "pending")}
                    </Badge>
                    <span className="text-sm text-muted-foreground hidden sm:inline">
                      {candidate.createdAt
                        ? formatDate(candidate.createdAt)
                        : ""}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
