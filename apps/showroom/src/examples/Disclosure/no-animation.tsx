import { Disclosure } from "@cofob/design-system-react";

export function DisclosureNoAnimationExample() {
  return (
    <Disclosure animate={false} heading="System requirements">
      Node.js 24 and 2 GB of memory.
    </Disclosure>
  );
}
