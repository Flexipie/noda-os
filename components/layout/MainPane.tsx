"use client";

import { ReactNode } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface MainPaneProps {
  children: ReactNode;
}

export function MainPane({ children }: MainPaneProps) {
  const { zenMode } = useStore();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ScrollArea className="flex-1">
        <div
          className={cn(
            "p-6",
            zenMode && "max-w-4xl mx-auto py-12 px-8"
          )}
        >
          {children}
        </div>
      </ScrollArea>
    </div>
  );
}
