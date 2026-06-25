"use client";

import { cn, formatFileSize } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PDFPreview } from "./pdf-preview";
import {
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Eye,
} from "lucide-react";
import { useState } from "react";
import type { UploadItem } from "@/types";

interface UploadQueueProps {
  queue: UploadItem[];
  onRemove: (id: string) => void;
  onClearCompleted: () => void;
  onClearAll: () => void;
}

export function UploadQueue({
  queue,
  onRemove,
  onClearCompleted,
  onClearAll,
}: UploadQueueProps) {
  if (queue.length === 0) return null;

  const completedCount = queue.filter((i) => i.status === "completed").length;
  const errorCount = queue.filter((i) => i.status === "error").length;
  const uploadingCount = queue.filter(
    (i) => i.status === "uploading" || i.status === "parsing"
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-medium">上传队列</h3>
          <Badge variant="secondary">{queue.length} 个文件</Badge>
          {uploadingCount > 0 && (
            <Badge variant="default" className="bg-blue-500 animate-pulse">
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
              {uploadingCount} 上传中
            </Badge>
          )}
          {completedCount > 0 && (
            <Badge variant="default" className="bg-green-500">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              {completedCount} 完成
            </Badge>
          )}
          {errorCount > 0 && (
            <Badge variant="destructive">
              <AlertCircle className="mr-1 h-3 w-3" />
              {errorCount} 失败
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          {completedCount > 0 && (
            <Button variant="ghost" size="sm" onClick={onClearCompleted}>
              清除已完成
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClearAll}>
            清除全部
          </Button>
        </div>
      </div>

      <div className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
        {queue.map((item, index) => (
          <UploadItemRow
            key={item.id}
            item={item}
            index={index}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
}

function UploadItemRow({
  item,
  index,
  onRemove,
}: {
  item: UploadItem;
  index: number;
  onRemove: (id: string) => void;
}) {
  const [showPreview, setShowPreview] = useState(false);

  const statusIcon = {
    pending: <FileText className="h-4 w-4 text-muted-foreground" />,
    uploading: <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />,
    parsing: <Loader2 className="h-4 w-4 text-yellow-500 animate-spin" />,
    completed: <CheckCircle2 className="h-4 w-4 text-green-500" />,
    error: <AlertCircle className="h-4 w-4 text-red-500" />,
  };

  const statusText = {
    pending: "等待上传",
    uploading: "上传中",
    parsing: "AI 解析中",
    completed: "已完成",
    error: item.error || "上传失败",
  };

  const statusBgColor = {
    pending: "",
    uploading: "bg-blue-50/50 dark:bg-blue-950/20",
    parsing: "bg-yellow-50/50 dark:bg-yellow-950/20",
    completed: "bg-green-50/50 dark:bg-green-950/20",
    error: "bg-red-50/50 dark:bg-red-950/20",
  };

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 rounded-lg border p-3 transition-all duration-300",
        statusBgColor[item.status],
        item.status === "completed" && "border-green-200 dark:border-green-800",
        item.status === "error" && "border-red-200 dark:border-red-800"
      )}
      style={{
        animationDelay: `${index * 50}ms`,
        animation: "fade-in-up 0.3s ease-out both",
      }}
    >
      {statusIcon[item.status]}

      {/* PDF Preview Toggle */}
      {item.status !== "error" && (
        <button
          onClick={() => setShowPreview(!showPreview)}
          className="shrink-0 rounded border p-1 hover:bg-muted transition-colors"
          title="预览 PDF"
        >
          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium truncate">{item.file.name}</p>
          <span className="text-xs text-muted-foreground shrink-0">
            {formatFileSize(item.file.size)}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span
            className={cn(
              "text-xs",
              item.status === "completed"
                ? "text-green-600 dark:text-green-400"
                : item.status === "error"
                  ? "text-red-600 dark:text-red-400"
                  : "text-muted-foreground"
            )}
          >
            {statusText[item.status]}
          </span>
          {item.candidateId && item.status === "completed" && (
            <Badge variant="outline" className="text-[10px] py-0">
              ID: {item.candidateId.slice(0, 8)}
            </Badge>
          )}
        </div>
        {(item.status === "uploading" || item.status === "parsing") && (
          <div className="mt-2">
            <Progress value={item.progress} className="h-1.5" />
            <p className="text-[10px] text-muted-foreground mt-1">
              {item.progress}%
            </p>
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0 hover:bg-destructive/10 hover:text-destructive"
        onClick={() => onRemove(item.id)}
        disabled={item.status === "uploading" || item.status === "parsing"}
      >
        <X className="h-4 w-4" />
      </Button>

      {/* PDF Preview */}
      {showPreview && (
        <div className="absolute right-0 top-full mt-2 z-50 shadow-xl rounded-lg border bg-card overflow-hidden">
          <PDFPreview file={item.file} className="w-48 h-64" />
        </div>
      )}
    </div>
  );
}
