import { Avatar, Inline } from "@cofob/design-system-react";

export function AvatarSizesExample() {
  return (
    <Inline gap="sm">
      <Avatar name="Ada Lovelace" size="sm" />
      <Avatar name="Alan Turing" size="md" />
      <Avatar name="Radia Perlman" size="lg" />
    </Inline>
  );
}
