import type { Component } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import { UptimeBar } from "../src/lib/index.js";
import { hydrated } from "./hydrated.js";

// `client/release-review.svelte.test.ts` hydrates these files, because it cannot render on the server.
it.each(Object.entries(hydrated))("server-renders %s for the hydration tests", async (name, entry) => {
  const [component, props] = entry as [Component<Record<string, unknown>>, Record<string, unknown>];
  await expect(render(component, { props }).body).toMatchFileSnapshot(`server-markup/${name}.txt`);
});

it("server-renders the position of the latest uptime period", () => {
  const periods = ["Mon", "Tue", "Wed"].map((label) => ({ label, status: "Up" }));
  const { body } = render(UptimeBar, { props: { label: "API", periods } });
  expect(body).toMatch(/<input[^>]* value="2"/);
});
