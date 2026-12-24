<script lang="ts">
  import { Stack, TagsInput, Text } from "@cofob/design-system-svelte";

  let ingredients = $state(["Flour", "Water"]);
</script>

<Stack gap="sm">
  <TagsInput label="Ingredients" value={ingredients} onValueChange={(value) => (ingredients = value)} />
  <Text>Ingredients: {ingredients.length}</Text>
</Stack>
