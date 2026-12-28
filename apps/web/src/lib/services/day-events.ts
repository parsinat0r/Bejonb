import { effectiveAgendaItems } from '../domain/engine/plan-projection';
import type { IsoDate } from '../domain/model';
import { visibleToday } from '../../routes/today/today-selectors';
import type { IcsEvent } from './ics';

export function dayIcsEvents(
  input: Parameters<typeof effectiveAgendaItems>[0],
  date: IsoDate,
): IcsEvent[] {
  const activeItems = effectiveAgendaItems(input);
  const { pending, completed } = visibleToday(activeItems, input.completions, date);
  return [...pending, ...completed].map(({ item }) => ({
    id: item.id,
    title: item.title,
    localDate: date,
    startTime: item.scheduledTime,
    durationMinutes: item.estimatedMinutes,
  }));
}
