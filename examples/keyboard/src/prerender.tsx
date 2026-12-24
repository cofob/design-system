import { renderToString } from "react-dom/server";
import { App } from "./App";

/** The build calls this function. See vite.config.ts. */
export function renderPage() {
  return renderToString(<App />);
}
