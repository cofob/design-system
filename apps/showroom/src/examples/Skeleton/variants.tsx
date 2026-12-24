import { Skeleton, Stack } from "@cofob/design-system-react";

export function SkeletonVariantsExample() {
  return (
    <Stack gap="md">
      <Skeleton variant="text" width="12rem" />
      <Skeleton variant="rectangle" width="12rem" height="6rem" />
      <Skeleton variant="circle" width="3rem" height="3rem" />
    </Stack>
  );
}
