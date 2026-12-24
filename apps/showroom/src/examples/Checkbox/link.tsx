import { Checkbox, Link } from "@cofob/design-system-react";

export function CheckboxLinkExample() {
  return (
    <Checkbox name="terms" required>
      I accept the <Link href="/terms/">terms of use</Link>
    </Checkbox>
  );
}
