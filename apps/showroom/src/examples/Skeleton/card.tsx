import { Card, Skeleton, Stack } from "@cofob/design-system-react";

export function SkeletonCardExample() {
  return (
    <Card role="status" aria-label="Loading the profile">
      <Stack gap="sm">
        <Skeleton variant="circle" width="3rem" height="3rem" />
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="text" width="80%" />
      </Stack>
    </Card>
  );
}
