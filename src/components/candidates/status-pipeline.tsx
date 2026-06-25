"use client";

import { cn } from "@/lib/utils";
import { getStatusLabel } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  UserCheck,
  Briefcase,
  XCircle,
  ChevronRight,
  Loader2,
} from "lucide-react";

const STATUSES = [
  { value: "pending", icon: Clock, label: "待筛选" },
  { value: "screening", icon: UserCheck, label: "初筛通过" },
  { value: "interviewing", icon: Briefcase, label: "面试中" },
  { value: "hired", icon: CheckCircle2, label: "已录用" },
];

const REJECTED_STATUS = { value: "rejected", icon: XCircle, label: "已淘汰" };

interface StatusPipelineProps {
  currentStatus: string;
  onStatusChange: (status: string) => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export function StatusPipeline({
  currentStatus,
  onStatusChange,
  disabled = false,
  isLoading = false,
}: StatusPipelineProps) {
  const isRejected = currentStatus === "rejected";
  const currentIndex = STATUSES.findIndex((s) => s.value === currentStatus);

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {STATUSES.map((status, index) => {
        const isActive = status.value === currentStatus;
        const isPast = !isRejected && index < currentIndex;
        const Icon = status.icon;

        return (
          <div key={status.value} className="flex items-center gap-1">
            <button
              onClick={() => !disabled && !isLoading && onStatusChange(status.value)}
              disabled={disabled || isLoading}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200",
                isActive &&
                  "bg-primary text-primary-foreground shadow-sm scale-105",
                isPast && "bg-primary/20 text-primary",
                !isActive &&
                  !isPast &&
                  "bg-muted text-muted-foreground hover:bg-muted/80 hover:scale-105",
                (disabled || isLoading) && "cursor-not-allowed opacity-60",
                !disabled && !isLoading && "cursor-pointer"
              )}
            >
              {isLoading && isActive ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isPast ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Icon className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{status.label}</span>
            </button>
            {index < STATUSES.length - 1 && (
              <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
            )}
          </div>
        );
      })}

      {/* Rejected button */}
      <div className="flex items-center gap-1">
        <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
        <button
          onClick={() => !disabled && !isLoading && onStatusChange(REJECTED_STATUS.value)}
          disabled={disabled || isLoading}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200",
            isRejected &&
              "bg-red-500 text-white shadow-sm scale-105",
            !isRejected &&
              "bg-muted text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400",
            (disabled || isLoading) && "cursor-not-allowed opacity-60",
            !disabled && !isLoading && "cursor-pointer"
          )}
        >
          {isLoading && isRejected ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <XCircle className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">已淘汰</span>
        </button>
      </div>
    </div>
  );
}
