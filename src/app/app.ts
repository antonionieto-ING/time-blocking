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

  // Formulario de buzón rápido
  newTitle = signal('');
  newCategory = signal<TaskCategory>('deep');
  newDuration = signal(60);
  newPriority = signal<PriorityLevel>(2);
  newEnergy = signal<EnergyLevel>('medium');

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

  readonly currentTimeTopPx = computed(() => {
    const now = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    if (currentHour < TIMELINE_START_HOUR || currentHour >= TIMELINE_END_HOUR) {
      return null;
    }
    return (currentHour - TIMELINE_START_HOUR) * (SLOT_HEIGHT_PX * 2);
  });

  submitTask(): void {
    const title = this.newTitle().trim();
    if (!title) return;

    this.planner.addTask({
      title,
      category: this.newCategory(),
      durationMinutes: this.newDuration(),
      priority: this.newPriority(),
      energy: this.newEnergy(),
    });
    this.newTitle.set('');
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
