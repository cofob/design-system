<script lang="ts">
  import {
    Alert,
    Grid,
    RadioGroup,
    Section,
    SegmentedControl,
    Select,
    Split,
    Stack,
    Stat,
  } from "@cofob/design-system-svelte";
  import EyepieceView from "./EyepieceView.svelte";
  import { eyepieces, getView, instruments } from "./instruments";
  import { targets } from "./targets";

  let instrumentId = $state("refractor");
  let eyepiece = $state("24");
  let targetId = $state("moon");

  const instrument = $derived(instruments.find(({ id }) => id === instrumentId)!);
  const target = $derived(targets.find(({ id }) => id === targetId)!);
  const view = $derived(getView(instrument, Number(eyepiece)));
  const field = $derived(
    view.field >= 1
      ? { value: view.field.toFixed(1), unit: "°" }
      : { value: (view.field * 60).toFixed(0), unit: "′" },
  );
</script>

{#snippet controls()}
  <Stack gap="lg">
    <Select
      label="Object"
      options={targets.map(({ id, name }) => ({ value: id, label: name }))}
      bind:value={targetId}
    />
    <RadioGroup
      name="instrument"
      label="Instrument"
      options={instruments.map(({ id, name, aperture, focalLength, use }) => ({
        value: id,
        label: name,
        description: `${aperture} mm, focal length ${focalLength} mm. ${use}.`,
      }))}
      bind:value={instrumentId}
    />
    <SegmentedControl
      label="Eyepiece"
      size="sm"
      options={eyepieces.map((length) => ({ value: String(length), label: `${length} mm` }))}
      bind:value={eyepiece}
    />
    <Grid columns={3} minColumnWidth="5rem">
      <Stat label="Magnification" value={Math.round(view.magnification)} unit="×" />
      <Stat label="Visible sky" value={field.value} unit={field.unit} />
      <Stat label="Exit pupil" value={view.exitPupil.toFixed(1)} unit="mm" />
    </Grid>
    {#if view.exitPupil < target.exitPupil}
      <Alert tone="info"
        >The picture is too dark for this object. Use an eyepiece with a longer focal length.</Alert
      >
    {:else if view.exitPupil > 7}
      <Alert tone="info"
        >The light beam is wider than the pupil of the eye, so a part of the light is lost.</Alert
      >
    {/if}
  </Stack>
{/snippet}

<Section
  id="instruments"
  title="Instruments"
  description="The circle shows the size of an object in the eyepiece. The eye sees less color and fewer details than a photo."
  spacing="lg"
>
  <Split sidePosition="end" sideWidth="40%" style="align-items: center" side={controls}>
    <div class="view">
      <EyepieceView
        {target}
        field={view.field}
        label={`${target.name} in the ${instrument.name}, ${Math.round(view.magnification)} times larger`}
      />
    </div>
  </Split>
</Section>

<style>
  .view {
    inline-size: min(100%, 48rem, max(20rem, 76svh));
    margin-inline: auto;
  }
</style>
