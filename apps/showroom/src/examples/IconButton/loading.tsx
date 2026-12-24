import { useState } from "react";
import { IconButton } from "@cofob/design-system-react";
import { RefreshCw } from "lucide-react";

export function IconButtonLoadingExample() {
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setLoading(false);
  }

  return <IconButton label="Refresh" icon={RefreshCw} loading={loading} onClick={refresh} />;
}
