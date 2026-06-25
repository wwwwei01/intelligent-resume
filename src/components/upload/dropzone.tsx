"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { cn, formatFileSize } from "@/lib/utils";
import { Upload, FileText, X, CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DropzoneProps {
  onFilesAccepted: (files: File[]) => void;
  maxFiles?: number;
  disabled?: boolean;
}

export function Dropzone({
  onFilesAccepted,
  maxFiles = 10,
  disabled = false,
}: DropzoneProps) {
  const [dragCount, setDragCount] = useState(0);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setDragCount(0);
      onFilesAccepted(acceptedFiles);
    },
    [onFilesAccepted]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    maxFiles,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled,
    onDragEnter: () => setDragCount((c) => c + 1),
    onDragLeave: () => setDragCount((c) => c - 1),
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-all duration-300 cursor-pointer group",
        isDragActive && !isDragReject
          ? "border-primary bg-primary/5 scale-[1.02]"
          : isDragReject
            ? "border-destructive bg-destructive/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <input {...getInputProps()} />

      {/* Animated background pulse on drag */}
      {isDragActive && !isDragReject && (
        <div className="absolute inset-0 rounded-xl bg-primary/5 animate-pulse" />
      )}

      <div className="flex flex-col items-center gap-4 text-center relative z-10">
        <div
          className={cn(
            "rounded-full p-4 transition-all duration-300",
            isDragActive && !isDragReject
              ? "bg-primary/10 scale-110"
              : isDragReject
                ? "bg-destructive/10"
                : "bg-muted group-hover:bg-primary/10 group-hover:scale-105"
          )}
        >
          {isDragActive && !isDragReject ? (
            <CloudUpload
              className="h-8 w-8 text-primary animate-bounce"
            />
          ) : (
            <Upload
              className={cn(
                "h-8 w-8 transition-colors duration-300",
                isDragReject
                  ? "text-destructive"
                  : "text-muted-foreground group-hover:text-primary"
              )}
            />
          )}
        </div>

        <div>
          <p className="text-lg font-medium">
            {isDragReject
              ? "仅支持 PDF 文件"
              : isDragActive
                ? "释放文件以上传"
                : "拖拽 PDF 文件到此处"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            或点击选择文件 · 支持 PDF 格式 · 最大 10MB
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            最多同时上传 {maxFiles} 个文件
          </p>
        </div>

        {!isDragActive && (
          <Button variant="outline" size="sm" className="mt-2 pointer-events-none">
            <FileText className="mr-2 h-4 w-4" />
            选择文件
          </Button>
        )}
      </div>
    </div>
  );
}
