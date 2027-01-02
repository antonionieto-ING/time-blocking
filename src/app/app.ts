import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, CdkDragEnd, DragDropModule } from '@angular/cdk/drag-drop';
import { PlannerService } from './core/services/planner.service';
import {
  CATEGORIES,
  EnergyLevel,
  PriorityLevel,
  SLOT_STEP_MINUTES,
  TIMELINE_END_HOUR,
  TIMELINE_START_HOUR,
  TaskCategory,
  TaskItem,
} from './core/models/task.model';

interface TimeSlot {
  hour: number;
  label: string;
  isHourStart: boolean;
}

interface WeekDayChip {
  isoDate: string;
  shortName: string;
  dayNumber: number;
  isToday: boolean;
}

interface MonthDayCell {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

type ViewMode = 'day' | 'week' | 'month';

const SLOT_HEIGHT_PX = 44; // 44px por cada 30 min = 88px por hora

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly planner = inject(PlannerService);
  readonly categories = CATEGORIES;
  readonly slotHeightPx = SLOT_HEIGHT_PX;

  viewMode = signal<ViewMode>('day');

  // Formulario de buzón rápido
  newTitle = signal('');
  newCategory = signal<TaskCategory>('deep');
  newDuration = signal(60);
  newPriority = signal<PriorityLevel>(2);
  newEnergy = signal<EnergyLevel>('medium');
  newReminder = signal<number | null>(null);
  repeatEnabled = signal(false);
  repeatDays = signal<number[]>([]);
  repeatEndDate = signal<string>('');

  readonly repeatDayOptions = [
    { day: 1, label: 'L' },
    { day: 2, label: 'M' },
    { day: 3, label: 'X' },
    { day: 4, label: 'J' },
    { day: 5, label: 'V' },
    { day: 6, label: 'S' },
    { day: 0, label: 'D' },
  ];

  readonly timeSlots: TimeSlot[] = this.buildTimeSlots();
  readonly slotDropListIds = computed(() =>
    this.timeSlots.map((s) => this.getSlotId(s.hour))
  );

  readonly formattedCapacity = computed(() => {
    const cap = this.planner.dayCapacity();
    const hours = (cap.totalScheduledMinutes / 60).toFixed(1).replace('.0', '');
    const maxHours = (cap.availableMinutes / 60).toFixed(0);
    return `${hours}h / ${maxHours}h`;
  });

