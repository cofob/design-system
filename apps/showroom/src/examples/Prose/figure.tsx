import { Prose } from "@cofob/design-system-react";

export function ProseFigureExample() {
  return (
    <Prose>
      <p>The path starts at the lake.</p>
      <figure>
        <img
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 240'%3E%3Crect width='640' height='240' fill='%230369a1'/%3E%3Cpath d='M0 240 220 80l130 110 90-60 200 110z' fill='%237dd3fc'/%3E%3C/svg%3E"
          alt="Two mountains"
          width="640"
          height="240"
        />
        <figcaption>The view from the north side.</figcaption>
      </figure>
      <hr />
      <p>The second part is steep.</p>
    </Prose>
  );
}
