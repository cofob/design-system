import { Button, Inline, VisuallyHidden } from "@cofob/design-system-react";

export function VisuallyHiddenHeadingExample() {
  return (
    <section aria-labelledby="filters-title">
      <VisuallyHidden as="h3" id="filters-title">
        Filters
      </VisuallyHidden>
      <Inline gap="sm">
        <Button variant="secondary">Published</Button>
        <Button variant="secondary">Drafts</Button>
      </Inline>
    </section>
  );
}
