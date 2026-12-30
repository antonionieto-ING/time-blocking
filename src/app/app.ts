import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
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

  onDropToSlot(event: CdkDragDrop<TaskItem[]>, targetHour: number): void {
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

  getSlotId(hour: number): string {
    return `slot-${hour.toString().replace('.', '_')}`;
  }

  tasksStartingAt(hour: number): TaskItem[] {
    return this.planner
      .scheduledTasks()
      .filter((t) => t.scheduledStartHour === hour);
  }

  formatTimeRange(startHour: number, durationMinutes: number): string {
    const format = (h: number) => {
      const hrs = Math.floor(h);
      const mins = Math.round((h - hrs) * 60);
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
