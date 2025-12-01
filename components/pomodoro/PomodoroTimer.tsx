"use client";

import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";

export function PomodoroTimer() {
  const { pomodoroState, startPomodoro, pausePomodoro, resumePomodoro, resetPomodoro, skipPomodoro } = useStore();

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Get color based on mode
  const getModeColor = () => {
    switch (pomodoroState.mode) {
      case "work":
        return "text-red-500";
      case "shortBreak":
        return "text-green-500";
      case "longBreak":
        return "text-blue-500";
      default:
        return "text-muted-foreground";
    }
  };

  // Get mode label
  const getModeLabel = () => {
    switch (pomodoroState.mode) {
      case "work":
        return "Work";
      case "shortBreak":
        return "Short Break";
      case "longBreak":
        return "Long Break";
      default:
        return "Idle";
    }
  };

  // If idle, show start button
  if (pomodoroState.mode === "idle") {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={startPomodoro}
        className="gap-2"
      >
        <Play className="h-4 w-4" />
        Start Pomodoro
      </Button>
    );
  }

  // Show compact timer
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2">
        <span className={cn("text-sm font-mono font-medium", getModeColor())}>
          {formatTime(pomodoroState.timeRemaining)}
        </span>
        <span className="text-xs text-muted-foreground">
          {getModeLabel()} #{pomodoroState.completedPomodoros}
        </span>
      </div>

      <div className="flex items-center gap-1">
        {pomodoroState.isRunning ? (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={pausePomodoro}
            title="Pause"
          >
            <Pause className="h-3 w-3" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={resumePomodoro}
            title="Resume"
          >
            <Play className="h-3 w-3" />
          </Button>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={skipPomodoro}
          title="Skip"
        >
          <SkipForward className="h-3 w-3" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={resetPomodoro}
          title="Reset"
        >
          <RotateCcw className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
