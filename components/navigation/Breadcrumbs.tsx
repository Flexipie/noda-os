"use client";

import { useStore } from "@/lib/store";
import { ChevronRight, Home } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface BreadcrumbsProps {
  nodeId?: string | null;
}

export function Breadcrumbs({ nodeId }: BreadcrumbsProps) {
  const { getNode } = useStore();
  const router = useRouter();

  // Build breadcrumb path
  const buildPath = (id: string | null | undefined): Array<{ id: string | null; title: string }> => {
    if (!id) return [{ id: null, title: "Home" }];

    const node = getNode(id);
    if (!node) return [{ id: null, title: "Home" }];

    const parent = node.parentId ? buildPath(node.parentId) : [{ id: null, title: "Home" }];
    return [...parent, { id: node.id, title: node.title }];
  };

  const path = buildPath(nodeId);

  const handleClick = (id: string | null) => {
    if (id) {
      router.push(`/node/${id}`);
    } else {
      router.push("/");
    }
  };

  return (
    <div className="flex items-center gap-1">
      {path.map((item, index) => (
        <div key={item.id || "home"} className="flex items-center gap-1">
          {index > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleClick(item.id)}
            className={`px-2 ${
              index === path.length - 1
                ? "font-medium"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {index === 0 && <Home className="h-3 w-3 mr-1" />}
            {item.title}
          </Button>
        </div>
      ))}
    </div>
  );
}
