"use client";

import { use, useState, useEffect } from "react";
import {
  useCandidate,
  useUpdateCandidateStatus,
  useUpdateCandidate,
  useDeleteCandidate,
} from "@/hooks/use-candidates";
import { useJobs } from "@/hooks/use-jobs";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton, SkeletonDetail } from "@/components/ui/skeleton";
import { StatusPipeline } from "@/components/candidates/status-pipeline";
import { ScoreRadarChart } from "@/components/charts/radar-chart";
import { ScoreBarChart } from "@/components/charts/bar-chart";
import { CircularProgress } from "@/components/charts/circular-progress";
import { AICommentCard } from "@/components/charts/ai-comment-card";
import {
  getStatusLabel,
  getStatusColor,
  formatDate,
  parseJsonArray,
} from "@/lib/utils";
import {
  User,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Briefcase,
  Code,
  FolderOpen,
  FileText,
  Sparkles,
  ArrowLeft,
  Edit3,
  Save,
  X,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function CandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: candidate, isLoading } = useCandidate(id);
  const { data: jobs } = useJobs();
  const updateStatus = useUpdateCandidateStatus();
  const updateCandidate = useUpdateCandidate();
  const deleteCandidate = useDeleteCandidate();
  const queryClient = useQueryClient();
  const [scoringJobId, setScoringJobId] = useState<string | null>(null);
  const [isScoring, setIsScoring] = useState(false);
  const [scoringProgress, setScoringProgress] = useState("");
  const [streamingComment, setStreamingComment] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<import("@/types").UpdateCandidateBasicInfo>({});
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [sectionEditData, setSectionEditData] = useState<Record<string, unknown> & {
    educations?: Array<{ school: string; major: string; degree: string; graduationDate: string }>;
    experiences?: Array<{ company: string; position: string; startDate: string; endDate: string; description: string }>;
    projects?: Array<{ name: string; techStack: string[]; role: string; highlights: string }>;
    skills?: string[];
  }>({});

  // Initialize edit data when candidate loads
  useEffect(() => {
    if (candidate) {
      setEditData({
        name: candidate.name || "",
        email: candidate.email || "",
        phone: candidate.phone || "",
        city: candidate.city || "",
      });
    }
  }, [candidate]);

  const handleStatusChange = async (status: string) => {
    try {
      await updateStatus.mutateAsync({ id, status: status as import("@/types").CandidateStatus });
      toast.success("状态更新成功");
    } catch (error) {
      toast.error("状态更新失败");
    }
  };

  const handleSaveEdit = async () => {
    try {
      await updateCandidate.mutateAsync({ id, data: editData });
      setIsEditing(false);
      toast.success("信息更新成功");
    } catch (error) {
      toast.error("更新失败");
    }
  };

  const handleDelete = async () => {
    if (!confirm("确定要删除此候选人吗？此操作不可撤销。")) return;
    try {
      await deleteCandidate.mutateAsync(id);
      toast.success("候选人已删除");
      window.location.href = "/candidates";
    } catch (error) {
      toast.error("删除失败");
    }
  };

  const handleSaveSection = async (section: string) => {
    try {
      const updateData: Record<string, unknown> = {};
      if (section === "skills") {
        updateData.skills = sectionEditData.skills || [];
      } else {
        updateData[section] = sectionEditData[section] || [];
      }
      await updateCandidate.mutateAsync({ id, data: updateData });
      setEditingSection(null);
      toast.success("信息更新成功");
    } catch (error) {
      toast.error("更新失败");
    }
  };

  const startEditingSection = (section: string) => {
    if (!candidate) return;
    setEditingSection(section);
    if (section === "educations") {
      setSectionEditData({
        educations: candidate.educations?.map((edu) => ({
          school: edu.school || "",
          major: edu.major || "",
          degree: edu.degree || "",
          graduationDate: edu.graduationDate || "",
        })) || [],
      });
    } else if (section === "experiences") {
      setSectionEditData({
        experiences: candidate.experiences?.map((exp) => ({
          company: exp.company || "",
          position: exp.position || "",
          startDate: exp.startDate || "",
          endDate: exp.endDate || "",
          description: exp.description || "",
        })) || [],
      });
    } else if (section === "projects") {
      setSectionEditData({
        projects: candidate.projects?.map((proj) => ({
          name: proj.name || "",
          techStack: parseJsonArray(proj.techStack || "[]"),
          role: proj.role || "",
          highlights: proj.highlights || "",
        })) || [],
      });
    } else if (section === "skills") {
      setSectionEditData({
        skills: allSkills,
      });
    }
  };

  const handleScore = async (jobId: string) => {
    setScoringJobId(jobId);
    setIsScoring(true);
    setScoringProgress("正在连接 AI 服务...");
    setStreamingComment("");

    try {
      const response = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: id, jobId }),
      });

      if (!response.ok) {
        throw new Error("Scoring failed");
      }

      // Read SSE stream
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
                setScoringProgress(data.message || "分析中...");
              } else if (data.type === "text") {
                setStreamingComment((prev) => prev + (data.text || ""));
              } else if (data.type === "score") {
                setScoringProgress("评分已生成");
              } else if (data.type === "error") {
                toast.error(data.message || "评分出错");
              }
            } catch {}
          }
        }
      }

      toast.success("评分完成");
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["candidate", id] });
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
    } catch (error: any) {
      toast.error(error.message || "评分失败");
    } finally {
      setIsScoring(false);
      setScoringJobId(null);
      setScoringProgress("");
    }
  };

  if (isLoading) {
    return <SkeletonDetail />;
  }

  if (!candidate) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <FileText className="h-16 w-16 mb-4 opacity-30" />
        <p className="text-lg font-medium">候选人不存在</p>
        <Link href="/candidates">
          <Button variant="link" className="mt-2 gap-2">
            <ArrowLeft className="h-4 w-4" />
            返回列表
          </Button>
        </Link>
      </div>
    );
  }

  const allSkills = candidate.skills?.flatMap((s) =>
    parseJsonArray(s.skills || "[]")
  ) || [];

  const latestScore =
    candidate.scores && candidate.scores.length > 0
      ? candidate.scores[0]
      : null;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Link href="/candidates">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold">{candidate.name || "未解析"}</h2>
            <p className="text-muted-foreground">{candidate.email || "无邮箱"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="secondary"
            className={getStatusColor(candidate.status || "pending")}
          >
            {getStatusLabel(candidate.status || "pending")}
          </Badge>
          {candidate.pdfPath && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={`/api/files/${candidate.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                查看 PDF
              </a>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:bg-destructive/10"
            onClick={handleDelete}
            disabled={deleteCandidate.isPending}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            删除
          </Button>
        </div>
      </div>

      {/* Status Pipeline */}
      <Card>
        <CardContent className="pt-6">
          <StatusPipeline
            currentStatus={candidate.status || "pending"}
            onStatusChange={handleStatusChange}
            isLoading={updateStatus.isPending}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  基本信息
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (isEditing) {
                      setIsEditing(false);
                      setEditData({
                        name: candidate.name || "",
                        email: candidate.email || "",
                        phone: candidate.phone || "",
                        city: candidate.city || "",
                      });
                    } else {
                      setIsEditing(true);
                    }
                  }}
                >
                  {isEditing ? (
                    <>
                      <X className="mr-1 h-4 w-4" />
                      取消
                    </>
                  ) : (
                    <>
                      <Edit3 className="mr-1 h-4 w-4" />
                      编辑
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium">姓名</label>
                      <Input
                        value={editData.name}
                        onChange={(e) =>
                          setEditData({ ...editData, name: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">邮箱</label>
                      <Input
                        value={editData.email}
                        onChange={(e) =>
                          setEditData({ ...editData, email: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">电话</label>
                      <Input
                        value={editData.phone}
                        onChange={(e) =>
                          setEditData({ ...editData, phone: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">城市</label>
                      <Input
                        value={editData.city}
                        onChange={(e) =>
                          setEditData({ ...editData, city: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(false)}
                    >
                      取消
                    </Button>
                    <Button onClick={handleSaveEdit}>
                      <Save className="mr-2 h-4 w-4" />
                      保存
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      姓名：{candidate.name || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      邮箱：{candidate.email || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      电话：{candidate.phone || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      城市：{candidate.city || "-"}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Education */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  教育背景
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (editingSection === "educations") {
                      setEditingSection(null);
                    } else {
                      startEditingSection("educations");
                    }
                  }}
                >
                  {editingSection === "educations" ? (
                    <>
                      <X className="mr-1 h-4 w-4" />
                      取消
                    </>
                  ) : (
                    <>
                      <Edit3 className="mr-1 h-4 w-4" />
                      编辑
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {editingSection === "educations" ? (
                <div className="space-y-4">
                  {sectionEditData.educations?.map((edu: { school: string; major: string; degree: string; graduationDate: string }, index: number) => (
                    <div key={index} className="space-y-2 p-3 border rounded-lg">
                      <div className="grid gap-2 md:grid-cols-2">
                        <Input
                          placeholder="学校"
                          value={edu.school}
                          onChange={(e) => {
                            const newEdus = [...(sectionEditData.educations || [])];
                            newEdus[index] = { ...edu, school: e.target.value };
                            setSectionEditData({ ...sectionEditData, educations: newEdus });
                          }}
                        />
                        <Input
                          placeholder="专业"
                          value={edu.major}
                          onChange={(e) => {
                            const newEdus = [...(sectionEditData.educations || [])];
                            newEdus[index] = { ...edu, major: e.target.value };
                            setSectionEditData({ ...sectionEditData, educations: newEdus });
                          }}
                        />
                        <Input
                          placeholder="学历"
                          value={edu.degree}
                          onChange={(e) => {
                            const newEdus = [...(sectionEditData.educations || [])];
                            newEdus[index] = { ...edu, degree: e.target.value };
                            setSectionEditData({ ...sectionEditData, educations: newEdus });
                          }}
                        />
                        <Input
                          placeholder="毕业时间"
                          value={edu.graduationDate}
                          onChange={(e) => {
                            const newEdus = [...(sectionEditData.educations || [])];
                            newEdus[index] = { ...edu, graduationDate: e.target.value };
                            setSectionEditData({ ...sectionEditData, educations: newEdus });
                          }}
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => {
                          const newEdus = (sectionEditData.educations || []).filter((_: unknown, i: number) => i !== index);
                          setSectionEditData({ ...sectionEditData, educations: newEdus });
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSectionEditData({
                          ...sectionEditData,
                          educations: [
                            ...(sectionEditData.educations || []),
                            { school: "", major: "", degree: "", graduationDate: "" },
                          ],
                        });
                      }}
                    >
                      添加教育经历
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSaveSection("educations")}
                      disabled={updateCandidate.isPending}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      保存
                    </Button>
                  </div>
                </div>
              ) : candidate.educations && candidate.educations.length > 0 ? (
                <div className="space-y-4">
                  {candidate.educations.map((edu, index) => (
                    <div
                      key={edu.id}
                      className="flex items-start justify-between border-b pb-4 last:border-0 last:pb-0"
                      style={{
                        animation: `fade-in-up 0.3s ease-out ${index * 100}ms both`,
                      }}
                    >
                      <div>
                        <p className="font-medium">{edu.school}</p>
                        <p className="text-sm text-muted-foreground">
                          {edu.major} {edu.degree && `· ${edu.degree}`}
                        </p>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {edu.graduationDate}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">暂无教育背景信息</p>
              )}
            </CardContent>
          </Card>

          {/* Experience */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  工作经历
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (editingSection === "experiences") {
                      setEditingSection(null);
                    } else {
                      startEditingSection("experiences");
                    }
                  }}
                >
                  {editingSection === "experiences" ? (
                    <>
                      <X className="mr-1 h-4 w-4" />
                      取消
                    </>
                  ) : (
                    <>
                      <Edit3 className="mr-1 h-4 w-4" />
                      编辑
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {editingSection === "experiences" ? (
                <div className="space-y-4">
                  {sectionEditData.experiences?.map((exp: { company: string; position: string; startDate: string; endDate: string; description: string }, index: number) => (
                    <div key={index} className="space-y-2 p-3 border rounded-lg">
                      <div className="grid gap-2 md:grid-cols-2">
                        <Input
                          placeholder="公司名称"
                          value={exp.company}
                          onChange={(e) => {
                            const newExps = [...(sectionEditData.experiences || [])];
                            newExps[index] = { ...exp, company: e.target.value };
                            setSectionEditData({ ...sectionEditData, experiences: newExps });
                          }}
                        />
                        <Input
                          placeholder="职位"
                          value={exp.position}
                          onChange={(e) => {
                            const newExps = [...(sectionEditData.experiences || [])];
                            newExps[index] = { ...exp, position: e.target.value };
                            setSectionEditData({ ...sectionEditData, experiences: newExps });
                          }}
                        />
                        <Input
                          placeholder="开始时间"
                          value={exp.startDate}
                          onChange={(e) => {
                            const newExps = [...(sectionEditData.experiences || [])];
                            newExps[index] = { ...exp, startDate: e.target.value };
                            setSectionEditData({ ...sectionEditData, experiences: newExps });
                          }}
                        />
                        <Input
                          placeholder="结束时间"
                          value={exp.endDate}
                          onChange={(e) => {
                            const newExps = [...(sectionEditData.experiences || [])];
                            newExps[index] = { ...exp, endDate: e.target.value };
                            setSectionEditData({ ...sectionEditData, experiences: newExps });
                          }}
                        />
                      </div>
                      <textarea
                        placeholder="工作描述"
                        value={exp.description}
                        onChange={(e) => {
                          const newExps = [...(sectionEditData.experiences || [])];
                          newExps[index] = { ...exp, description: e.target.value };
                          setSectionEditData({ ...sectionEditData, experiences: newExps });
                        }}
                        className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => {
                          const newExps = (sectionEditData.experiences || []).filter((_: unknown, i: number) => i !== index);
                          setSectionEditData({ ...sectionEditData, experiences: newExps });
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSectionEditData({
                          ...sectionEditData,
                          experiences: [
                            ...(sectionEditData.experiences || []),
                            { company: "", position: "", startDate: "", endDate: "", description: "" },
                          ],
                        });
                      }}
                    >
                      添加工作经历
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSaveSection("experiences")}
                      disabled={updateCandidate.isPending}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      保存
                    </Button>
                  </div>
                </div>
              ) : candidate.experiences && candidate.experiences.length > 0 ? (
                <div className="space-y-4">
                  {candidate.experiences.map((exp, index) => (
                    <div
                      key={exp.id}
                      className="border-b pb-4 last:border-0 last:pb-0"
                      style={{
                        animation: `fade-in-up 0.3s ease-out ${index * 100}ms both`,
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{exp.company}</p>
                          <p className="text-sm text-muted-foreground">
                            {exp.position}
                          </p>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {exp.startDate} - {exp.endDate}
                        </span>
                      </div>
                      {exp.description && (
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">暂无工作经历信息</p>
              )}
            </CardContent>
          </Card>

          {/* Projects */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FolderOpen className="h-5 w-5" />
                  项目经历
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (editingSection === "projects") {
                      setEditingSection(null);
                    } else {
                      startEditingSection("projects");
                    }
                  }}
                >
                  {editingSection === "projects" ? (
                    <>
                      <X className="mr-1 h-4 w-4" />
                      取消
                    </>
                  ) : (
                    <>
                      <Edit3 className="mr-1 h-4 w-4" />
                      编辑
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {editingSection === "projects" ? (
                <div className="space-y-4">
                  {sectionEditData.projects?.map((proj: { name: string; techStack: string[]; role: string; highlights: string }, index: number) => (
                    <div key={index} className="space-y-2 p-3 border rounded-lg">
                      <div className="grid gap-2 md:grid-cols-2">
                        <Input
                          placeholder="项目名称"
                          value={proj.name}
                          onChange={(e) => {
                            const newProjs = [...(sectionEditData.projects || [])];
                            newProjs[index] = { ...proj, name: e.target.value };
                            setSectionEditData({ ...sectionEditData, projects: newProjs });
                          }}
                        />
                        <Input
                          placeholder="角色"
                          value={proj.role}
                          onChange={(e) => {
                            const newProjs = [...(sectionEditData.projects || [])];
                            newProjs[index] = { ...proj, role: e.target.value };
                            setSectionEditData({ ...sectionEditData, projects: newProjs });
                          }}
                        />
                      </div>
                      <Input
                        placeholder="技术栈 (用逗号分隔)"
                        value={Array.isArray(proj.techStack) ? proj.techStack.join(", ") : proj.techStack}
                        onChange={(e) => {
                          const newProjs = [...(sectionEditData.projects || [])];
                          newProjs[index] = {
                            ...proj,
                            techStack: e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean),
                          };
                          setSectionEditData({ ...sectionEditData, projects: newProjs });
                        }}
                      />
                      <textarea
                        placeholder="项目亮点"
                        value={proj.highlights}
                        onChange={(e) => {
                          const newProjs = [...(sectionEditData.projects || [])];
                          newProjs[index] = { ...proj, highlights: e.target.value };
                          setSectionEditData({ ...sectionEditData, projects: newProjs });
                        }}
                        className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => {
                          const newProjs = (sectionEditData.projects || []).filter((_: unknown, i: number) => i !== index);
                          setSectionEditData({ ...sectionEditData, projects: newProjs });
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSectionEditData({
                          ...sectionEditData,
                          projects: [
                            ...(sectionEditData.projects || []),
                            { name: "", techStack: [], role: "", highlights: "" },
                          ],
                        });
                      }}
                    >
                      添加项目经历
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSaveSection("projects")}
                      disabled={updateCandidate.isPending}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      保存
                    </Button>
                  </div>
                </div>
              ) : candidate.projects && candidate.projects.length > 0 ? (
                <div className="space-y-4">
                  {candidate.projects.map((proj, index) => (
                    <div
                      key={proj.id}
                      className="border-b pb-4 last:border-0 last:pb-0"
                      style={{
                        animation: `fade-in-up 0.3s ease-out ${index * 100}ms both`,
                      }}
                    >
                      <p className="font-medium">{proj.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {proj.role}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {parseJsonArray(proj.techStack || "[]").map(
                          (tech, i) => (
                            <Badge
                              key={i}
                              variant="outline"
                              className="text-xs"
                            >
                              {tech}
                            </Badge>
                          )
                        )}
                      </div>
                      {proj.highlights && (
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                          {proj.highlights}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">暂无项目经历信息</p>
              )}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Code className="h-5 w-5" />
                  技能标签
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (editingSection === "skills") {
                      setEditingSection(null);
                    } else {
                      startEditingSection("skills");
                    }
                  }}
                >
                  {editingSection === "skills" ? (
                    <>
                      <X className="mr-1 h-4 w-4" />
                      取消
                    </>
                  ) : (
                    <>
                      <Edit3 className="mr-1 h-4 w-4" />
                      编辑
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {editingSection === "skills" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {sectionEditData.skills?.map((skill: string, index: number) => (
                      <Badge key={index} variant="secondary" className="gap-1">
                        {skill}
                        <X
                          className="h-3 w-3 cursor-pointer hover:text-destructive"
                          onClick={() => {
                            const newSkills = (sectionEditData.skills || []).filter((_: string, i: number) => i !== index);
                            setSectionEditData({ ...sectionEditData, skills: newSkills });
                          }}
                        />
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="输入技能名称后回车"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && e.currentTarget.value.trim()) {
                          const newSkill = e.currentTarget.value.trim();
                          if (!sectionEditData.skills?.includes(newSkill)) {
                            setSectionEditData({
                              ...sectionEditData,
                              skills: [...(sectionEditData.skills || []), newSkill],
                            });
                          }
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSaveSection("skills")}
                      disabled={updateCandidate.isPending}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      保存
                    </Button>
                  </div>
                </div>
              ) : allSkills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {allSkills.map((skill, i) => (
                    <Badge key={i} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">暂无技能标签信息</p>
              )}
            </CardContent>
          </Card>

          {/* Score Analysis */}
          {latestScore && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  评分分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="flex justify-center">
                    <CircularProgress
                      value={latestScore.overallScore || 0}
                      size={160}
                      label="综合评分"
                    />
                  </div>
                  <ScoreRadarChart
                    data={{
                      skillMatch: latestScore.skillMatch || 0,
                      experienceMatch: latestScore.experienceMatch || 0,
                      educationMatch: latestScore.educationMatch || 0,
                    }}
                  />
                </div>
                <Separator className="my-4" />
                <ScoreBarChart
                  data={{
                    skillMatch: latestScore.skillMatch || 0,
                    experienceMatch: latestScore.experienceMatch || 0,
                    educationMatch: latestScore.educationMatch || 0,
                    overallScore: latestScore.overallScore || 0,
                  }}
                />
                {latestScore.aiComment && (
                  <>
                    <Separator className="my-4" />
                    <AICommentCard comment={latestScore.aiComment} />
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Streaming AI Comment during scoring */}
          {isScoring && streamingComment && (
            <AICommentCard comment={streamingComment} streaming />
          )}
        </div>

        {/* Right Column - Actions */}
        <div className="space-y-6">
          {/* PDF Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                简历预览
              </CardTitle>
            </CardHeader>
            <CardContent>
              {candidate.pdfPath ? (
                <div className="aspect-[3/4] rounded border bg-muted overflow-hidden">
                  <iframe
                    src={`/api/files/${candidate.id}`}
                    className="w-full h-full"
                    title="PDF Preview"
                  />
                </div>
              ) : (
                <div className="aspect-[3/4] rounded border bg-muted flex items-center justify-center">
                  <div className="text-center">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-30" />
                    <p className="text-sm text-muted-foreground">无简历文件</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Score Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                AI 评分
              </CardTitle>
            </CardHeader>
            <CardContent>
              {jobs && jobs.length > 0 ? (
                <div className="space-y-2">
                  {jobs.map((job: import("@/types").Job) => {
                    const hasScore = candidate.scores?.some(
                      (s) => s.jobId === job.id
                    );
                    return (
                      <Button
                        key={job.id}
                        variant={hasScore ? "secondary" : "outline"}
                        className="w-full justify-start"
                        onClick={() => handleScore(job.id)}
                        disabled={isScoring}
                      >
                        {isScoring && scoringJobId === job.id ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {scoringProgress || "评分中..."}
                          </>
                        ) : hasScore ? (
                          <>
                            <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                            {job.title}
                            <span className="ml-auto text-xs text-muted-foreground">
                              重新评分
                            </span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-2 h-4 w-4" />
                            {job.title}
                          </>
                        )}
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-4">
                  <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm text-muted-foreground">
                    暂无岗位，请先创建岗位
                  </p>
                  <Link href="/jobs">
                    <Button variant="link" size="sm" className="mt-2">
                      创建岗位
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
