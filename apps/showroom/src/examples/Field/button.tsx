import { useRef } from "react";
import { Button, Field, Inline } from "@cofob/design-system-react";

export function FieldButtonExample() {
  const input = useRef<HTMLInputElement>(null);

  return (
    <Field label="Invite link" htmlFor="invite-link">
      <Inline gap="sm" wrap={false}>
        <input
          ref={input}
          className="cf-input"
          id="invite-link"
          value="https://example.com/i/4f2a"
          readOnly
        />
        <Button variant="secondary" onClick={() => input.current?.select()}>
          Select
        </Button>
      </Inline>
    </Field>
  );
}
