import "@cofob/design-system-css/index.css";
import "./site.css";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App";

const root = document.querySelector("#root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The dev server has no prerendered page.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
