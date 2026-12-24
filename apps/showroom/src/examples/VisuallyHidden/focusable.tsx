import { Link, Text, VisuallyHidden } from "@cofob/design-system-react";

export function VisuallyHiddenFocusableExample() {
  return (
    <div>
      <VisuallyHidden focusable>
        <Link href="#results">Skip filters</Link>
      </VisuallyHidden>
      <Text id="results" tabIndex={-1}>
        Press Tab to show the link.
      </Text>
    </div>
  );
}
