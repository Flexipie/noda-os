export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';

export interface RecurrenceConfig {
  interval: number; // Every N days/weeks/months
  daysOfWeek?: number[]; // For weekly: [0,1,2,3,4,5,6] (Sunday = 0)
  endDate?: Date | null;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;

  // Core properties
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: Date | null;
  estimatedMinutes?: number | null;

  // Recurrence
  recurrence: TaskRecurrence;
  recurrenceConfig?: RecurrenceConfig | null;

  // Relationships
  parentTaskId?: string | null; // For subtasks
  linkedNodeIds: string[]; // Connect to notes/folders
  projectTag?: string | null; // Quick project grouping
  tags: string[];

  // Organization
  orderIndex: number;

  // Metadata
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  isArchived: boolean;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: Date | null;
  estimatedMinutes?: number | null;
  recurrence?: TaskRecurrence;
  recurrenceConfig?: RecurrenceConfig | null;
  parentTaskId?: string | null;
  linkedNodeIds?: string[];
  projectTag?: string | null;
  tags?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: Date | null;
  estimatedMinutes?: number | null;
  recurrence?: TaskRecurrence;
  recurrenceConfig?: RecurrenceConfig | null;
  parentTaskId?: string | null;
  linkedNodeIds?: string[];
  projectTag?: string | null;
  tags?: string[];
  orderIndex?: number;
  completedAt?: Date | null;
  isArchived?: boolean;
}

export interface TaskFilters {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  tags?: string[];
  projectTag?: string | null;
  dueDateFrom?: Date | null;
  dueDateTo?: Date | null;
  hasSubtasks?: boolean;
  hasLinkedNodes?: boolean;
}

export interface TaskView {
  today: Task[];
  thisWeek: Task[];
  overdue: Task[];
  byPriority: Record<TaskPriority, Task[]>;
  byProject: Record<string, Task[]>;
  completed: Task[];
}
