import { useState } from "react";
import { Code, Text } from "@cofob/design-system-react";

export function CodeLabelsExample() {
  const [copied, setCopied] = useState(0);
  return (
    <>
      <Text>
        Use the image{" "}
        <Code
          copyable
          copyLabel="Copy the image name"
          copiedLabel="Image name copied"
          copyErrorLabel="Copy it by hand"
          copyResetAfter={4000}
          onCopyStateChange={(state) => {
            if (state === "copied") setCopied((count) => count + 1);
          }}
        >
          relay:2.4.0
        </Code>
        .
      </Text>
      <Text tone="muted">Copied: {copied}</Text>
    </>
  );
}
