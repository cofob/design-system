import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import { ActionBar, AppShell, Footer, PageLinks, Section } from "../src/lib/index.js";

const children = createRawSnippet(() => ({ render: () => "<i>1</i>" }));

it("PageLinks has only the links that exist", () => {
  const { body } = render(PageLinks, { props: { next: { href: "/b", title: "B" } } });
  expect(body.match(/<a /gu)).toHaveLength(1);
  expect(body).toContain('rel="next"');
  expect(body).toContain(">Next<");
  expect(render(PageLinks).body).not.toContain("<nav");
});

it("Section wraps the content only side by side", () => {
  const props = { title: "Rules", children };
  expect(render(Section, { props }).body).not.toContain("cf-section__content");
  const { body } = render(Section, { props: { ...props, layout: "side-by-side", titleSize: "md" } });
  expect(body).toContain('data-layout="side-by-side"');
  expect(body).toContain('data-size="md"');
  expect(body).toContain("cf-section__content");
});

it("Section takes its name from the title, unless it has another name", () => {
  const { body } = render(Section, { props: { title: "Rules" } });
  const id = /aria-labelledby="([^"]+)"/u.exec(body)?.[1];
  expect(body).toContain(`id="${id}">Rules</h2>`);
  expect(render(Section, { props: { title: "Rules", "aria-label": "Other" } }).body).not.toContain(
    "aria-labelledby",
  );
  expect(render(Section, { props: { title: "Rules", "aria-labelledby": "other" } }).body).toContain(
    'aria-labelledby="other"',
  );
  expect(render(Section, { props: { children } }).body).not.toContain("aria-labelledby");
});

it("AppShell and ActionBar have no attributes and parts for defaults", () => {
  expect(render(AppShell).body).not.toContain("data-");
  expect(render(AppShell, { props: { width: "wide", fullHeight: true } }).body).toContain(
    'data-width="wide" data-full-height="true"',
  );
  expect(render(ActionBar, { props: { actions: children } }).body).not.toContain("cf-action-bar__content");
});

it("Footer without a brand has only the parts with content", () => {
  const { body } = render(Footer, { props: { brand: null } });
  expect(body).not.toContain("cf-footer__main");
  expect(body).toContain(`<p>© ${new Date().getFullYear()}</p>`);
  const groups = [{ title: "Site", links: [{ href: "/", label: "Home" }] }];
  expect(render(Footer, { props: { brand: null, groups } }).body).not.toContain("cf-footer__brand");
  expect(render(Footer).body).toContain("<strong>cofob</strong>");
});