  readonly isTodaySelected = computed(() => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return this.planner.selectedDate() === todayIso;
  });

  readonly selectedDateLabel = computed(() => {
    const selected = this.planner.selectedDate();
    const [y, m, d] = selected.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round(
      (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Mañana';
    if (diffDays === -1) return 'Ayer';
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  });

  readonly weekDays = computed<WeekDayChip[]>(() => {
    const [y, m, d] = this.planner.selectedDate().split('-').map(Number);
    const current = new Date(y, m - 1, d);
    const dayOfWeek = current.getDay(); // 0 = Dom, 1 = Lun
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(y, m - 1, d + diffToMonday);

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const shortNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + i
      );
      const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      return {
        isoDate,
        shortName: shortNames[i],
        dayNumber: date.getDate(),
        isToday: isoDate === todayIso,
      };
    });
  });

  readonly currentTimeTopPx = computed(() => {
    if (!this.isTodaySelected()) return null;
    const now = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    if (currentHour < TIMELINE_START_HOUR || currentHour >= TIMELINE_END_HOUR) {
      return null;
    }
    return (currentHour - TIMELINE_START_HOUR) * (SLOT_HEIGHT_PX * 2);
  });

  readonly monthLabel = computed(() => {
    const [y, m] = this.planner.selectedDate().split('-').map(Number);
    return new Intl.DateTimeFormat('es-ES', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(y, m - 1, 1));
  });

  readonly monthDays = computed<MonthDayCell[]>(() => {
    const [y, m] = this.planner.selectedDate().split('-').map(Number);
    const firstOfMonth = new Date(y, m - 1, 1);
    const startDayOfWeek = firstOfMonth.getDay(); // 0 = Dom, 1 = Lun
    const offset = startDayOfWeek === 0 ? -6 : 1 - startDayOfWeek;
    const gridStart = new Date(y, m - 1, 1 + offset);

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    return Array.from({ length: 42 }, (_, i) => {
      const date = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + i
      );
      const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      return {
        isoDate,
        dayNumber: date.getDate(),
        inCurrentMonth: date.getMonth() === m - 1,
        isToday: isoDate === todayIso,
      };
    });
  });

  tasksForDate(isoDate: string): TaskItem[] {
    return this.planner.getTasksForDate(isoDate);
  }

  openDayFromOverview(isoDate: string): void {
    this.planner.selectDate(isoDate);
    this.viewMode.set('day');
  }

  submitTask(): void {
    const title = this.newTitle().trim();
    if (!title) return;

    const recurrence =
      this.repeatEnabled() && this.repeatDays().length > 0
        ? {
            daysOfWeek: [...this.repeatDays()],
            endDate: this.repeatEndDate() || null,
          }
        : null;

    this.planner.addTask({
      title,
      category: this.newCategory(),
      durationMinutes: this.newDuration(),
      priority: this.newPriority(),
      energy: this.newEnergy(),
      recurrence,
      reminderMinutesBefore: this.newReminder(),
    });
    this.newTitle.set('');
    this.newReminder.set(null);
    this.repeatEnabled.set(false);
    this.repeatDays.set([]);
    this.repeatEndDate.set('');
  }

  toggleRepeatDay(day: number): void {
    this.repeatDays.update((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day]
    );
  }

  onDropToSlot(event: CdkDragDrop<unknown>, targetHour: number): void {
    const task = event.item.data as TaskItem | undefined;
    if (!task) return;
    this.planner.scheduleTask(task.id, targetHour);
  }

  onDropToInbox(event: CdkDragDrop<TaskItem[]>): void {
    const task = event.item.data as TaskItem | undefined;
    if (!task) return;
    if (task.scheduledStartHour !== null) {
      this.planner.unscheduleTask(task.id);
    }
  }

  onScheduledDragEnded(event: CdkDragEnd, task: TaskItem): void {
    const deltaSlots = Math.round(event.distance.y / SLOT_HEIGHT_PX);
    event.source.reset();
    if (deltaSlots !== 0 && task.scheduledStartHour !== null) {
      const newHour = task.scheduledStartHour + deltaSlots * 0.5;
      this.planner.scheduleTask(task.id, newHour);
    }
  }

  getSlotId(hour: number): string {
    return `slot-${hour.toString().replace('.', '_')}`;
  }

  getBlockTopPx(startHour: number): number {
    return (startHour - TIMELINE_START_HOUR) * (SLOT_HEIGHT_PX * 2) + 2;
  }

  getBlockHeightPx(durationMinutes: number): number {
    return Math.max(24, (durationMinutes / 30) * SLOT_HEIGHT_PX - 4);
  }

  getBlockWidthPercent(task: TaskItem): number {
    const overlapping = this.getOverlappingGroup(task);
    return 100 / overlapping.length;
  }

  getBlockLeftPercent(task: TaskItem): number {
    const overlapping = this.getOverlappingGroup(task);
    const index = overlapping.findIndex((t) => t.id === task.id);
    return (index * 100) / overlapping.length;
  }

  private getOverlappingGroup(target: TaskItem): TaskItem[] {
    const startA = target.scheduledStartHour ?? 0;
    const endA = startA + target.durationMinutes / 60;
    return this.planner.scheduledTasks().filter((other) => {
      const startB = other.scheduledStartHour ?? 0;
      const endB = startB + other.durationMinutes / 60;
      return startA < endB && endA > startB;
    });
  }

  formatTimeRange(startHour: number, durationMinutes: number): string {
    const format = (h: number) => {
      const hrs = Math.floor(h) % 24;
      const mins = Math.round((h - Math.floor(h)) * 60);
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    };
    return `${format(startHour)} – ${format(startHour + durationMinutes / 60)}`;
  }

  getPriorityLabel(priority: PriorityLevel): string {
    if (priority === 3) return 'Alta';
    if (priority === 2) return 'Media';
    return 'Baja';
  }

  setPriority(val: number | string): void {
    const num = Number(val);
    if (num === 1 || num === 2 || num === 3) {
      this.newPriority.set(num);
    }
  }

  getCategoryLabel(category: TaskCategory): string {
    return this.categories.find((c) => c.id === category)?.label ?? category;
  }

  private buildTimeSlots(): TimeSlot[] {
    const slots: TimeSlot[] = [];
    const step = SLOT_STEP_MINUTES / 60;
    for (let h = TIMELINE_START_HOUR; h < TIMELINE_END_HOUR; h += step) {
      const hrs = Math.floor(h);
      const mins = Math.round((h - hrs) * 60);
      slots.push({
        hour: h,
        label: `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`,
        isHourStart: mins === 0,
      });
    }
    return slots;
  }
}
