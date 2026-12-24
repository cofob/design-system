import { useState } from "react";
import { Stack, TagsInput, Text } from "@cofob/design-system-react";

export function TagsInputControlledExample() {
  const [ingredients, setIngredients] = useState(["Flour", "Water"]);

  return (
    <Stack gap="sm">
      <TagsInput label="Ingredients" value={ingredients} onValueChange={setIngredients} />
      <Text>Ingredients: {ingredients.length}</Text>
    </Stack>
  );
}
