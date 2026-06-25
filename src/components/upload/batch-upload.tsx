"use client";

import { useState, useCallback } from "react";
import { Dropzone } from "./dropzone";
import { UploadQueue } from "./upload-queue";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload, Play, Trash2, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useUpload } from "@/hooks/use-upload";
import { toast } from "sonner";

export function BatchUpload() {
  const {
    queue,
    addToQueue,
    uploadFile,
    uploadAll,
    removeFromQueue,
    clearCompleted,
    clearAll,
  } = useUpload();

  const [isUploading, setIsUploading] = useState(false);

  const handleFilesAccepted = useCallback(
    (files: File[]) => {
      addToQueue(files);
      toast.success(`已添加 ${files.length} 个文件到上传队列`);
    },
    [addToQueue]
  );

  const handleUploadAll = async () => {
    setIsUploading(true);
    try {
      await uploadAll();
      const completed = queue.filter((i) => i.status === "completed").length;
      const errors = queue.filter((i) => i.status === "error").length;
      if (errors > 0) {
        toast.warning(`上传完成：${completed} 成功，${errors} 失败`);
      } else {
        toast.success(`全部 ${completed} 个文件上传完成`);
      }
    } catch (error) {
      toast.error("部分文件上传失败");
    } finally {
      setIsUploading(false);
    }
  };

  const pendingCount = queue.filter((i) => i.status === "pending").length;
  const completedCount = queue.filter((i) => i.status === "completed").length;
  const totalCount = queue.length;
  const overallProgress =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            上传简历
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Dropzone
            onFilesAccepted={handleFilesAccepted}
            maxFiles={10}
            disabled={isUploading}
          />
        </CardContent>
      </Card>

      {queue.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            {/* Overall progress bar */}
            {isUploading && (
              <div className="mb-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">总体进度</span>
                  <span className="font-medium">{overallProgress}%</span>
                </div>
                <Progress value={overallProgress} className="h-2" />
              </div>
            )}

            <UploadQueue
              queue={queue}
              onRemove={removeFromQueue}
              onClearCompleted={clearCompleted}
              onClearAll={clearAll}
            />

            {pendingCount > 0 && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {pendingCount} 个文件等待上传
                </p>
                <Button
                  onClick={handleUploadAll}
                  disabled={isUploading}
                  className="gap-2"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      上传中...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      开始上传 ({pendingCount} 个文件)
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Summary after upload */}
            {!isUploading && completedCount > 0 && pendingCount === 0 && (
              <div className="mt-4 flex items-center justify-between rounded-lg bg-green-50 dark:bg-green-950/20 p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-300">
                    上传完成！共处理 {completedCount} 份简历
                  </span>
                </div>
                <Button variant="outline" size="sm" onClick={clearCompleted}>
                  清除已完成
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
