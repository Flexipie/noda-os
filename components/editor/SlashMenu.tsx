/**
 * Slash menu component for block insertion commands
 * Appears when user types "/" in the editor
 */

"use client";

import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { SlashCommand } from "@/lib/editor/slash-commands";

export interface SlashMenuProps {
  items: SlashCommand[];
  command: (item: SlashCommand) => void;
}

export interface SlashMenuRef {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

export const SlashMenu = forwardRef<SlashMenuRef, SlashMenuProps>(
  ({ items, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    // Reset selection when items change
    useEffect(() => {
      setSelectedIndex(0);
    }, [items]);

    // Handle keyboard navigation
    const onKeyDown = (event: KeyboardEvent): boolean => {
      if (event.key === "ArrowUp") {
        setSelectedIndex((selectedIndex + items.length - 1) % items.length);
        return true;
      }

      if (event.key === "ArrowDown") {
        setSelectedIndex((selectedIndex + 1) % items.length);
        return true;
      }

      if (event.key === "Enter") {
        const item = items[selectedIndex];
        if (item) {
          command(item);
        }
        return true;
      }

      return false;
    };

    // Expose keyboard handler to parent
    useImperativeHandle(ref, () => ({
      onKeyDown,
    }));

    if (items.length === 0) {
      return (
        <div className="bg-popover border border-border rounded-lg shadow-lg p-2 min-w-[240px]">
          <div className="text-sm text-muted-foreground px-2 py-1">
            No results
          </div>
        </div>
      );
    }

    return (
      <div className="bg-popover border border-border rounded-lg shadow-lg p-1 min-w-[240px] max-h-[300px] overflow-y-auto">
        {items.map((item, index) => (
          <button
            key={item.title}
            onClick={() => command(item)}
            className={`
              w-full text-left px-3 py-2 rounded-md transition-colors
              flex items-start gap-3
              ${
                index === selectedIndex
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent hover:text-accent-foreground"
              }
            `}
            onMouseEnter={() => setSelectedIndex(index)}
          >
            <span className="text-lg leading-none mt-0.5 flex-shrink-0">
              {item.icon}
            </span>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm">{item.title}</div>
              <div className="text-xs text-muted-foreground line-clamp-1">
                {item.description}
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  }
);

SlashMenu.displayName = "SlashMenu";
