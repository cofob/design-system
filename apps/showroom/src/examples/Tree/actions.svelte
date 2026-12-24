<script lang="ts">
  import { Eye, EyeOff } from "@lucide/svelte";
  import { Tree } from "@cofob/design-system-svelte";

  let hidden = $state<readonly string[]>(["wheels"]);

  function layer(id: string, label: string) {
    const isHidden = hidden.includes(id);
    return {
      id,
      label,
      muted: isHidden,
      actions: [
        {
          id: "visibility",
          label: `${isHidden ? "Show" : "Hide"} ${label}`,
          icon: isHidden ? eyeOff : eye,
          active: isHidden,
          onSelect: () => (hidden = isHidden ? hidden.filter((entry) => entry !== id) : [...hidden, id]),
        },
      ],
    };
  }
</script>

{#snippet eye()}<Eye />{/snippet}
{#snippet eyeOff()}<EyeOff />{/snippet}

<Tree
  label="Layers"
  defaultExpanded={["car"]}
  items={[{ ...layer("car", "Car"), children: [layer("body", "Body"), layer("wheels", "Wheels")] }]}
/>
