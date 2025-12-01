"use client";

import { Button } from "@/components/ui/button";
import { Search, Network } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { SyncIndicator } from "@/components/sync/SyncIndicator";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { PomodoroTimer } from "@/components/pomodoro/PomodoroTimer";
import { useStore } from "@/lib/store";
import { useRouter, usePathname } from "next/navigation";

export function TopBar() {
  const { setCommandPaletteOpen, currentParentId, addNode, zenMode } = useStore();
  const router = useRouter();
  const pathname = usePathname();

  // Extract nodeId from pathname if on node detail page
  const nodeId = pathname.startsWith("/node/") ? pathname.split("/")[2] : null;

  // Minimal zen mode version - just breadcrumbs centered
  if (zenMode) {
    return (
      <div className="h-14 border-b bg-background flex items-center justify-center px-4">
        <Breadcrumbs nodeId={nodeId} />
      </div>
    );
  }

  return (
    <div className="h-14 border-b bg-background flex items-center justify-between px-4">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-2">
        <Breadcrumbs nodeId={nodeId} />
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        <PomodoroTimer />
        <div className="h-6 w-px bg-border mx-1" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCommandPaletteOpen(true)}
        >
          <Search className="h-4 w-4 mr-2" />
          Search
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/graph")}
        >
          <Network className="h-4 w-4 mr-2" />
          Graph
        </Button>
        <div className="h-6 w-px bg-border mx-1" />
        <SyncIndicator />
        <ThemeToggle />
        <UserButton
          afterSignOutUrl="/sign-in"
          appearance={{
            elements: {
              avatarBox: "h-8 w-8"
            }
          }}
        />
      </div>
    </div>
  );
}
