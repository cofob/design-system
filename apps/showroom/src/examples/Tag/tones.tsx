import { Inline, Tag } from "@cofob/design-system-react";

export function TagTonesExample() {
  return (
    <Inline gap="sm">
      <Tag tone="neutral">design</Tag>
      <Tag tone="accent">typography</Tag>
      <Tag tone="info">documentation</Tag>
      <Tag tone="success">stable</Tag>
      <Tag tone="warning">deprecated</Tag>
      <Tag tone="danger">security</Tag>
    </Inline>
  );
}
