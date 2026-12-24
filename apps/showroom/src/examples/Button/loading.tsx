import { useState } from "react";
import { Button } from "@cofob/design-system-react";

export function ButtonLoadingExample() {
  const [loading, setLoading] = useState(false);

  async function publish() {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setLoading(false);
  }

  return (
    <Button loading={loading} onClick={publish}>
      Publish
    </Button>
  );
}
