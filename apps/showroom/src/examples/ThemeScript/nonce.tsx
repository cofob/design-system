import { ThemeScript } from "@cofob/design-system-react";

export function ThemeScriptNonceExample() {
  // Use the nonce of the Content-Security-Policy header of this response.
  return <ThemeScript nonce="r4nd0m" />;
}
