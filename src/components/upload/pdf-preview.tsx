"use client";

import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface PDFPreviewProps {
  file: File;
  className?: string;
}

export function PDFPreview({ file, className }: PDFPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const renderPreview = async () => {
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const viewport = page.getViewport({ scale: 0.5 });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        await page.render({
          canvasContext: ctx,
          viewport,
        }).promise;

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };

    renderPreview();

    return () => {
      cancelled = true;
    };
  }, [file]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center rounded bg-muted ${className}`}
      >
        <p className="text-xs text-muted-foreground">预览不可用</p>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {loading && <Skeleton className="absolute inset-0" />}
      <canvas
        ref={canvasRef}
        className={`rounded shadow-sm ${loading ? "invisible" : "visible"}`}
        style={{ maxWidth: "100%", height: "auto" }}
      />
    </div>
  );
}
