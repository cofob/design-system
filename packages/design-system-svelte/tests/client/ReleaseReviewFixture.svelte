<script lang="ts">
  import { EmojiPicker, Radio, RadioGroup } from "../../src/lib/index.js";

  interface Props {
    onValueChange?: (value: string) => void;
  }

  let { onValueChange }: Props = $props();
  let value = $state("");
  let groups = $state([{ id: "all", label: "All", items: [{ id: "cat", label: "Cat", icon: "C" }] }]);

  export const getValue = () => value;
  export const addItem = () => groups[0]!.items.push({ id: "dog", label: "Dog", icon: "D" });
</script>

<form>
  <RadioGroup name="deadline" label="Deadline" bind:value {onValueChange}>
    <Radio name="deadline" value="none" label="None" defaultChecked />
    <Radio name="deadline" value="date" label="On a date" />
  </RadioGroup>
</form>
<EmojiPicker {groups} />
