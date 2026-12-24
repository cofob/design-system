<script lang="ts">
  import { ChatThread, type ChatMessage } from "@cofob/design-system-svelte";

  const labels = {
    sending: "Wird gesendet",
    sent: "Gesendet",
    failed: "Nicht gesendet",
    retry: "Erneut senden",
    newMessages: "Neue Nachrichten",
    typing: (names: readonly string[]) => `${names.join(", ")} schreibt`,
  };
  const messages: ChatMessage[] = [
    {
      id: "1",
      author: "Jonas",
      text: "Ich komme später.",
      dateTime: "2026-07-20T07:12:00Z",
      own: true,
      status: "failed",
    },
  ];
  let sent = $state(false);
</script>

<ChatThread
  lang="de"
  label="Reise"
  locale="de"
  timeZone="Europe/Berlin"
  {labels}
  messages={sent ? messages.map((message) => ({ ...message, status: "sent" as const })) : messages}
  typing={["Mira"]}
  onRetry={() => (sent = true)}
/>
