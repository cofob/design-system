import { Prose } from "@cofob/design-system-react";

export function ProseSizesExample() {
  return (
    <>
      <Prose size="narrow">
        <p>
          Narrow: the default line length for articles. Long lines are difficult to read, so the text stops
          here.
        </p>
      </Prose>
      <Prose size="default">
        <p>Default: the width of the page content. Use it for articles that contain wide tables or code.</p>
      </Prose>
      <Prose size="full">
        <p>Full: the width of the parent element. Use it when another element limits the line length.</p>
      </Prose>
    </>
  );
}
