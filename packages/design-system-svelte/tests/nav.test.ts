import { render } from "svelte/server";
import { expect, it } from "vitest";
import Navbar from "../src/lib/components/Navbar.svelte";
import Prose from "../src/lib/components/Prose.svelte";
import Sidebar from "../src/lib/components/Sidebar.svelte";

it("Navbar without links has no empty list", () => {
  const { body } = render(Navbar, { props: { brand: "Relay" } });
  expect(body).toContain('aria-label="Main navigation"');
  expect(body).not.toContain("<ul");
});

it("Prose is an article, as in React", () => {
  expect(render(Prose).body).toContain('<article class="cf-prose"');
});

it("Sidebar has the links in the server output, once", () => {
  const { body } = render(Sidebar, {
    props: {
      class: "custom",
      groups: [
        {
          id: "docs",
          label: "Docs",
          collapsible: true,
          defaultOpen: false,
          links: [{ href: "/a", label: "A", current: true }],
        },
      ],
    },
  });
  expect(body.match(/href="\/a"/gu)).toHaveLength(1);
  expect(body).toContain('aria-current="page"');
  expect(body).toMatch(/<details[^>]* open/u);
  expect(body).toContain("cf-sidebar custom");
});
