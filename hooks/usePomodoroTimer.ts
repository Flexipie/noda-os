"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";

/**
 * Hook to manage the Pomodoro timer countdown
 * Handles ticking, notifications, and sound
 */
export function usePomodoroTimer() {
  const { pomodoroState, pomodoroSettings, tickPomodoro } = useStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousModeRef = useRef(pomodoroState.mode);

  // Handle mode changes for notifications
  useEffect(() => {
    if (previousModeRef.current !== pomodoroState.mode && pomodoroState.mode !== "idle") {
      // Mode changed - show notification
      showNotification();

      // Play sound if enabled
      if (pomodoroSettings.soundEnabled) {
        playSound();
      }
    }
    previousModeRef.current = pomodoroState.mode;
  }, [pomodoroState.mode, pomodoroSettings.soundEnabled]);

  // Handle timer ticking
  useEffect(() => {
    if (pomodoroState.isRunning) {
      intervalRef.current = setInterval(() => {
        tickPomodoro();
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [pomodoroState.isRunning, tickPomodoro]);

  const showNotification = () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    // Request permission if not granted
    if (Notification.permission === "default") {
      Notification.requestPermission();
      return;
    }

    if (Notification.permission === "granted") {
      const title =
        pomodoroState.mode === "work"
          ? "Time to Work!"
          : pomodoroState.mode === "shortBreak"
          ? "Short Break"
          : "Long Break";

      const body =
        pomodoroState.mode === "work"
          ? "Start focusing on your task"
          : "Take a break and relax";

      new Notification(title, {
        body,
        icon: "/icon.png",
        tag: "pomodoro",
      });
    }
  };

  const playSound = () => {
    // Simple beep sound using Web Audio API
    try {
      const audioContext = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = "sine";

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.5
      );

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.error("Error playing sound:", error);
    }
  };

  return {
    pomodoroState,
    pomodoroSettings,
  };
}
