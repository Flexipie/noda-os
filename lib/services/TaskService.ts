import {
  createTask as dbCreateTask,
  getTask,
  getAllTasks,
  getTasksByStatus,
  getTasksByPriority,
  getTasksDueBy,
  getOverdueTasks,
  getTasksByTag,
  getSubtasks,
  getLinkedTasks,
  updateTask as dbUpdateTask,
  deleteTask as dbDeleteTask,
  toggleTaskStatus as dbToggleTaskStatus,
} from "@/lib/db";
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  TaskView,
  TaskPriority,
  TaskStatus,
} from "@/lib/types/tasks";
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  isToday,
  isThisWeek,
  isBefore,
  addDays,
  addWeeks,
  addMonths,
} from "date-fns";

export class TaskService {
  /**
   * Create a new task
   */
  static async createTask(
    userId: string,
    input: CreateTaskInput
  ): Promise<Task> {
    const task = await dbCreateTask({
      userId,
      title: input.title,
      description: input.description,
      priority: input.priority || 'medium',
      status: input.status || 'todo',
      dueDate: input.dueDate,
      estimatedMinutes: input.estimatedMinutes,
      recurrence: input.recurrence || 'none',
      recurrenceConfig: input.recurrenceConfig,
      parentTaskId: input.parentTaskId,
      linkedNodeIds: input.linkedNodeIds || [],
      projectTag: input.projectTag,
      tags: input.tags || [],
      orderIndex: 0, // Will be updated by sorting
      isArchived: false,
    });

    return task;
  }

  /**
   * Update an existing task
   */
  static async updateTask(
    id: string,
    updates: UpdateTaskInput
  ): Promise<void> {
    await dbUpdateTask(id, updates);
  }

  /**
   * Delete a task and all its subtasks
   */
  static async deleteTask(id: string): Promise<void> {
    await dbDeleteTask(id);
  }

  /**
   * Toggle task completion status
   */
  static async toggleTaskStatus(id: string): Promise<void> {
    await dbToggleTaskStatus(id);
  }

  /**
   * Get all tasks organized into smart views
   */
  static async getTaskViews(userId: string): Promise<TaskView> {
    const allTasks = await getAllTasks(userId);
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);

    // Filter non-archived, non-done tasks
    const activeTasks = allTasks.filter(
      (task) => !task.isArchived && task.status !== 'done'
    );

    // Today: due today + overdue
    const today = activeTasks.filter(
      (task) =>
        task.dueDate &&
        ((task.dueDate >= todayStart && task.dueDate <= todayEnd) ||
          task.dueDate < todayStart)
    );

    // This week: due this week (excluding overdue)
    const thisWeek = activeTasks.filter(
      (task) =>
        task.dueDate &&
        task.dueDate >= weekStart &&
        task.dueDate <= weekEnd &&
        task.dueDate >= todayStart
    );

    // Overdue: past due date
    const overdue = activeTasks.filter(
      (task) => task.dueDate && task.dueDate < todayStart
    );

    // By priority
    const byPriority: Record<TaskPriority, Task[]> = {
      high: activeTasks.filter((task) => task.priority === 'high'),
      medium: activeTasks.filter((task) => task.priority === 'medium'),
      low: activeTasks.filter((task) => task.priority === 'low'),
    };

    // By project
    const byProject: Record<string, Task[]> = {};
    activeTasks.forEach((task) => {
      if (task.projectTag) {
        if (!byProject[task.projectTag]) {
          byProject[task.projectTag] = [];
        }
        byProject[task.projectTag].push(task);
      }
    });

    // Completed
    const completed = allTasks
      .filter((task) => task.status === 'done' && !task.isArchived)
      .sort((a, b) => {
        if (!a.completedAt || !b.completedAt) return 0;
        return b.completedAt.getTime() - a.completedAt.getTime();
      });

