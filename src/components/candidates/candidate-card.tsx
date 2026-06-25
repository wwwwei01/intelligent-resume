"use client";

import { memo } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getStatusLabel,
  getStatusColor,
  getScoreColor,
  formatDate,
  parseJsonArray,
} from "@/lib/utils";
import { Eye, MapPin, Mail, GraduationCap, Briefcase } from "lucide-react";
import { useCompareStore } from "@/store/compare-store";
import type { CandidateWithRelations } from "@/types";

interface CandidateCardProps {
  candidate: CandidateWithRelations;
}

export const CandidateCard = memo(function CandidateCard({ candidate }: CandidateCardProps) {
  const { toggleSelect, isSelected, canAdd } = useCompareStore();
  const selected = isSelected(candidate.id);

  const latestScore =
    candidate.scores && candidate.scores.length > 0
      ? candidate.scores[0]
      : null;

  const allSkills = candidate.skills?.flatMap((s) =>
    parseJsonArray(s.skills || "[]")
  ) || [];

  const latestEducation =
    candidate.educations && candidate.educations.length > 0
      ? candidate.educations[0]
      : null;

  const latestExperience =
    candidate.experiences && candidate.experiences.length > 0
      ? candidate.experiences[0]
      : null;

  return (
    <Card
      className={`transition-all duration-200 hover:shadow-md hover:scale-[1.01] ${
        selected ? "ring-2 ring-primary shadow-md" : ""
      }`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selected}
              onCheckedChange={() => toggleSelect(candidate.id)}
              disabled={!selected && !canAdd()}
            />
            <div>
              <h3 className="font-semibold text-lg leading-tight">
                {candidate.name || "未解析"}
              </h3>
              <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5">
                {candidate.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {candidate.city}
                  </span>
                )}
              </div>
            </div>
          </div>
          <Badge
            variant="secondary"
            className={getStatusColor(candidate.status || "pending")}
          >
            {getStatusLabel(candidate.status || "pending")}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="space-y-2.5">
          {/* Email */}
          {candidate.email && (
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{candidate.email}</span>
            </div>
          )}

          {/* Education */}
          {latestEducation && (
            <div className="flex items-center gap-2 text-sm">
              <GraduationCap className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">
                {latestEducation.school}
                {latestEducation.major && ` · ${latestEducation.major}`}
              </span>
            </div>
          )}

          {/* Latest Experience */}
          {latestExperience && (
            <div className="flex items-center gap-2 text-sm">
              <Briefcase className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">
                {latestExperience.company}
                {latestExperience.position && ` · ${latestExperience.position}`}
              </span>
            </div>
          )}

          {/* Skills */}
          <div className="flex flex-wrap gap-1 pt-1">
            {allSkills.slice(0, 5).map((skill, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {skill}
              </Badge>
            ))}
            {allSkills.length > 5 && (
              <Badge variant="outline" className="text-xs">
                +{allSkills.length - 5}
              </Badge>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-3 border-t">
        <div className="flex w-full items-center justify-between">
          <div>
            {latestScore ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">评分</span>
                <span
                  className={`text-xl font-bold ${getScoreColor(latestScore.overallScore || 0)}`}
                >
                  {Math.round(latestScore.overallScore || 0)}
                </span>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">暂无评分</span>
            )}
          </div>
          <Link href={`/candidates/${candidate.id}`}>
            <Button variant="outline" size="sm" className="gap-1">
              <Eye className="h-3.5 w-3.5" />
              查看详情
            </Button>
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
});
