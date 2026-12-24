<script lang="ts">
  import { Button, NumberField, Stack } from "@cofob/design-system-svelte";

  let radius = $state(8);
  let history = $state([8]);
</script>

<Stack gap="sm" align="start">
  <NumberField
    label="Radius"
    name="radius"
    unit="px"
    scrub
    min={0}
    max={60}
    value={radius}
    onValueChange={(value) => (radius = value ?? 0)}
    onValueCommit={(value) => history.push(value ?? 0)}
  />
  <div
    style="inline-size: 120px; block-size: 120px; border: 2px solid"
    style:border-radius={`${radius}px`}
  ></div>
  <Button
    variant="secondary"
    disabled={history.length === 1}
    onclick={() => {
      history.pop();
      radius = history.at(-1)!;
    }}
  >
    Undo ({history.length - 1})
  </Button>
</Stack>
