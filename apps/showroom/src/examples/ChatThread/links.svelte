<script lang="ts">
  import { ChatThread } from "@cofob/design-system-svelte";

  const messages = [
    {
      id: "1",
      author: "Mira",
      body: "The report is ready.",
      link: "/reports/july/",
      linkLabel: "July report",
    },
    { id: "2", author: "Jonas", link: "https://example.com/", linkExternal: true, own: true },
  ];
</script>

<ChatThread label="Reports" {messages} />
