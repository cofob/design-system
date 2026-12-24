import { Heading, SkipLink } from "@cofob/design-system-react";

export function SkipLinkExample() {
  return (
    <>
      <SkipLink />
      <main id="main-content" tabIndex={-1}>
        <Heading level={1}>Field notes</Heading>
      </main>
    </>
  );
}
