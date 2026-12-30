import { api } from "./client";

export type TaskRecurrence =
  | "once"
  | "daily"
  | "weekdays"
  | "weekends"
  | "specific_days";

export type TaskPayload = {
  title: string;
  category?: string;
  icon?: string;
  recurrence?: TaskRecurrence | string;
  recurrence_type?: string;
  time_of_day?: string | null;
  specific_days?: number[];
  notes?: string | null;
  duration_minutes?: number | null;
};

export type TaskItem = {
  id: number;
  owner_id: number;
  title: string;
  category?: string;
  icon?: string;
  recurrence_type?: string;
  recurrence?: string;
  time_of_day?: string | null;
  specific_days?: number[];
  notes?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

/**
 * Normalizes a task payload before it's sent to the API.
 *
 * Deliberately only transforms a field if the caller actually included that
 * *key* (checked with `in`, not `!== undefined` — a key can be present with
 * an explicit `undefined` value, e.g. "clear this field", and that's still
 * a key the caller meant to touch). This matters because `updateTask` is
 * also used for partial patches (e.g. EditTaskDialog only sends
 * title/category/icon/time) — unconditionally defaulting `recurrence_type`
 * to "daily" and `category` to "Other" whenever they weren't part of *that
 * particular* update used to silently reset a task's actual
 * recurrence/category on every unrelated partial edit.
 */
function sanitizePayload(payload: TaskPayload): TaskPayload {
  const sanitized: TaskPayload = { ...payload };

  if ("recurrence_type" in payload || "recurrence" in payload) {
    const recurrence = payload.recurrence_type || payload.recurrence || "daily";
    sanitized.recurrence_type = recurrence === "once" ? "one_time" : recurrence;
  }

  if ("category" in payload) {
    sanitized.category = payload.category
      ? payload.category.charAt(0).toUpperCase() + payload.category.slice(1)
      : "Other";
  }

  if ("time_of_day" in payload) {
    sanitized.time_of_day = payload.time_of_day ? payload.time_of_day.slice(0, 5) : null;
  }

  return sanitized;
}

export const tasksApi = {
  getTasks: () => api.get<{ tasks: TaskItem[] }>("/tasks"),

  createTask: (payload: TaskPayload) =>
    api.post<{ task: TaskItem }>("/tasks", sanitizePayload(payload)),

  updateTask: (id: number, payload: Partial<TaskPayload>) =>
    api.patch<{ task: TaskItem }>(`/tasks/${id}`, sanitizePayload(payload as TaskPayload)),

  deleteTask: (id: number) => api.delete<{ message: string }>(`/tasks/${id}`),

  toggleTask: (id: number) =>
    api.post<{ task_id: number; status: string; completed_at: string | null }>(`/tasks/${id}/toggle`),

  batchCreateTasks: async (tasks: TaskPayload[]): Promise<TaskItem[]> => {
    const sanitized = tasks.map(sanitizePayload);
    const response = await api.post<{ tasks: TaskItem[] }>("/tasks/batch", { tasks: sanitized });

    return response.tasks;
  },
};
