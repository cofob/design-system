<script lang="ts">
  import {
    EmojiPicker,
    IconButton,
    Popover,
    Reactions,
    type EmojiPickerItem,
  } from "@cofob/design-system-svelte";
  import { SmilePlus } from "@lucide/svelte";

  const emoji = [
    { id: "thumbs-up", label: "Thumbs up", icon: "👍" },
    { id: "eyes", label: "Eyes", icon: "👀" },
    { id: "party", label: "Party", icon: "🎉" },
  ];

  let chosen = $state.raw<EmojiPickerItem[]>([]);
  let open = $state(false);
</script>

<Reactions
  label="Reactions to the plan"
  items={chosen.map(({ id, label, icon }) => ({ id, label, icon: String(icon), count: 1, selected: true }))}
  onToggle={(id) => (chosen = chosen.filter((item) => item.id !== id))}
>
  <Popover bind:open aria-label="Add a reaction">
    {#snippet trigger({ toggle, expanded, controls })}
      <IconButton
        label="Add a reaction"
        variant="ghost"
        size="xs"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={toggle}
      >
        <SmilePlus />
      </IconButton>
    {/snippet}
    <EmojiPicker
      groups={[{ id: "emoji", label: "Emoji", items: emoji }]}
      onSelect={(item) => {
        open = false;
        if (!chosen.some(({ id }) => id === item.id)) chosen = [...chosen, item];
      }}
    />
  </Popover>
</Reactions>
