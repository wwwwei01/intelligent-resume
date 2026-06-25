"use client";

import { useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { KeyboardShortcut, ShortcutHint } from "@/types";

/**
 * Register keyboard shortcuts. Automatically ignores events from input fields.
 * @param shortcuts - Array of shortcut definitions
 * @param deps - Additional dependency array for the handler (optional)
 */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  const stableShortcuts = useMemo(() => shortcuts, [shortcuts]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in input fields
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }

      for (const shortcut of stableShortcuts) {
        const ctrlMatch = shortcut.ctrl
          ? event.ctrlKey || event.metaKey
          : !(event.ctrlKey || event.metaKey);
        const shiftMatch = shortcut.shift
          ? event.shiftKey
          : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;

        if (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlMatch &&
          shiftMatch &&
          altMatch
        ) {
          event.preventDefault();
          shortcut.action();
          return;
        }
      }
    },
    [stableShortcuts]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}

/**
 * Global navigation shortcuts for the dashboard.
 * Returns the shortcuts array so it can be displayed in help tooltips.
 */
export function useGlobalShortcuts(): KeyboardShortcut[] {
  const router = useRouter();

  const shortcuts: KeyboardShortcut[] = useMemo(
    () => [
      {
        key: "g",
        shift: true,
        action: () => router.push("/"),
        description: "Go to Dashboard",
      },
      {
        key: "u",
        shift: true,
        action: () => router.push("/upload"),
        description: "Go to Upload",
      },
      {
        key: "c",
        shift: true,
        action: () => router.push("/candidates"),
        description: "Go to Candidates",
      },
      {
        key: "j",
        shift: true,
        action: () => router.push("/jobs"),
        description: "Go to Jobs",
      },
      {
        key: "m",
        shift: true,
        action: () => router.push("/compare"),
        description: "Go to Compare",
      },
    ],
    [router]
  );

  useKeyboardShortcuts(shortcuts);

  return shortcuts;
}

/** Shortcut hint definitions for display in the UI */
export const SHORTCUT_HINTS: ShortcutHint[] = [
  { keys: ["Shift", "G"], description: "Dashboard" },
  { keys: ["Shift", "U"], description: "Upload" },
  { keys: ["Shift", "C"], description: "Candidates" },
  { keys: ["Shift", "J"], description: "Jobs" },
  { keys: ["Shift", "M"], description: "Compare" },
];
