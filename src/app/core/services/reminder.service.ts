import { Injectable, signal } from '@angular/core';
import { TaskItem } from '../models/task.model';

export interface ActiveReminderAlert {
  taskId: string;
  title: string;
  minutesBefore: number;
}

@Injectable({
  providedIn: 'root',
})
export class ReminderService {
  readonly supportsNotifications =
    typeof window !== 'undefined' && 'Notification' in window;

  readonly permission = signal<NotificationPermission>(
    this.supportsNotifications ? Notification.permission : 'denied'
  );

  readonly activeAlert = signal<ActiveReminderAlert | null>(null);

  private readonly firedKeys = new Set<string>();

  async requestPermission(): Promise<NotificationPermission> {
    if (!this.supportsNotifications) return 'denied';
    if (Notification.permission === 'granted') {
      this.permission.set('granted');
      return 'granted';
    }
    try {
      const result = await Notification.requestPermission();
      this.permission.set(result);
      return result;
    } catch {
      return this.permission();
    }
  }

  dismissAlert(): void {
    this.activeAlert.set(null);
  }

  checkReminders(todayTasks: TaskItem[], todayIso: string): void {
    const now = new Date();
    const nowMs = now.getTime();
    const [y, m, d] = todayIso.split('-').map(Number);

    for (const task of todayTasks) {
      if (
        task.completed ||
        task.scheduledStartHour === null ||
        !task.reminderMinutesBefore
      ) {
        continue;
      }

      const hrs = Math.floor(task.scheduledStartHour);
      const mins = Math.round((task.scheduledStartHour - hrs) * 60);
      const startMs = new Date(y, m - 1, d, hrs, mins, 0, 0).getTime();
      const triggerMs = startMs - task.reminderMinutesBefore * 60_000;

      // Ventana válida: desde la hora de aviso hasta 1 min después del inicio
      if (nowMs >= triggerMs && nowMs <= startMs + 60_000) {
        const key = `${task.id}_${todayIso}_${task.scheduledStartHour}_${task.reminderMinutesBefore}`;
        if (!this.firedKeys.has(key)) {
          this.firedKeys.add(key);
          this.triggerReminder(task.id, task.title, task.reminderMinutesBefore);
        }
      }
    }
  }

  private triggerReminder(
    taskId: string,
    title: string,
    minutesBefore: number
  ): void {
    this.activeAlert.set({ taskId, title, minutesBefore });
    this.playSoftChime();

    if (this.supportsNotifications && Notification.permission === 'granted') {
      try {
        new Notification(`Planner · En ${minutesBefore} min`, {
          body: title,
          icon: 'icons/icon.svg',
        });
      } catch {
        // Fallback silencioso si el navegador bloquea Notification constructor
      }
    }
  }

  private playSoftChime(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 suave
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Ignorar si AudioContext requiere interacción previa
    }
  }
}
