import { Prose } from "@cofob/design-system-react";

export function ProseElementsExample() {
  return (
    <Prose>
      <h3>Style guide</h3>
      <ul>
        <li>Use short sentences.</li>
        <li>
          Mark commands as <code>code</code>.
        </li>
      </ul>
      <ol>
        <li>Write the draft.</li>
        <li>Check the links.</li>
      </ol>
      <blockquote>
        <p>Name the source of each quotation.</p>
      </blockquote>
      <pre>
        <code>npm run build</code>
      </pre>
    </Prose>
  );
}
