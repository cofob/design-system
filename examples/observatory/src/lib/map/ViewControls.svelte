<script lang="ts">
  import { ButtonGroup, Combobox, IconButton, Inline, ToggleGroup } from "@cofob/design-system-svelte";
  import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, ZoomIn, ZoomOut } from "@lucide/svelte";
  import { getObject, skyObjects } from "../sky/objects";
  import { getSky } from "./sky.svelte";

  const sky = getSky();
  const options = skyObjects.map(({ id, name, type }) => ({ value: id, label: name, description: type }));

  const move = (azimuth: number, altitude: number) =>
    sky.setCamera({
      ...sky.camera,
      azimuth: sky.camera.azimuth + azimuth,
      altitude: sky.camera.altitude + altitude,
    });
  const zoom = (factor: number) => sky.setCamera({ ...sky.camera, field: sky.camera.field * factor });
</script>

<Inline class="cf-screen-only" align="end">
  <div style="flex: 1 1 12rem">
    <Combobox
      label="Find an object"
      placeholder="Jupiter, Vega, M42"
      {options}
      value={sky.selectedId ?? ""}
      onValueChange={(id) => {
        const object = getObject(id);
        if (object && sky.now) sky.show(object);
      }}
    />
  </div>
  <Inline gap="sm" style="min-block-size: var(--cf-control-height-md)">
    <ButtonGroup label="Direction" attached>
      <IconButton label="Look left" variant="secondary" size="sm" onclick={() => move(-20, 0)}
        ><ArrowLeft /></IconButton
      >
      <IconButton label="Look right" variant="secondary" size="sm" onclick={() => move(20, 0)}
        ><ArrowRight /></IconButton
      >
      <IconButton label="Look up" variant="secondary" size="sm" onclick={() => move(0, 12)}
        ><ArrowUp /></IconButton
      >
      <IconButton label="Look down" variant="secondary" size="sm" onclick={() => move(0, -12)}
        ><ArrowDown /></IconButton
      >
    </ButtonGroup>
    <ButtonGroup label="Zoom" attached>
      <IconButton label="Zoom in" variant="secondary" size="sm" onclick={() => zoom(0.75)}
        ><ZoomIn /></IconButton
      >
      <IconButton label="Zoom out" variant="secondary" size="sm" onclick={() => zoom(1 / 0.75)}
        ><ZoomOut /></IconButton
      >
      <IconButton label="Reset view" variant="secondary" size="sm" onclick={() => sky.resetCamera()}
        ><RotateCcw /></IconButton
      >
    </ButtonGroup>
    <ToggleGroup
      label="Layers"
      size="sm"
      multiple
      items={[
        { value: "lines", label: "Lines" },
        { value: "names", label: "Names" },
        { value: "grid", label: "Grid" },
      ]}
      bind:value={sky.layers}
    />
  </Inline>
</Inline>
