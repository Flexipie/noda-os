import { Folder, FileText, CheckSquare } from "lucide-react";
import type { Node } from "@/lib/types";

interface NodeIconProps {
  type: Node["type"];
  className?: string;
}

export function NodeIcon({ type, className = "h-4 w-4" }: NodeIconProps) {
  switch (type) {
    case "folder":
      return <Folder className={className} />;
    case "file":
      return <FileText className={className} />;
    default:
      return <FileText className={className} />;
  }
}
