import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Calendar, AlertCircle } from "lucide-react";
import { format, isToday, isTomorrow, isPast, formatDistanceToNow } from "date-fns";

interface TaskDueBadgeProps {
  date: Date;
  compact?: boolean;
}

export function TaskDueBadge({ date, compact = false }: TaskDueBadgeProps) {
  const dueDate = new Date(date);
  const overdue = isPast(dueDate) && !isToday(dueDate);

  let dateText: string;
  if (isToday(dueDate)) {
    dateText = "Today";
  } else if (isTomorrow(dueDate)) {
    dateText = "Tomorrow";
  } else if (overdue) {
    dateText = `${formatDistanceToNow(dueDate)} ago`;
  } else {
    dateText = format(dueDate, "MMM d");
  }

  return (
    <Badge
      variant={overdue ? "destructive" : "outline"}
      className={cn(
        "flex items-center gap-1",
        compact ? "text-xs px-2 py-0" : "text-sm"
      )}
    >
      {overdue ? (
        <AlertCircle className="h-3 w-3" />
      ) : (
        <Calendar className="h-3 w-3" />
      )}
      {dateText}
    </Badge>
  );
}
