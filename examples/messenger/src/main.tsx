import "@cofob/design-system-css/index.css";
import "@cofob/design-system-markdown/styles.css";
import "./messenger.css";
import { ThemeProvider, ToastProvider, ToastViewport } from "@cofob/design-system-react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.querySelector("#root")!).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <App />
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
);
