import { Button, Inline } from "@cofob/design-system-react";
import { ArrowRight, Save } from "lucide-react";

export function ButtonIconsExample() {
  return (
    <Inline gap="sm">
      <Button startIcon={Save}>Save</Button>
      <Button variant="secondary" endIcon={ArrowRight}>
        Next
      </Button>
      <Button variant="secondary" startIconNode="★" endIconNode="12">
        Star
      </Button>
    </Inline>
  );
}
