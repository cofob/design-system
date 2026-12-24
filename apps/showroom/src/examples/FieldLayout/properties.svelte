<script lang="ts">
  import {
    Checkbox,
    FieldLayout,
    FieldRow,
    NumberField,
    Panel,
    Select,
    Slider,
  } from "@cofob/design-system-svelte";
</script>

<div style="inline-size: 20rem; max-inline-size: 100%">
  <Panel title="Text box" density="dense">
    <FieldLayout>
      <FieldRow label="Size">
        <NumberField aria-label="Width" defaultValue={320} size="sm" />
        <NumberField aria-label="Height" defaultValue={80} size="sm" />
      </FieldRow>
      <Select label="Align" size="sm" options={[{ value: "start", label: "Start" }]} />
      <Slider label="Opacity" value={80} />
      <Slider label="Shadow" value={5} />
      <FieldRow label="State">
        <Checkbox label="Visible" size="sm" checked />
        <Checkbox label="Locked" size="sm" />
      </FieldRow>
    </FieldLayout>
  </Panel>
</div>
