"use client";

import { usePomodoroTimer } from "@/hooks/usePomodoroTimer";

/**
 * Provider component that initializes the Pomodoro timer hook
 * This should be placed at the root level of the app
 */
export function PomodoroProvider() {
  usePomodoroTimer();
  return null;
}
