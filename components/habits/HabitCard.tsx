"use client";

import { useState } from "react";
import { HabitWithProgress } from "@/lib/types/habits";
import { ProgressRing } from "./ProgressRing";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Flame, Check, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HabitCardProps {
  habit: HabitWithProgress;
  onComplete: (habitId: string) => void;
  onUncomplete: (habitId: string) => void;
  onEdit?: (habitId: string) => void;
  onDelete?: (habitId: string) => void;
  onViewDetails?: (habitId: string) => void;
  compact?: boolean;
}

export function HabitCard({
  habit,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
  onViewDetails,
  compact = false,
}: HabitCardProps) {
  const [isAnimating, setIsAnimating] = useState(false);

  const progressPercentage = habit.targetCount > 0
    ? (habit.completionCount / habit.targetCount) * 100
    : 0;

  const handleToggleComplete = () => {
    if (habit.isCompletedToday) {
      onUncomplete(habit.id);
    } else {
      setIsAnimating(true);
      onComplete(habit.id);
      setTimeout(() => setIsAnimating(false), 600);
    }
  };

  if (compact) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent group transition-colors",
          habit.isCompletedToday && "opacity-60"
        )}
        style={{ borderLeft: `3px solid ${habit.color}` }}
      >
        {/* Progress Ring */}
        <button
          onClick={handleToggleComplete}
          className="flex-shrink-0 focus:outline-none"
        >
          <ProgressRing
            progress={progressPercentage}
            size={32}
            strokeWidth={3}
            color={habit.color}
            className={cn(
              "transition-transform",
              isAnimating && "animate-pulse"
            )}
          >
            {habit.isCompletedToday ? (
              <Check className="h-3 w-3 text-primary" />
            ) : (
              <span className="text-xs font-medium text-muted-foreground">
                {habit.completionCount}
              </span>
            )}
          </ProgressRing>
        </button>

        {/* Habit Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3
              className={cn(
                "text-sm font-medium truncate",
                habit.isCompletedToday && "line-through"
              )}
            >
              {habit.name}
            </h3>
            {habit.currentStreak > 0 && (
              <div className="flex items-center gap-1 text-orange-500">
                <Flame className="h-3 w-3" />
                <span className="text-xs font-bold">{habit.currentStreak}</span>
              </div>
            )}
          </div>
        </div>

        {/* Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <MoreVertical className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onViewDetails && (
              <DropdownMenuItem onClick={() => onViewDetails(habit.id)}>
                View Details
              </DropdownMenuItem>
            )}
            {onEdit && (
              <DropdownMenuItem onClick={() => onEdit(habit.id)}>
                Edit
              </DropdownMenuItem>
            )}
            {onDelete && (
              <DropdownMenuItem
                onClick={() => onDelete(habit.id)}
                className="text-destructive"
              >
                Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <Card
      className={cn(
        "p-4 transition-all duration-300 hover:shadow-md cursor-pointer group",
        habit.isCompletedToday && "bg-accent/50",
        isAnimating && "scale-105 shadow-lg"
      )}
      style={{ borderLeft: `4px solid ${habit.color}` }}
    >
      <div className="flex items-start gap-4">
        {/* Progress Ring */}
        <button
          onClick={handleToggleComplete}
          className="flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full"
        >
          <ProgressRing
            progress={progressPercentage}
            size={56}
            strokeWidth={4}
            color={habit.color}
            className={cn(
              "transition-transform",
              isAnimating && "animate-pulse"
            )}
          >
            {habit.isCompletedToday ? (
              <Check className="h-5 w-5 text-primary" />
            ) : (
              <span className="text-sm font-medium text-muted-foreground">
                {habit.completionCount}/{habit.targetCount}
              </span>
            )}
          </ProgressRing>
        </button>

        {/* Habit Info */}
        <div
          className="flex-1 min-w-0"
          onClick={() => onViewDetails?.(habit.id)}
        >
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium truncate">{habit.name}</h3>
            {habit.currentStreak > 0 && (
              <div className="flex items-center gap-1 text-orange-500">
                <Flame className="h-3 w-3" />
                <span className="text-xs font-bold">{habit.currentStreak}</span>
              </div>
            )}
          </div>

          {habit.description && (
            <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
              {habit.description}
            </p>
          )}

          {/* Tags */}
          {habit.tags && habit.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {habit.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Frequency info */}
          <p className="text-xs text-muted-foreground mt-2">
            {getFrequencyText(habit.frequencyType)}
            {habit.longestStreak > 0 && (
              <span className="ml-2">
                • Best streak: {habit.longestStreak} days
              </span>
            )}
          </p>
        </div>

        {/* Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onViewDetails && (
              <DropdownMenuItem onClick={() => onViewDetails(habit.id)}>
                View Details
              </DropdownMenuItem>
            )}
            {onEdit && (
              <DropdownMenuItem onClick={() => onEdit(habit.id)}>
                Edit
              </DropdownMenuItem>
            )}
            {onDelete && (
              <DropdownMenuItem
                onClick={() => onDelete(habit.id)}
                className="text-destructive"
              >
                Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Card>
  );
}

function getFrequencyText(frequencyType: string): string {
  switch (frequencyType) {
    case "daily":
      return "Daily";
    case "weekly":
      return "Weekly";
    case "specific_days":
      return "Specific days";
    case "custom":
      return "Custom";
    default:
      return "";
  }
}
