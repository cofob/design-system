import { html } from "./site/js/html.js";
import { updateStates } from "./site/js/model.js";

/** RSS with one entry for each incident. The addresses in a feed must be absolute. */
export const createFeed = ({ incidents, updatedAt }, site) =>
  html`<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
  <channel>
    <title>Norrvik status</title>
    <link>${site}</link>
    <description>Incidents of all services</description>
    <lastBuildDate>${new Date(updatedAt).toUTCString()}</lastBuildDate>
    ${incidents.slice(0, 20).map(
      ({ id, title, updates }) =>
        html`<item>
      <title>${title}</title>
      <link>${site}history/#${id}</link>
      <guid isPermaLink="false">${id}</guid>
      <pubDate>${new Date(updates.at(-1).at).toUTCString()}</pubDate>
      <description>${updates.map(({ state, text }) => `${updateStates[state].label}: ${text}`).join(" ")}</description>
    </item>
    `,
    )}
  </channel>
</rss>
`;
