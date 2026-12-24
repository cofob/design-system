import { Calendar } from "@cofob/design-system-react";

const isWeekend = (date: string) => [0, 6].includes(new Date(date).getUTCDay());

export function CalendarLimitsExample() {
  return <Calendar min="2026-07-06" max="2026-08-14" today="2026-07-06" isDateDisabled={isWeekend} />;
}
