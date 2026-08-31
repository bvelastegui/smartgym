import type { SensorData } from '@/hooks/useWebSocket';

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function parseDate(item: SensorData): Date | null {
  const date = new Date(item.timestamp);
  return isNaN(date.getTime()) ? null : date;
}

function groupBy<T>(
  history: SensorData[],
  keyFn: (date: Date, item: SensorData) => string,
  valueFn: (item: SensorData) => number
): Record<string, number[]> {
  const groups: Record<string, number[]> = {};
  history.forEach((item) => {
    const date = parseDate(item);
    if (!date) return;
    const key = keyFn(date, item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(valueFn(item));
  });
  return groups;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export interface DayOfWeekMetric {
  day: string;
  avgAforo: number;
  totalAforo: number;
  count: number;
}

export interface HourMetric {
  hour: string;
  avgAforo: number;
  count: number;
}

export function analyticsByDayOfWeek(history: SensorData[]): DayOfWeekMetric[] {
  const groups = groupBy(
    history,
    (date) => `${date.getDay()}`,
    (item) => item.aforo_actual
  );

  return DAY_NAMES.map((day, index) => {
    const values = groups[String(index)] || [];
    return {
      day,
      avgAforo: Math.round(average(values)),
      totalAforo: values.reduce((a, b) => a + b, 0),
      count: values.length,
    };
  });
}

export function analyticsByHour(history: SensorData[]): HourMetric[] {
  const groups = groupBy(
    history,
    (date) => `${date.getHours()}`,
    (item) => item.aforo_actual
  );

  return Array.from({ length: 24 }, (_, hour) => {
    const values = groups[String(hour)] || [];
    return {
      hour: `${hour.toString().padStart(2, '0')}:00`,
      avgAforo: Math.round(average(values)),
      count: values.length,
    };
  });
}

export function peakDayOfWeek(history: SensorData[]): DayOfWeekMetric | null {
  const metrics = analyticsByDayOfWeek(history).filter((m) => m.count > 0);
  if (metrics.length === 0) return null;
  return metrics.reduce((max, current) => (current.avgAforo > max.avgAforo ? current : max));
}

export function peakHour(history: SensorData[]): HourMetric | null {
  const metrics = analyticsByHour(history).filter((m) => m.count > 0);
  if (metrics.length === 0) return null;
  return metrics.reduce((max, current) => (current.avgAforo > max.avgAforo ? current : max));
}

export function occupancyTrend(history: SensorData[]): string {
  if (history.length < 2) return '—';
  const first = history[0].aforo_actual;
  const last = history[history.length - 1].aforo_actual;
  const diff = last - first;
  if (Math.abs(diff) < 0.01) return '→ Estable';
  return diff > 0 ? `↗ +${Math.round(diff)}` : `↘ ${Math.round(diff)}`;
}

export function totalReadings(history: SensorData[]): number {
  return history.length;
}
