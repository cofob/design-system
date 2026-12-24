import { Captcha, Stack } from "@cofob/design-system-react";

export function CaptchaStatesExample() {
  return (
    <Stack gap="sm">
      <Captcha state="idle" />
      <Captcha state="verifying" />
      <Captcha state="success" />
      <Captcha state="error" />
    </Stack>
  );
}
