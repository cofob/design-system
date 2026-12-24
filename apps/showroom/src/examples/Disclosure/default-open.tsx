import { Disclosure } from "@cofob/design-system-react";

export function DisclosureDefaultOpenExample() {
  return (
    <Disclosure heading="Changes in this version" defaultOpen>
      Faster search and fewer requests.
    </Disclosure>
  );
}