    return {
      today: this.sortTasks(today),
      thisWeek: this.sortTasks(thisWeek),
      overdue: this.sortTasks(overdue),
      byPriority: {
        high: this.sortTasks(byPriority.high),
        medium: this.sortTasks(byPriority.medium),
        low: this.sortTasks(byPriority.low),
      },
      byProject,
      completed,
    };
  }

  /**
   * Get tasks for today (including overdue)
   */
  static async getTasksForToday(userId: string): Promise<Task[]> {
    const allTasks = await getAllTasks(userId);
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    return allTasks
      .filter(
        (task) =>
          !task.isArchived &&
          task.status !== 'done' &&
          task.dueDate &&
          (task.dueDate <= todayEnd || task.dueDate < todayStart)
      )
      .sort((a, b) => this.compareTaskPriority(a, b));
  }

  /**
   * Get tasks for this week
   */
  static async getTasksForWeek(userId: string): Promise<Task[]> {
    const allTasks = await getAllTasks(userId);
    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);

    return allTasks
      .filter(
        (task) =>
          !task.isArchived &&
          task.status !== 'done' &&
          task.dueDate &&
          task.dueDate >= weekStart &&
          task.dueDate <= weekEnd
      )
      .sort((a, b) => this.compareTaskPriority(a, b));
  }

  /**
   * Filter tasks based on criteria
   */
  static async filterTasks(
    userId: string,
    filters: TaskFilters
  ): Promise<Task[]> {
    let tasks = await getAllTasks(userId);

    if (filters.status && filters.status.length > 0) {
      tasks = tasks.filter((task) => filters.status!.includes(task.status));
    }

    if (filters.priority && filters.priority.length > 0) {
      tasks = tasks.filter((task) => filters.priority!.includes(task.priority));
    }

    if (filters.tags && filters.tags.length > 0) {
      tasks = tasks.filter((task) =>
        filters.tags!.some((tag) => task.tags.includes(tag))
      );
    }

    if (filters.projectTag !== undefined) {
      tasks = tasks.filter((task) => task.projectTag === filters.projectTag);
    }

    if (filters.dueDateFrom) {
      tasks = tasks.filter(
        (task) => task.dueDate && task.dueDate >= filters.dueDateFrom!
      );
    }

    if (filters.dueDateTo) {
      tasks = tasks.filter(
        (task) => task.dueDate && task.dueDate <= filters.dueDateTo!
      );
    }

    if (filters.hasSubtasks !== undefined) {
      const tasksWithSubtasks = new Set<string>();
      for (const task of tasks) {
        const subtasks = await getSubtasks(task.id);
        if (subtasks.length > 0) {
          tasksWithSubtasks.add(task.id);
        }
      }
      tasks = tasks.filter((task) =>
        filters.hasSubtasks
          ? tasksWithSubtasks.has(task.id)
          : !tasksWithSubtasks.has(task.id)
      );
    }

    if (filters.hasLinkedNodes !== undefined) {
      tasks = tasks.filter((task) =>
        filters.hasLinkedNodes
          ? task.linkedNodeIds.length > 0
          : task.linkedNodeIds.length === 0
      );
    }

    return this.sortTasks(tasks);
  }

  /**
   * Add subtask to a parent task
   */
  static async addSubtask(
    userId: string,
    parentId: string,
    title: string
  ): Promise<Task> {
    const parent = await getTask(parentId);
    if (!parent) {
      throw new Error('Parent task not found');
    }

    const subtasks = await getSubtasks(parentId);
    const maxOrder = subtasks.reduce(
      (max, task) => Math.max(max, task.orderIndex),
      0
    );

    return this.createTask(userId, {
      title,
      priority: parent.priority,
      parentTaskId: parentId,
      orderIndex: maxOrder + 1,
    });
  }

  /**
   * Link task to a node (note/folder)
   */
  static async linkTaskToNode(taskId: string, nodeId: string): Promise<void> {
    const task = await getTask(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    if (!task.linkedNodeIds.includes(nodeId)) {
      await dbUpdateTask(taskId, {
        linkedNodeIds: [...task.linkedNodeIds, nodeId],
      });
    }
  }

  /**
   * Unlink task from a node
   */
  static async unlinkTaskFromNode(
    taskId: string,
    nodeId: string
  ): Promise<void> {
    const task = await getTask(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    await dbUpdateTask(taskId, {
      linkedNodeIds: task.linkedNodeIds.filter((id) => id !== nodeId),
    });
  }

  /**
   * Handle recurring task completion
   * Creates next occurrence if task is recurring
   */
  static async completeRecurringTask(taskId: string): Promise<Task | null> {
    const task = await getTask(taskId);
    if (!task || task.recurrence === 'none') {
      return null;
    }

    // Calculate next due date based on recurrence
    let nextDueDate: Date | null = null;
    const currentDue = task.dueDate || new Date();

    switch (task.recurrence) {
      case 'daily':
        nextDueDate = addDays(currentDue, task.recurrenceConfig?.interval || 1);
        break;
      case 'weekly':
        nextDueDate = addWeeks(currentDue, task.recurrenceConfig?.interval || 1);
        break;
      case 'monthly':
        nextDueDate = addMonths(currentDue, task.recurrenceConfig?.interval || 1);
        break;
      case 'custom':
        // Handle custom recurrence based on config
        if (task.recurrenceConfig) {
          nextDueDate = addDays(currentDue, task.recurrenceConfig.interval);
        }
        break;
    }

    if (nextDueDate) {
      // Check if we've reached the end date
      if (task.recurrenceConfig?.endDate && nextDueDate > task.recurrenceConfig.endDate) {
        return null;
      }

      // Create next occurrence
      return this.createTask(task.userId, {
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: nextDueDate,
        estimatedMinutes: task.estimatedMinutes,
        recurrence: task.recurrence,
        recurrenceConfig: task.recurrenceConfig,
        parentTaskId: task.parentTaskId,
        linkedNodeIds: task.linkedNodeIds,
        projectTag: task.projectTag,
        tags: task.tags,
      });
    }

    return null;
  }

  /**
   * Sort tasks by priority (high -> medium -> low) and due date
   */
  private static sortTasks(tasks: Task[]): Task[] {
    return tasks.sort((a, b) => {
      // First sort by status (in_progress first, then todo, then blocked)
      const statusOrder: Record<TaskStatus, number> = {
        in_progress: 0,
        todo: 1,
        blocked: 2,
        done: 3,
      };
      if (statusOrder[a.status] !== statusOrder[b.status]) {
        return statusOrder[a.status] - statusOrder[b.status];
      }

      // Then by priority
      const priorityDiff = this.compareTaskPriority(a, b);
      if (priorityDiff !== 0) return priorityDiff;

      // Then by due date (soonest first)
      if (a.dueDate && b.dueDate) {
        return a.dueDate.getTime() - b.dueDate.getTime();
      }
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;

      // Finally by creation date (newest first)
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }

  /**
   * Compare task priorities (returns negative if a < b, positive if a > b)
   */
  private static compareTaskPriority(a: Task, b: Task): number {
    const priorityOrder: Record<TaskPriority, number> = {
      high: 0,
      medium: 1,
      low: 2,
    };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  }
}
