import { TestBed } from '@angular/core/testing';
import { PlannerService } from './planner.service';

describe('PlannerService', () => {
  let service: PlannerService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(PlannerService);
    service.clearAll();
  });

  it('should add a task to inbox and schedule/unschedule it', () => {
    service.addTask({
      title: 'Revisar PR',
      category: 'admin',
      durationMinutes: 30,
      priority: 2,
      energy: 'low',
    });

    expect(service.inboxTasks().length).toBe(1);
    const taskId = service.inboxTasks()[0].id;

    service.scheduleTask(taskId, 10);
    expect(service.inboxTasks().length).toBe(0);
    expect(service.scheduledTasks().length).toBe(1);
    expect(service.scheduledTasks()[0].scheduledStartHour).toBe(10);

    service.unscheduleTask(taskId);
    expect(service.inboxTasks().length).toBe(1);
    expect(service.scheduledTasks().length).toBe(0);
  });

  it('should organize tasks in preferred afternoon slot without overlapping', () => {
    service.setFocusPreference('afternoon');
    service.addTask({
      title: 'Tarea tarde 1',
      category: 'deep',
      durationMinutes: 60,
      priority: 3,
      energy: 'high',
    });
    service.addTask({
      title: 'Tarea tarde 2',
      category: 'deep',
      durationMinutes: 60,
      priority: 2,
      energy: 'medium',
    });

    service.organizeMyDay();

    const scheduled = service.scheduledTasks();
    expect(scheduled.length).toBe(2);
    expect(scheduled[0].scheduledStartHour).toBe(14);
    expect(scheduled[1].scheduledStartHour).toBe(15);
  });

  it('should organize only selectedForToday tasks when at least one is marked', () => {
    service.addTask({
      title: 'No seleccionada',
      category: 'admin',
      durationMinutes: 30,
      priority: 1,
      energy: 'low',
    });
    service.addTask({
      title: 'Seleccionada',
      category: 'deep',
      durationMinutes: 30,
      priority: 3,
      energy: 'high',
    });

    const selectedId = service.inboxTasks().find((t) => t.title === 'Seleccionada')!.id;
    service.toggleSelectForToday(selectedId);

    service.organizeMyDay();

    expect(service.scheduledTasks().length).toBe(1);
    expect(service.scheduledTasks()[0].title).toBe('Seleccionada');
    expect(service.inboxTasks().length).toBe(1);
  });

  it('should project recurring tasks on matching days of week', () => {
    service.selectDate('2027-01-04'); // Lunes
    service.addTask({
      title: 'Gimnasio',
      category: 'habit',
      durationMinutes: 60,
      priority: 2,
      energy: 'medium',
      recurrence: {
        daysOfWeek: [1, 3], // Lunes y Miércoles
        endDate: null,
      },
    });

    const id = service.inboxTasks()[0].id;
    service.scheduleTask(id, 18);

    expect(service.getTasksForDate('2027-01-04').length).toBe(1); // Lunes
    expect(service.getTasksForDate('2027-01-05').length).toBe(0); // Martes
    expect(service.getTasksForDate('2027-01-06').length).toBe(1); // Miércoles

    service.toggleComplete(id, '2027-01-04');
    expect(service.getTasksForDate('2027-01-04')[0].completed).toBe(true);
    expect(service.getTasksForDate('2027-01-06')[0].completed).toBe(false);
  });

  it('should respect locked blocks when organizing the day', () => {
    service.setFocusPreference('morning');
    service.addTask({
      title: 'Clase fija',
      category: 'meeting',
      durationMinutes: 60,
      priority: 3,
      energy: 'medium',
    });
    const fixedId = service.inboxTasks()[0].id;
    service.scheduleTask(fixedId, 8);
    service.toggleLock(fixedId);

    service.addTask({
      title: 'Nueva tarea',
      category: 'deep',
      durationMinutes: 60,
      priority: 3,
      energy: 'high',
    });

    service.organizeMyDay();

    const scheduled = service.scheduledTasks();
    expect(scheduled.length).toBe(2);
    expect(scheduled[0].scheduledStartHour).toBe(8);
    expect(scheduled[1].scheduledStartHour).toBe(9);
  });
});
