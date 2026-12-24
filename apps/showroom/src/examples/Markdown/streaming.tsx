import { useEffect, useState } from "react";
import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";
import { Button, Stack } from "@cofob/design-system-react";

const answer = `### Answer

The build has **two** steps:

1. Compile the packages.
2. Build the site.

~~~bash
npm run build
npm run build:site
~~~`;

export function MarkdownStreamingExample() {
  const [length, setLength] = useState(answer.length);

  useEffect(() => {
    if (length >= answer.length) return;
    const timer = setTimeout(() => setLength(length + 3), 30);
    return () => clearTimeout(timer);
  }, [length]);

  return (
    <Stack gap="md" align="start">
      <Button size="sm" onClick={() => setLength(0)}>
        Stream
      </Button>
      <Markdown source={answer.slice(0, length)} />
    </Stack>
  );
}
