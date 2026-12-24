import { ThemeProvider, ToastProvider, ToastViewport } from "@cofob/design-system-react";
import type { ReactPage } from "./react";

/** The providers that a complete page expects. */
const ReactProviders: ReactPage = ({ page: Page }) => (
  <ThemeProvider>
    <ToastProvider>
      <Page />
      <ToastViewport />
    </ToastProvider>
  </ThemeProvider>
);

export default ReactProviders;
