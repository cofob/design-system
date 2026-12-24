import { Code, DescriptionList } from "@cofob/design-system-react";

export function CodeHoverExample() {
  return (
    <DescriptionList>
      <div>
        <dt>Address</dt>
        <dd>
          <Code copyable="hover">relay-01.example.com</Code>
        </dd>
      </div>
      <div>
        <dt>Fingerprint</dt>
        <dd>
          <Code copyable="hover">SHA256:9f2b6c1d04e7a35c8b1f</Code>
        </dd>
      </div>
    </DescriptionList>
  );
}
