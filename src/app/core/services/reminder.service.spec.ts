import { TestBed } from '@angular/core/testing';
import { ReminderService } from './reminder.service';
import { TaskItem } from '../models/task.model';

describe('ReminderService', () => {
  let service: ReminderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ReminderService);
  });

  it('should trigger alert once within reminder window and avoid duplicates', () => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const startHour = now.getHours() + (now.getMinutes() + 5) / 60;

    const task: TaskItem = {
      id: 'rem-1',
      title: 'Reunión importante',
      category: 'meeting',
      durationMinutes: 30,
      priority: 3,
      energy: 'medium',
      completed: false,
      scheduledStartHour: startHour,
      scheduledDate: todayIso,
      reminderMinutesBefore: 10,
    };

    service.checkReminders([task], todayIso);
    expect(service.activeAlert()?.taskId).toBe('rem-1');

    service.dismissAlert();
    expect(service.activeAlert()).toBeNull();

    // Segunda comprobación no debe duplicar el aviso
    service.checkReminders([task], todayIso);
    expect(service.activeAlert()).toBeNull();
  });

  it('should ignore completed tasks', () => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const startHour = now.getHours() + (now.getMinutes() + 5) / 60;

    const task: TaskItem = {
      id: 'rem-2',
      title: 'Ya hecha',
      category: 'habit',
      durationMinutes: 15,
      priority: 1,
      energy: 'low',
      completed: true,
      scheduledStartHour: startHour,
      scheduledDate: todayIso,
      reminderMinutesBefore: 10,
    };

    service.checkReminders([task], todayIso);
    expect(service.activeAlert()).toBeNull();
  });
});
