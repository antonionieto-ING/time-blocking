import { TestBed } from '@angular/core/testing';
import { StorageService } from './storage.service';
import { TaskItem } from '../models/task.model';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageService);
  });

  it('should save and load valid tasks', () => {
    const task: TaskItem = {
      id: 't1',
      title: 'Estudiar Angular',
      category: 'deep',
      durationMinutes: 60,
      priority: 3,
      energy: 'high',
      completed: false,
      scheduledStartHour: 9,
      scheduledDate: '2027-01-02',
    };

    service.saveTasks([task]);
    const loaded = service.loadTasks();
    expect(loaded.length).toBe(1);
    expect(loaded[0].title).toBe('Estudiar Angular');
  });

  it('should filter out corrupted or invalid tasks from localStorage', () => {
    localStorage.setItem(
      'rumbo_tasks_v1',
      JSON.stringify([
        { id: 'bad1', title: '' },
        { id: 'bad2', title: 'Sin categoría', category: 'invalid', durationMinutes: 30 },
        {
          id: 'good1',
          title: 'Válida',
          category: 'habit',
          durationMinutes: 30,
          priority: 2,
          energy: 'low',
          completed: false,
          scheduledStartHour: null,
          scheduledDate: null,
        },
      ])
    );

    const loaded = service.loadTasks();
    expect(loaded.length).toBe(1);
    expect(loaded[0].id).toBe('good1');
  });

  it('should save and load theme preference', () => {
    expect(service.loadTheme()).toBe('dark');
    service.saveTheme('light');
    expect(service.loadTheme()).toBe('light');
  });
});
