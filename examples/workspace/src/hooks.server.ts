import { getThemeScript } from "@cofob/design-system-css";
import type { Handle } from "@sveltejs/kit";

/** The pages have no server HTML, so `ThemeScript` cannot add the script. It must run before the first paint. */
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) => html.replace("%theme%", () => `<script>${getThemeScript()}</script>`),
  });
