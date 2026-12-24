import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import { FieldRow, Panel, Splitter, StatusBar } from "../src/lib/index.js";

it("Splitter has its sizes and named lines in the server output", () => {
  const { body } = render(Splitter, {
    props: {
      defaultValue: { a: 120 },
      panes: [
        { id: "a", label: "Files", size: 200, content: "A" },
        { id: "b", content: "B" },
      ],
    },
  });
  expect(body).toContain("--cf-splitter-size:120px");
  expect(body).toContain('aria-valuenow="120"');
  expect(body).toContain('aria-label="Files"');
  expect(body.match(/role="separator"/gu)).toHaveLength(1);
});

it("Panel has a second line below the title", () => {
  const { body } = render(Panel, { props: { title: "Ada", description: "Online" } });
  expect(body).toContain("cf-panel__heading");
  expect(body).toMatch(/cf-panel__description">\s*(?:<!--.*?-->)*Online/u);
});

it("Panel has a bar only with content, and the name of its title", () => {
  expect(render(Panel).body).not.toContain("cf-panel__bar");
  const { body } = render(Panel, { props: { title: "Notes", headingLevel: 3 } });
  const id = /aria-labelledby="([^"]+)"/u.exec(body)![1]!;
  expect(body).toMatch(new RegExp(`<h3[^>]* id="${id}"[^>]*>Notes`, "u"));
});

it("FieldRow and StatusBar are named groups", () => {
  const children = createRawSnippet(() => ({ render: () => "<i>1</i>" }));
  const row = render(FieldRow, {
    props: { label: "Size", error: "Too large.", hint: "Pixels", children },
  }).body;
  expect(row).toContain('role="group"');
  expect(row).toContain("Too large.");
  expect(row).not.toContain("Pixels");
  expect(render(StatusBar, { props: { children } }).body).toContain('aria-label="Status"');
});
