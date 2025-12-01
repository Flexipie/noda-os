"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Command } from "cmdk";
import { useStore } from "@/lib/store";
import { getSuggestions, type Suggestion } from "@/lib/commands/suggestions";
import { parseCommand } from "@/lib/commands/parser";
import { executeCommand, type ExecutionResult } from "@/lib/commands/executor";
import { useRouter } from "next/navigation";
import * as Icons from "lucide-react";

interface SmartCommandInputProps {
  value: string;
  onValueChange: (value: string) => void;
  onExecute?: (result: ExecutionResult) => void;
  onClose?: () => void;
}

export function SmartCommandInput({
  value,
  onValueChange,
  onExecute,
  onClose,
}: SmartCommandInputProps) {
  const { nodes, addNode, updateNode, deleteNode, moveNode, currentParentId } = useStore();
  const router = useRouter();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update suggestions when input changes
  useEffect(() => {
    const newSuggestions = getSuggestions(value, nodes, currentParentId ?? null);
    setSuggestions(newSuggestions);
    setSelectedIndex(0);
  }, [value, nodes, currentParentId]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === "Tab") {
        e.preventDefault();
        // Autocomplete with selected suggestion only if there are suggestions
        if (suggestions.length > 0 && suggestions[selectedIndex]) {
          onValueChange(suggestions[selectedIndex].completion);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        // If there's a selected suggestion that looks complete (not ending with space), use it
        // Otherwise use the current value
        const valueToExecute = suggestions[selectedIndex] &&
                               !suggestions[selectedIndex].completion.endsWith(" ")
          ? suggestions[selectedIndex].completion
          : value;
        console.log("[SmartCommandInput] Enter pressed, executing:", valueToExecute);
        handleExecute(valueToExecute);
      }
    },
    [suggestions, selectedIndex, onValueChange, value]
  );

  // Execute command
  const handleExecute = async (commandValue?: string) => {
    if (isExecuting) return;

    const valueToExecute = commandValue ?? value;
    console.log("[SmartCommandInput] handleExecute called with value:", valueToExecute);
    const parsedCommand = parseCommand(valueToExecute);
    if (!parsedCommand) {
      // Can't parse - show error
      onExecute?.({
        success: false,
        error: "Could not understand command. Try using Tab to autocomplete.",
      });
      return;
    }

    setIsExecuting(true);

    try {
      const result = await executeCommand(parsedCommand, {
        nodes,
        currentFolderId: currentParentId ?? null,
        addNode,
        updateNode,
        deleteNode,
        moveNode,
        navigate: (path: string) => router.push(path),
      });

      // Handle confirmation requirement
      if (result.requiresConfirmation && result.onConfirm) {
        const confirmed = window.confirm(result.confirmationMessage || "Confirm action?");
        if (confirmed) {
          const confirmResult = await result.onConfirm();
          onExecute?.(confirmResult);

          if (confirmResult.success) {
            onClose?.();
          }
        }
      } else {
        onExecute?.(result);

        if (result.success) {
          // Navigate if nodeId is provided (for create/navigate commands)
          if (result.nodeId && parsedCommand.action === "create") {
            router.push(`/node/${result.nodeId}`);
          }
          onClose?.();
        }
      }
    } catch (error) {
      console.error("Command execution error:", error);
      onExecute?.({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsExecuting(false);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion: Suggestion) => {
    console.log("[SmartCommandInput] Suggestion clicked:", suggestion);
    if (suggestion.type === "command" && suggestion.completion.endsWith(" ")) {
      // For incomplete commands, just update the input
      console.log("[SmartCommandInput] Setting incomplete value:", suggestion.completion);
      onValueChange(suggestion.completion);
      inputRef.current?.focus();
    } else {
      // For complete suggestions, execute immediately with the completion value
      console.log("[SmartCommandInput] Executing with value:", suggestion.completion);
      onValueChange(suggestion.completion);
      // Pass the completion value directly to avoid state update timing issues
      setTimeout(() => handleExecute(suggestion.completion), 50);
    }
  };

  // Get icon component
  const getIcon = (iconName?: string) => {
    if (!iconName) return null;
    const Icon = (Icons as any)[iconName];
    return Icon ? <Icon className="h-4 w-4" /> : null;
  };

  return (
    <div className="flex flex-col">
      <Command.Input
        ref={inputRef}
        value={value}
        onValueChange={onValueChange}
        onKeyDown={handleKeyDown}
        placeholder="Type a command or search..."
        className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        autoFocus
      />

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <Command.List className="max-h-[300px] overflow-y-auto">
          <Command.Group>
            {suggestions.map((suggestion, index) => (
              <Command.Item
                key={suggestion.id}
                value={suggestion.id}
                onSelect={() => handleSuggestionClick(suggestion)}
                className={`relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none ${
                  index === selectedIndex
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent hover:text-accent-foreground"
                } data-[disabled]:pointer-events-none data-[disabled]:opacity-50`}
              >
                {getIcon(suggestion.icon)}
                <div className="ml-2 flex-1">
                  <div>{suggestion.display}</div>
                  {suggestion.description && (
                    <div className="text-xs text-muted-foreground">
                      {suggestion.description}
                    </div>
                  )}
                </div>
                {index === selectedIndex && (
                  <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                    <span className="text-xs">↵</span>
                  </kbd>
                )}
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      )}

      {/* Command hint */}
      {value && suggestions.length === 0 && (
        <div className="px-2 py-2 text-xs text-muted-foreground">
          Press Enter to execute, or try a different command
        </div>
      )}
    </div>
  );
}
