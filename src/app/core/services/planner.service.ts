import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  DayCapacityStatus,
  EnergyLevel,
  FocusPreference,
  PriorityLevel,
  RecurrenceRule,
  SLOT_STEP_MINUTES,
  TIMELINE_END_HOUR,
  TIMELINE_START_HOUR,
  TaskCategory,
  TaskItem,
} from '../models/task.model';
import { StorageService } from './storage.service';
import { ReminderService } from './reminder.service';

@Injectable({
  providedIn: 'root',
})
export class PlannerService {
  private readonly storage = inject(StorageService);
  readonly reminder = inject(ReminderService);

  readonly tasks = signal<TaskItem[]>(this.storage.loadTasks());
  readonly theme = signal<'dark' | 'light'>(this.storage.loadTheme());
  readonly selectedDate = signal<string>(this.getTodayIso());
  readonly focusPreference = signal<FocusPreference>('morning');
  readonly statusMessage = signal<string | null>(null);

  readonly inboxTasks = computed(() =>
    this.tasks().filter((t) => t.scheduledStartHour === null)
  );

  readonly scheduledTasks = computed(() =>
    this.getTasksForDate(this.selectedDate())
  );

  readonly dayCapacity = computed<DayCapacityStatus>(() => {
    const availableMinutes = (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 60;
    const totalScheduledMinutes = this.scheduledTasks().reduce(
      (acc, t) => acc + t.durationMinutes,
      0
    );
    const utilizationPercent = Math.min(
      100,
      Math.round((totalScheduledMinutes / availableMinutes) * 100)
    );
    return {
      isOverloaded: totalScheduledMinutes > availableMinutes,
      totalScheduledMinutes,
      availableMinutes,
      utilizationPercent,
    };
  });

  constructor() {
    effect(() => {
      this.storage.saveTasks(this.tasks());
      const todayIso = this.getTodayIso();
      this.reminder.checkReminders(this.getTasksForDate(todayIso), todayIso);
    });

    if (typeof window !== 'undefined') {
      setInterval(() => {
        const todayIso = this.getTodayIso();
        this.reminder.checkReminders(this.getTasksForDate(todayIso), todayIso);
      }, 15_000);
    }

    effect(() => {
      const currentTheme = this.theme();
      this.storage.saveTheme(currentTheme);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', currentTheme);
      }
    });
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  selectDate(isoDate: string): void {
    this.selectedDate.set(isoDate);
  }

  prevDay(): void {
    this.shiftSelectedDate(-1);
  }

  nextDay(): void {
    this.shiftSelectedDate(1);
  }

  goToToday(): void {
    this.selectedDate.set(this.getTodayIso());
  }

  prevWeek(): void {
    this.shiftSelectedDate(-7);
  }

  nextWeek(): void {
    this.shiftSelectedDate(7);
  }

  prevMonth(): void {
    this.shiftSelectedMonth(-1);
  }

  nextMonth(): void {
    this.shiftSelectedMonth(1);
  }

  countTasksForDate(isoDate: string): number {
    return this.getTasksForDate(isoDate).length;
  }

  getTasksForDate(isoDate: string): TaskItem[] {
    return this.tasks()
      .filter((t) => this.occursOnDate(t, isoDate))
      .map((t) => {
        if (t.recurrence && t.recurrence.daysOfWeek.length > 0) {
          const isDone = t.completedDates?.includes(isoDate) ?? false;
          return { ...t, completed: isDone };
        }
        return t;
      })
      .sort((a, b) => (a.scheduledStartHour ?? 0) - (b.scheduledStartHour ?? 0));
  }

  addTask(input: {
    title: string;
    category: TaskCategory;
    durationMinutes: number;
    priority: PriorityLevel;
    energy: EnergyLevel;
    recurrence?: RecurrenceRule | null;
    reminderMinutesBefore?: number | null;
  }): void {
    const cleanTitle = input.title.trim().slice(0, 120);
    if (!cleanTitle) return;

    if (input.reminderMinutesBefore) {
      void this.reminder.requestPermission();
    }

    const newTask: TaskItem = {
      id: crypto.randomUUID(),
      title: cleanTitle,
      category: input.category,
      durationMinutes: input.durationMinutes,
      priority: input.priority,
      energy: input.energy,
      completed: false,
      scheduledStartHour: null,
      scheduledDate: null,
      recurrence: input.recurrence ?? null,
      completedDates: [],
      reminderMinutesBefore: input.reminderMinutesBefore ?? null,
    };

    this.tasks.update((list) => [newTask, ...list]);
  }

  scheduleTask(taskId: string, startHour: number): void {
    const clampedHour = Math.max(
      TIMELINE_START_HOUR,
      Math.min(TIMELINE_END_HOUR - 0.5, startHour)
    );
    const activeDate = this.selectedDate();
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, scheduledStartHour: clampedHour, scheduledDate: activeDate }
          : t
      )
    );
  }

  unscheduleTask(taskId: string): void {
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, scheduledStartHour: null, scheduledDate: null }
          : t
      )
    );
  }

  toggleComplete(taskId: string, isoDate: string = this.selectedDate()): void {
    this.tasks.update((list) =>
      list.map((t) => {
        if (t.id !== taskId) return t;
        if (t.recurrence && t.recurrence.daysOfWeek.length > 0 && t.scheduledStartHour !== null) {
          const current = t.completedDates ?? [];
          const exists = current.includes(isoDate);
          const next = exists
            ? current.filter((d) => d !== isoDate)
            : [...current, isoDate];
          return { ...t, completedDates: next };
        }
        return { ...t, completed: !t.completed };
      })
    );
  }

  toggleLock(taskId: string): void {
    this.tasks.update((list) =>
      list.map((t) => (t.id === taskId ? { ...t, locked: !t.locked } : t))
    );
  }

  toggleSelectForToday(taskId: string): void {
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId ? { ...t, selectedForToday: !t.selectedForToday } : t
      )
    );
  }

  setFocusPreference(pref: FocusPreference): void {
    this.focusPreference.set(pref);
  }

  deleteTask(taskId: string): void {
    this.tasks.update((list) => list.filter((t) => t.id !== taskId));
  }

  updateTaskDuration(taskId: string, durationMinutes: number): void {
    const clamped = Math.max(15, Math.min(480, durationMinutes));
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId ? { ...t, durationMinutes: clamped } : t
      )
    );
  }

  updateTaskReminder(taskId: string, minutes: number | null): void {
    if (minutes !== null) {
      void this.reminder.requestPermission();
    }
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId ? { ...t, reminderMinutesBefore: minutes } : t
      )
    );
  }

  /**
   * Motor de prioridad visual:
   * - Si hay tareas marcadas con "Para hoy" (selectedForToday), organiza solo esas; si no, todas las pendientes.
   * - Ordena por puntuación (prioridad + energía + duración).
   * - Coloca tareas de alta energía/prioridad en la franja preferida (Mañana 08-13 o Tarde 14-20) sin solapar bloques fijos.
   */
  organizeMyDay(): void {
    const pendingInbox = this.inboxTasks().filter((t) => !t.completed);
    if (pendingInbox.length === 0) {
      this.showStatus('No hay tareas pendientes en el buzón para organizar.');
      return;
    }

    const selected = pendingInbox.filter((t) => t.selectedForToday);
    const candidates = selected.length > 0 ? selected : pendingInbox;

    const energyWeight: Record<EnergyLevel, number> = {
      high: 3,
      medium: 2,
      low: 1,
    };

    const scored = [...candidates].sort((a, b) => {
      const scoreA = a.priority * 10 + energyWeight[a.energy] * 3 - a.durationMinutes / 60;
      const scoreB = b.priority * 10 + energyWeight[b.energy] * 3 - b.durationMinutes / 60;
      return scoreB - scoreA;
    });

    const occupied = this.scheduledTasks().map((t) => ({
      start: t.scheduledStartHour ?? 0,
      end: (t.scheduledStartHour ?? 0) + t.durationMinutes / 60,
    }));

    const pref = this.focusPreference();
    const prefStart = pref === 'morning' ? 8 : 14;
    const prefEnd = pref === 'morning' ? 13 : 20;

    const updates = new Map<string, number>();
    let placedCount = 0;

    for (const task of scored) {
      const durationHours = task.durationMinutes / 60;
      let slot = this.findFreeSlotInRange(
        occupied,
        durationHours,
        prefStart,
        prefEnd
      );
      if (slot === null) {
        slot = this.findFreeSlotInRange(occupied, durationHours, 8, 22);
      }

      if (slot !== null) {
        updates.set(task.id, slot);
        occupied.push({ start: slot, end: slot + durationHours });
        placedCount++;
      }
    }

    if (updates.size > 0) {
      const activeDate = this.selectedDate();
      this.tasks.update((list) =>
        list.map((t) => {
          const newStart = updates.get(t.id);
          return newStart !== undefined
            ? {
                ...t,
                scheduledStartHour: newStart,
                scheduledDate: activeDate,
                selectedForToday: false,
              }
            : t;
        })
      );
    }

    const prefLabel = pref === 'morning' ? 'Mañana (08–13h)' : 'Tarde (14–20h)';
    const unplaced = scored.length - placedCount;
    if (unplaced > 0) {
      this.showStatus(
        `${placedCount} organizadas priorizando ${prefLabel}. ${unplaced} no caben sin solapar.`
      );
    } else {
      this.showStatus(
        `¡Listo! ${placedCount} tareas organizadas por prioridad (${prefLabel}).`
      );
    }
  }

  loadSampleData(): void {
    const today = this.selectedDate();
    const sample: TaskItem[] = [
      {
        id: crypto.randomUUID(),
        title: 'Arquitectura del motor de prioridad',
        category: 'deep',
        durationMinutes: 90,
        priority: 3,
        energy: 'high',
        completed: false,
        scheduledStartHour: 9,
        scheduledDate: today,
      },
      {
        id: crypto.randomUUID(),
        title: 'Daily con equipo de producto',
        category: 'meeting',
        durationMinutes: 30,
        priority: 2,
        energy: 'medium',
        completed: true,
        scheduledStartHour: 11,
        scheduledDate: today,
      },
      {
        id: crypto.randomUUID(),
        title: 'Paseo sin pantallas + agua',
        category: 'habit',
        durationMinutes: 30,
        priority: 2,
        energy: 'low',
        completed: false,
        scheduledStartHour: 13.5,
        scheduledDate: today,
      },
      {
        id: crypto.randomUUID(),
        title: 'Revisar PRs y responder correos',
        category: 'admin',
        durationMinutes: 45,
        priority: 2,
        energy: 'low',
        completed: false,
        scheduledStartHour: null,
        scheduledDate: null,
      },
      {
        id: crypto.randomUUID(),
        title: 'Diseñar micro-interacciones Drag & Drop',
        category: 'deep',
        durationMinutes: 60,
        priority: 3,
        energy: 'high',
        completed: false,
        scheduledStartHour: null,
        scheduledDate: null,
      },
      {
        id: crypto.randomUUID(),
        title: 'Preparar demo para portfolio',
        category: 'deep',
        durationMinutes: 60,
        priority: 3,
        energy: 'medium',
        completed: false,
        scheduledStartHour: null,
        scheduledDate: null,
      },
      {
        id: crypto.randomUUID(),
        title: 'Lectura técnica (20 min)',
        category: 'habit',
        durationMinutes: 30,
        priority: 1,
        energy: 'low',
        completed: false,
        scheduledStartHour: null,
        scheduledDate: null,
      },
    ];

    this.tasks.set(sample);
    this.showStatus('Datos de ejemplo cargados.');
  }

  clearAll(): void {
    this.tasks.set([]);
    this.showStatus('Agenda limpiada.');
  }

  private findFreeSlotInRange(
    occupied: Array<{ start: number; end: number }>,
    durationHours: number,
    rangeStart: number,
    rangeEnd: number
  ): number | null {
    const step = SLOT_STEP_MINUTES / 60;
    const start = Math.max(TIMELINE_START_HOUR, rangeStart);
    const end = Math.min(TIMELINE_END_HOUR, rangeEnd);
    for (
      let cursor = start;
      cursor + durationHours <= end;
      cursor += step
    ) {
      const candidateEnd = cursor + durationHours;
      const overlaps = occupied.some(
        (block) => cursor < block.end && candidateEnd > block.start
      );
      if (!overlaps) {
        return cursor;
      }
    }
    return null;
  }

  private occursOnDate(task: TaskItem, isoDate: string): boolean {
    if (task.scheduledStartHour === null || !task.scheduledDate) return false;
    if (task.scheduledDate === isoDate) return true;

    const rec = task.recurrence;
    if (!rec || rec.daysOfWeek.length === 0) return false;
    if (isoDate < task.scheduledDate) return false;
    if (rec.endDate && isoDate > rec.endDate) return false;

    const [y, m, d] = isoDate.split('-').map(Number);
    const dayOfWeek = new Date(y, m - 1, d).getDay();
    return rec.daysOfWeek.includes(dayOfWeek);
  }

  private showStatus(msg: string): void {
    this.statusMessage.set(msg);
    setTimeout(() => {
      if (this.statusMessage() === msg) {
        this.statusMessage.set(null);
      }
    }, 4000);
  }

  private getTodayIso(): string {
    return this.formatIsoDate(new Date());
  }

  private shiftSelectedDate(deltaDays: number): void {
    const [y, m, d] = this.selectedDate().split('-').map(Number);
    const date = new Date(y, m - 1, d + deltaDays);
    this.selectedDate.set(this.formatIsoDate(date));
  }

  private shiftSelectedMonth(deltaMonths: number): void {
    const [y, m, d] = this.selectedDate().split('-').map(Number);
    const targetMonth = new Date(y, m - 1 + deltaMonths, 1);
    const maxDay = new Date(
      targetMonth.getFullYear(),
      targetMonth.getMonth() + 1,
      0
    ).getDate();
    const clampedDay = Math.min(d, maxDay);
    this.selectedDate.set(
      this.formatIsoDate(
        new Date(targetMonth.getFullYear(), targetMonth.getMonth(), clampedDay)
      )
    );
  }

  private formatIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
