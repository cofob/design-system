<script lang="ts">
  import { AtSign } from "@lucide/svelte";
  import { insertText } from "@cofob/design-system-css";
  import { IconButton, MessageComposer } from "@cofob/design-system-svelte";

  const people = [
    { id: "ada", label: "Ada Green", description: "Design", text: "@Ada" },
    { id: "bo", label: "Bo Lind", description: "Support", text: "@Bo" },
    { id: "mira", label: "Mira Rao", description: "Development", text: "@Mira" },
  ];
  let input = $state<HTMLTextAreaElement>();
</script>

<MessageComposer
  placeholder="Write @ to name a person"
  bind:input
  suggestions={[
    {
      sign: "@",
      label: "People",
      search: (query) => people.filter(({ label }) => label.toLowerCase().startsWith(query.toLowerCase())),
    },
  ]}
  resultsLabel={(count) => `People: ${count}`}
>
  {#snippet actions()}
    <IconButton label="Name a person" variant="ghost" onclick={() => input && insertText(input, "@")}>
      <AtSign />
    </IconButton>
  {/snippet}
</MessageComposer>
