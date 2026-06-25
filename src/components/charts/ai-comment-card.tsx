"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Sparkles, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

interface AICommentCardProps {
  comment: string;
  className?: string;
  streaming?: boolean;
}

export function AICommentCard({
  comment,
  className,
  streaming = false,
}: AICommentCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(comment);
      setCopied(true);
      toast.success("已复制到剪贴板");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-yellow-500" />
            AI 评语
          </div>
          {comment && !streaming && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleCopy}
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {streaming ? (
          <div className="text-sm leading-relaxed text-muted-foreground">
            {comment}
            <span className="inline-block w-2 h-4 bg-primary ml-0.5 animate-pulse" />
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
            {comment}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
