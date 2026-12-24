<script lang="ts">
  import { Calendar } from "@cofob/design-system-svelte";

  const labels = { previousMonth: "Mês anterior", nextMonth: "Próximo mês" };
</script>

<Calendar lang="pt-BR" locale="pt-BR" firstDayOfWeek={7} {labels} defaultMonth="2026-07" />
