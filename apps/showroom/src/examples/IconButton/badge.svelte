<script lang="ts">
  import { IconButton, Inline } from "@cofob/design-system-svelte";
  import { Bell, Inbox, MessageSquare } from "@lucide/svelte";
</script>

<Inline gap="md">
  <IconButton label="Notifications" badge={3}><Bell /></IconButton>
  <IconButton label="Inbox" badge={120} badgeLabel="120 unread"><Inbox /></IconButton>
  <IconButton label="Messages" badge><MessageSquare /></IconButton>
</Inline>
