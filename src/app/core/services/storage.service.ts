import { Injectable } from '@angular/core';
import { TaskCategory, TaskItem, EnergyLevel, PriorityLevel } from '../models/task.model';

const STORAGE_KEY_TASKS = 'rumbo_tasks_v1';
const STORAGE_KEY_THEME = 'rumbo_theme_v1';

const VALID_CATEGORIES = new Set<TaskCategory>(['deep', 'meeting', 'habit', 'admin']);
const VALID_ENERGIES = new Set<EnergyLevel>(['high', 'medium', 'low']);
const VALID_PRIORITIES = new Set<PriorityLevel>([1, 2, 3]);

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  loadTasks(): TaskItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TASKS);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item): item is TaskItem => this.isValidTask(item))
        .map((item) => ({
          ...item,
          scheduledDate:
            item.scheduledDate ??
            (item.scheduledStartHour !== null ? this.getTodayIso() : null),
        }));
    } catch {
      return [];
    }
  }

  saveTasks(tasks: TaskItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    } catch {
      // Ignorar errores de cuota de almacenamiento en modo privado
    }
  }

  loadTheme(): 'dark' | 'light' {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  saveTheme(theme: 'dark' | 'light'): void {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  private isValidTask(item: unknown): item is TaskItem {
    if (typeof item !== 'object' || item === null) return false;
    const t = item as Record<string, unknown>;
    return (
      typeof t['id'] === 'string' &&
      typeof t['title'] === 'string' &&
      t['title'].trim().length > 0 &&
      VALID_CATEGORIES.has(t['category'] as TaskCategory) &&
      typeof t['durationMinutes'] === 'number' &&
      t['durationMinutes'] >= 15 &&
      t['durationMinutes'] <= 480 &&
      VALID_PRIORITIES.has(t['priority'] as PriorityLevel) &&
      VALID_ENERGIES.has(t['energy'] as EnergyLevel) &&
      typeof t['completed'] === 'boolean' &&
      (t['scheduledStartHour'] === null ||
        (typeof t['scheduledStartHour'] === 'number' &&
          t['scheduledStartHour'] >= 0 &&
          t['scheduledStartHour'] < 24)) &&
      (t['scheduledDate'] === undefined ||
        t['scheduledDate'] === null ||
        (typeof t['scheduledDate'] === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(t['scheduledDate']))) &&
      (t['recurrence'] === undefined ||
        t['recurrence'] === null ||
        this.isValidRecurrence(t['recurrence'])) &&
      (t['locked'] === undefined || typeof t['locked'] === 'boolean') &&
      (t['selectedForToday'] === undefined ||
        typeof t['selectedForToday'] === 'boolean') &&
      (t['reminderMinutesBefore'] === undefined ||
        t['reminderMinutesBefore'] === null ||
        (typeof t['reminderMinutesBefore'] === 'number' &&
          t['reminderMinutesBefore'] >= 1 &&
          t['reminderMinutesBefore'] <= 120))
    );
  }

  private isValidRecurrence(rec: unknown): boolean {
    if (typeof rec !== 'object' || rec === null) return false;
    const r = rec as Record<string, unknown>;
    const validDays =
      Array.isArray(r['daysOfWeek']) &&
      r['daysOfWeek'].every(
        (d) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
      );
    const validEnd =
      r['endDate'] === null ||
      (typeof r['endDate'] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r['endDate']));
    return validDays && validEnd;
  }

  private getTodayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
