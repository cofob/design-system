import { Calendar } from "@cofob/design-system-react";

const labels = { previousMonth: "Mês anterior", nextMonth: "Próximo mês" };

export function CalendarLocaleExample() {
  return <Calendar lang="pt-BR" locale="pt-BR" firstDayOfWeek={7} labels={labels} defaultMonth="2026-07" />;
}
