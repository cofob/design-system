import { useState } from "react";
import { Button, Captcha, Stack } from "@cofob/design-system-react";
import type { CaptchaState } from "@cofob/design-system-react";

export function CaptchaFormExample() {
  const [state, setState] = useState<CaptchaState>("idle");

  // Replace the timer with a request to your verification endpoint.
  async function verify() {
    setState("verifying");
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setState("success");
  }

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack align="start">
        <Captcha state={state} onClick={verify} />
        <Button type="submit" disabled={state !== "success"}>
          Send
        </Button>
      </Stack>
    </form>
  );
}
