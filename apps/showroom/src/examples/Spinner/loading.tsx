import { useState } from "react";
import { Button, Spinner, Stack, Text } from "@cofob/design-system-react";

export function SpinnerLoadingExample() {
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setLoading(false);
  }

  return (
    <Stack gap="md" align="start">
      <Button onClick={load}>Refresh</Button>
      {loading ? <Spinner label="Loading the total" /> : <Text>Total: 214 notes</Text>}
    </Stack>
  );
}
