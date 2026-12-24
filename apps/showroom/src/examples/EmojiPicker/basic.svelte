<script lang="ts">
  import { EmojiPicker, Stack, Text } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "people",
      label: "People",
      items: [
        { id: "smile", label: "Smile", icon: "🙂", keywords: "happy" },
        { id: "laugh", label: "Laugh", icon: "😄", keywords: "happy joke" },
        { id: "thumbs-up", label: "Thumbs up", icon: "👍", keywords: "yes ok" },
      ],
    },
    {
      id: "nature",
      label: "Nature",
      items: [
        { id: "tree", label: "Tree", icon: "🌳", keywords: "forest" },
        { id: "sun", label: "Sun", icon: "☀️", keywords: "weather" },
      ],
    },
  ];

  let chosen = $state("");
</script>

<Stack gap="sm">
  <EmojiPicker {groups} onSelect={(item) => (chosen = item.label)} />
  <Text role="status">{chosen}</Text>
</Stack>
