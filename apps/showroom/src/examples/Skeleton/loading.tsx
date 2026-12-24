import { useState } from "react";
import { Button, Skeleton, Stack, Text } from "@cofob/design-system-react";

export function SkeletonLoadingExample() {
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setLoading(false);
  }

  return (
    <Stack gap="md">
      <div aria-busy={loading}>
        {loading ? <Skeleton variant="text" width="14rem" /> : <Text>Last sync: 2 minutes ago</Text>}
      </div>
      <Button onClick={load}>Refresh</Button>
    </Stack>
  );
}
