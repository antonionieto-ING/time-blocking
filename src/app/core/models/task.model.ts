export type TaskCategory = 'deep' | 'meeting' | 'habit' | 'admin';

export type EnergyLevel = 'high' | 'medium' | 'low';

export type PriorityLevel = 1 | 2 | 3;

export type FocusPreference = 'morning' | 'afternoon';

export interface RecurrenceRule {
  /** Días de la semana (0 = Dom, 1 = Lun ... 6 = Sáb) */
  daysOfWeek: number[];
  /** Fecha fin opcional en formato YYYY-MM-DD */
  endDate: string | null;
}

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
  /** Fecha planificada en formato YYYY-MM-DD. Null si está en el buzón. */
  scheduledDate: string | null;
  /** Regla de repetición opcional */
  recurrence?: RecurrenceRule | null;
  /** Fechas (YYYY-MM-DD) en las que se completó una tarea repetitiva */
  completedDates?: string[];
  /** Si es true, el bloque es fijo (ej. clase/reunión) y no se puede mover */
  locked?: boolean;
  /** Si es true, la tarea del buzón está seleccionada para hacerse hoy */
  selectedForToday?: boolean;
  /** Minutos de antelación para el recordatorio (ej: 5, 10, 15, 30) */
  reminderMinutesBefore?: number | null;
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
  { id: 'deep', label: 'Azul' },
  { id: 'meeting', label: 'Rosa' },
  { id: 'habit', label: 'Verde' },
  { id: 'admin', label: 'Ámbar' },
];

export const TIMELINE_START_HOUR = 0;
export const TIMELINE_END_HOUR = 24;
export const SLOT_STEP_MINUTES = 30;
