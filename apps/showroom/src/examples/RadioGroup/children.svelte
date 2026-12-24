<script lang="ts">
  import { Radio, RadioGroup } from "@cofob/design-system-svelte";
</script>

<RadioGroup name="deadline" label="Deadline">
  <Radio name="deadline" value="none" label="None" defaultChecked />
  <Radio name="deadline" value="date" label="On a date" />
  <input class="cf-input" type="date" name="deadlineDate" aria-label="Deadline date" />
</RadioGroup>
