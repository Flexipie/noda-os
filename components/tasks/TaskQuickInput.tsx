"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { CreateTaskInput } from "@/lib/types/tasks";

interface TaskQuickInputProps {
  onCreateTask: (input: CreateTaskInput) => Promise<void>;
  autoFocus?: boolean;
}

export function TaskQuickInput({
  onCreateTask,
  autoFocus = false,
}: TaskQuickInputProps) {
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      await onCreateTask({ title: title.trim() });
      setTitle("");
    } catch (error) {
      console.error("Failed to create task:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setTitle("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="What needs to be done?"
        autoFocus={autoFocus}
        disabled={loading}
        className="flex-1"
      />
      <Button type="submit" size="sm" disabled={!title.trim() || loading}>
        <Plus className="h-4 w-4" />
      </Button>
    </form>
  );
}
