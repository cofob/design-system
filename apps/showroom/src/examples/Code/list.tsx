import { Code, DescriptionList } from "@cofob/design-system-react";

export function CodeListExample() {
  return (
    <DescriptionList>
      <div>
        <dt>Branch</dt>
        <dd>
          <Code>main</Code>
        </dd>
      </div>
      <div>
        <dt>Image</dt>
        <dd>
          <Code>registry.example.com/relay@sha256:9f2b6c1d04e7a35c8b1f</Code>
        </dd>
      </div>
    </DescriptionList>
  );
}
