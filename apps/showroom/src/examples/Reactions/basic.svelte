<script lang="ts">
  import { Reactions } from "@cofob/design-system-svelte";

  let items = $state([
    {
      id: "thumbs-up",
      label: "Thumbs up",
      icon: "👍",
      count: 3,
      selected: true,
      title: "Ada, Noor, and you",
    },
    { id: "party", label: "Party", icon: "🎉", count: 1, selected: false, title: "Ada" },
  ]);
</script>

<Reactions
  {items}
  onToggle={(id) => {
    items = items.map((item) =>
      item.id === id
        ? { ...item, selected: !item.selected, count: item.count + (item.selected ? -1 : 1) }
        : item,
    );
  }}
/>
