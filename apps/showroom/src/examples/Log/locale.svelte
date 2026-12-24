<script lang="ts">
  import { Log } from "@cofob/design-system-svelte";

  const lines = [{ id: 1, time: "2026-07-14T08:41:07Z", text: "سرور شروع به کار کرد" }];
</script>

<Log label="گزارش سرور" lang="fa" dir="rtl" locale="fa" timeZone="Asia/Tehran" {lines} />
