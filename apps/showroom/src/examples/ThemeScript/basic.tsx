import { ThemeScript } from "@cofob/design-system-react";

export function ThemeScriptExample() {
  return (
    // The script changes the attributes of <html> before React hydrates it.
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Field notes</title>
        <ThemeScript />
      </head>
      <body>
        <h1>Field notes</h1>
      </body>
    </html>
  );
}
