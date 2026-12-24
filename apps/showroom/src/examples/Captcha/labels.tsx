import { Captcha } from "@cofob/design-system-react";

const labels = {
  idle: "Ich bin ein Mensch",
  verifying: "Wird geprüft",
  success: "Geprüft",
  error: "Prüfung fehlgeschlagen",
};

export function CaptchaLabelsExample() {
  return <Captcha labels={labels} lang="de" />;
}
