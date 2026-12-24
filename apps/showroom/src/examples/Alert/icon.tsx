import { Alert } from "@cofob/design-system-react";
import { TriangleAlert } from "lucide-react";

export function AlertIconExample() {
  return (
    <Alert tone="warning" icon={TriangleAlert} title="Storage is almost full">
      9.6 GB of 10 GB used.
    </Alert>
  );
}
