"use client";

import { BatchUpload } from "@/components/upload/batch-upload";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Upload, Zap, Shield } from "lucide-react";

export default function UploadPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">上传简历</h2>
        <p className="text-muted-foreground mt-1">
          支持 PDF 格式，AI 将自动解析提取候选人信息
        </p>
      </div>

      {/* Features */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-muted/50">
          <CardContent className="pt-6 pb-4 px-4 text-center">
            <div className="mx-auto mb-3 rounded-full bg-primary/10 p-2 w-fit">
              <Upload className="h-5 w-5 text-primary" />
            </div>
            <h3 className="font-medium text-sm">批量上传</h3>
            <p className="text-xs text-muted-foreground mt-1">
              支持同时上传最多 10 份 PDF 简历
            </p>
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="pt-6 pb-4 px-4 text-center">
            <div className="mx-auto mb-3 rounded-full bg-yellow-100 dark:bg-yellow-900/30 p-2 w-fit">
              <Zap className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <h3 className="font-medium text-sm">AI 解析</h3>
            <p className="text-xs text-muted-foreground mt-1">
              自动提取姓名、技能、经历等结构化信息
            </p>
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="pt-6 pb-4 px-4 text-center">
            <div className="mx-auto mb-3 rounded-full bg-green-100 dark:bg-green-900/30 p-2 w-fit">
              <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="font-medium text-sm">安全存储</h3>
            <p className="text-xs text-muted-foreground mt-1">
              PDF 文件本地安全存储，数据完全可控
            </p>
          </CardContent>
        </Card>
      </div>

      <BatchUpload />
    </div>
  );
}
