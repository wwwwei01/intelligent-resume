"use client";

import { useState } from "react";
import { useJobs, useCreateJob, useUpdateJob, useDeleteJob } from "@/hooks/use-jobs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Briefcase,
  Plus,
  X,
  Code,
  Star,
  FileText,
  Users,
  Pencil,
  Trash2,
} from "lucide-react";
import { formatDate, parseJsonArray } from "@/lib/utils";
import Link from "next/link";
import { toast } from "sonner";
import type { Job } from "@/types";

export default function JobsPage() {
  const { data: jobs, isLoading } = useJobs();
  const createJob = useCreateJob();
  const updateJob = useUpdateJob();
  const deleteJob = useDeleteJob();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requiredSkill, setRequiredSkill] = useState("");
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [preferredSkill, setPreferredSkill] = useState("");
  const [preferredSkills, setPreferredSkills] = useState<string[]>([]);

  const handleAddRequiredSkill = () => {
    if (
      requiredSkill.trim() &&
      !requiredSkills.includes(requiredSkill.trim())
    ) {
      setRequiredSkills([...requiredSkills, requiredSkill.trim()]);
      setRequiredSkill("");
    }
  };

  const handleAddPreferredSkill = () => {
    if (
      preferredSkill.trim() &&
      !preferredSkills.includes(preferredSkill.trim())
    ) {
      setPreferredSkills([...preferredSkills, preferredSkill.trim()]);
      setPreferredSkill("");
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("请输入岗位名称");
      return;
    }

    try {
      await createJob.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        requiredSkills: JSON.stringify(requiredSkills),
        preferredSkills: JSON.stringify(preferredSkills),
      });
      toast.success("岗位创建成功");
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("创建失败");
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setRequiredSkill("");
    setRequiredSkills([]);
    setPreferredSkill("");
    setPreferredSkills([]);
    setEditingJob(null);
  };

  const handleEdit = (job: Job) => {
    setEditingJob(job);
    setTitle(job.title);
    setDescription(job.description || "");
    setRequiredSkills(parseJsonArray(job.requiredSkills || "[]"));
    setPreferredSkills(parseJsonArray(job.preferredSkills || "[]"));
    setIsDialogOpen(true);
  };

  const handleDelete = async (jobId: string) => {
    if (!confirm("确定要删除此岗位吗？")) return;
    try {
      await deleteJob.mutateAsync(jobId);
      toast.success("岗位已删除");
    } catch (error) {
      toast.error("删除失败");
    }
  };

  const handleUpdate = async () => {
    if (!title.trim()) {
      toast.error("请输入岗位名称");
      return;
    }

    if (!editingJob) {
      toast.error("未选择岗位");
      return;
    }

    try {
      await updateJob.mutateAsync({
        id: editingJob.id,
        data: {
          title: title.trim(),
          description: description.trim(),
          requiredSkills: JSON.stringify(requiredSkills),
          preferredSkills: JSON.stringify(preferredSkills),
        },
      });
      toast.success("岗位更新成功");
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("更新失败");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">岗位管理</h2>
          <p className="text-muted-foreground mt-1">
            管理岗位需求，配置必备技能和加分技能
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              创建岗位
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingJob ? "编辑岗位" : "创建新岗位"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">岗位名称 *</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：前端开发工程师"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">岗位描述</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="输入岗位描述、职责要求等..."
                  className="mt-1"
                  rows={4}
                />
              </div>
              <div>
                <label className="text-sm font-medium">必备技能</label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={requiredSkill}
                    onChange={(e) => setRequiredSkill(e.target.value)}
                    placeholder="输入技能名称"
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleAddRequiredSkill()
                    }
                  />
                  <Button
                    variant="outline"
                    onClick={handleAddRequiredSkill}
                    disabled={!requiredSkill.trim()}
                  >
                    添加
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {requiredSkills.map((skill, i) => (
                    <Badge key={i} variant="default" className="gap-1">
                      {skill}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                        onClick={() =>
                          setRequiredSkills(
                            requiredSkills.filter((_, idx) => idx !== i)
                          )
                        }
                      />
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">加分技能</label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={preferredSkill}
                    onChange={(e) => setPreferredSkill(e.target.value)}
                    placeholder="输入技能名称"
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleAddPreferredSkill()
                    }
                  />
                  <Button
                    variant="outline"
                    onClick={handleAddPreferredSkill}
                    disabled={!preferredSkill.trim()}
                  >
                    添加
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {preferredSkills.map((skill, i) => (
                    <Badge key={i} variant="secondary" className="gap-1">
                      {skill}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                        onClick={() =>
                          setPreferredSkills(
                            preferredSkills.filter((_, idx) => idx !== i)
                          )
                        }
                      />
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false);
                    resetForm();
                  }}
                >
                  取消
                </Button>
                <Button
                  onClick={editingJob ? handleUpdate : handleSubmit}
                  disabled={createJob.isPending || updateJob.isPending}
                >
                  {createJob.isPending || updateJob.isPending
                    ? "保存中..."
                    : editingJob
                      ? "保存修改"
                      : "创建岗位"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : jobs && jobs.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 stagger-in">
          {jobs.map((job: Job) => {
            const required = parseJsonArray(job.requiredSkills || "[]");
            const preferred = parseJsonArray(job.preferredSkills || "[]");

            return (
              <Card
                key={job.id}
                className="hover:shadow-md transition-all hover:scale-[1.01]"
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="rounded-full p-2 bg-primary/10">
                      <Briefcase className="h-5 w-5 text-primary" />
                    </div>
                    {job.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {job.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-3 leading-relaxed">
                      {job.description}
                    </p>
                  )}
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                        <Star className="h-3 w-3" />
                        必备技能
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {required.length > 0 ? (
                          required.map((skill, i) => (
                            <Badge
                              key={i}
                              variant="default"
                              className="text-xs"
                            >
                              {skill}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            未设置
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                        <Code className="h-3 w-3" />
                        加分技能
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {preferred.length > 0 ? (
                          preferred.map((skill, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-xs"
                            >
                              {skill}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            未设置
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t">
                    <p className="text-xs text-muted-foreground">
                      创建于{" "}
                      {job.createdAt ? formatDate(job.createdAt) : "未知"}
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleEdit(job)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:text-destructive"
                        onClick={() => handleDelete(job.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/candidates`}>
                          <Users className="mr-1 h-3.5 w-3.5" />
                          查看候选人
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Briefcase className="h-16 w-16 mb-4 opacity-30" />
          <p className="text-lg font-medium">暂无岗位</p>
          <p className="text-sm mt-1">点击上方按钮创建第一个岗位</p>
        </div>
      )}
    </div>
  );
}

