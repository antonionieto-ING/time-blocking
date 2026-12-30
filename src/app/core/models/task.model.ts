export type TaskCategory = 'deep' | 'meeting' | 'habit' | 'admin';

export type EnergyLevel = 'high' | 'medium' | 'low';

export type PriorityLevel = 1 | 2 | 3;

export interface TaskItem {
  id: string;
  title: string;
  category: TaskCategory;
  durationMinutes: number;
  priority: PriorityLevel;
  energy: EnergyLevel;
  dueDate?: string;
  completed: boolean;
  /** Hora de inicio en formato decimal (ej: 9.5 = 09:30). Null si está en el buzón. */
  scheduledStartHour: number | null;
}

export interface DayCapacityStatus {
  isOverloaded: boolean;
  totalScheduledMinutes: number;
  availableMinutes: number;
  utilizationPercent: number;
}

export interface CategoryMeta {
  id: TaskCategory;
  label: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'deep', label: 'Foco' },
  { id: 'meeting', label: 'Reunión' },
  { id: 'habit', label: 'Hábito' },
  { id: 'admin', label: 'Gestión' },
];

export const TIMELINE_START_HOUR = 8;
export const TIMELINE_END_HOUR = 20;
export const SLOT_STEP_MINUTES = 30;
