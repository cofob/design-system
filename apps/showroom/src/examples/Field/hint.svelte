<script lang="ts">
  import { Field } from "@cofob/design-system-svelte";
</script>

<Field label="Start time" forId="start-time" description="In your time zone." required>
  <input
    class="cf-input"
    id="start-time"
    name="startTime"
    type="time"
    aria-describedby="start-time-description"
    required
  />
</Field>
