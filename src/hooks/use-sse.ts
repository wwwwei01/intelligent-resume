"use client";

import { useState, useCallback, useRef, useEffect } from "react";

export interface SSEState<T> {
  data: T | null;
  error: string | null;
  isConnected: boolean;
  isComplete: boolean;
}

export interface SSEOptions<T> {
  /** URL for the SSE endpoint */
  url: string;
  /** Request body for POST-based SSE */
  body?: Record<string, unknown>;
  /** Custom event parser. Default parses "data:" lines as JSON. */
  parseEvent?: (line: string) => T | null;
  /** Called on each parsed event */
  onEvent?: (event: T) => void;
  /** Called when the stream completes (receives "complete" event) */
  onComplete?: () => void;
  /** Called on error */
  onError?: (error: string) => void;
  /** Whether to auto-connect on mount (default: false) */
  autoConnect?: boolean;
}

/**
 * Generic hook for consuming Server-Sent Events (SSE) streams.
 * Supports both GET-based EventSource and POST-based fetch streaming.
 *
 * @example
 * ```tsx
 * const { connect, disconnect, state } = useSSE<ParseSSEEvent>({
 *   url: `/api/parse/${id}`,
 *   onEvent: (event) => console.log(event),
 *   onComplete: () => toast.success("Done"),
 * });
 * ```
 */
export function useSSE<T>(options: SSEOptions<T>) {
  const {
    url,
    body,
    parseEvent,
    onEvent,
    onComplete,
    onError,
    autoConnect = false,
  } = options;

  const [state, setState] = useState<SSEState<T>>({
    data: null,
    error: null,
    isConnected: false,
    isComplete: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const onEventRef = useRef(onEvent);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);

  // Keep refs up to date
  useEffect(() => {
    onEventRef.current = onEvent;
    onCompleteRef.current = onComplete;
    onErrorRef.current = onError;
  }, [onEvent, onComplete, onError]);

  const defaultParseEvent = useCallback((line: string): T | null => {
    if (line.startsWith("data: ")) {
      try {
        return JSON.parse(line.slice(6)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }, []);

  const parser = parseEvent || defaultParseEvent;

  const connect = useCallback(async () => {
    // Abort any existing connection
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setState({
      data: null,
      error: null,
      isConnected: true,
      isComplete: false,
    });

    try {
      const fetchOptions: RequestInit = {
        signal: controller.signal,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        method: body ? "POST" : "GET",
        body: body ? JSON.stringify(body) : undefined,
      };

      const response = await fetch(url, fetchOptions);

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Request failed");
        throw new Error(errorText);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          const event = parser(trimmed);
          if (event) {
            setState((prev) => ({
              ...prev,
              data: event,
            }));
            onEventRef.current?.(event);

            // Check for completion
            const eventObj = event as Record<string, unknown>;
            if (eventObj.type === "complete") {
              setState((prev) => ({
                ...prev,
                isConnected: false,
                isComplete: true,
              }));
              onCompleteRef.current?.();
              return;
            }
            if (eventObj.type === "error") {
              const errorMsg = (eventObj.message as string) || "Stream error";
              setState((prev) => ({
                ...prev,
                error: errorMsg,
                isConnected: false,
              }));
              onErrorRef.current?.(errorMsg);
              return;
            }
          }
        }
      }

      // Stream ended without explicit completion
      setState((prev) => ({
        ...prev,
        isConnected: false,
        isComplete: true,
      }));
      onCompleteRef.current?.();
    } catch (err: unknown) {
      if (controller.signal.aborted) return; // Intentional abort

      const errorMsg =
        err instanceof Error ? err.message : "Connection failed";
      setState((prev) => ({
        ...prev,
        error: errorMsg,
        isConnected: false,
      }));
      onErrorRef.current?.(errorMsg);
    }
  }, [url, body, parser]);

  const disconnect = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      isConnected: false,
    }));
  }, []);

  const reset = useCallback(() => {
    disconnect();
    setState({
      data: null,
      error: null,
      isConnected: false,
      isComplete: false,
    });
  }, [disconnect]);

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConnect]);

  return {
    ...state,
    connect,
    disconnect,
    reset,
  };
}
