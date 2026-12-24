import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import { Avatar, Disclosure, IconButton, Lightbox, List } from "../src/lib/index.js";

const text = (html: string) => createRawSnippet(() => ({ render: () => html }));
const html = (body: string) => body.replaceAll(/<!--[\s\S]*?-->/gu, "").replaceAll(/>\s+</gu, "><");

it("server-renders list rows with one link and separate actions", () => {
  const trailing = createRawSnippet<[{ id: string }]>((item) => ({
    render: () => `<button>Remove ${item().id}</button>`,
  }));
  const { body } = render(List, {
    props: { variant: "plain", items: [{ id: "a", title: "A", href: "/a/", trailing }] },
  });
  expect(html(body)).toContain('<ul role="list" class="cf-list" data-variant="plain">');
  expect(html(body)).toContain(
    '<a class="cf-list__link" href="/a/">A</a></div></div><div class="cf-list__trailing"><button>Remove a</button></div>',
  );
});

it("server-renders a native disclosure", () => {
  const { body } = render(Disclosure, {
    props: { heading: "More", defaultOpen: true, children: text("<p>Text</p>") },
  });
  expect(html(body)).toMatch(/<details class="cf-disclosure" open(?:="")?><summary/u);
});

it("server-renders lightbox links without a dialog", () => {
  const { body } = render(Lightbox, {
    props: { closeLabel: "Shut", children: text('<a href="/1.jpg">1</a>') },
  });
  expect(body).toContain('data-close-label="Shut"');
  expect(body).toContain('<a href="/1.jpg">');
  expect(body).not.toContain("<dialog");
});

it("adds badges to accessible names", () => {
  expect(render(IconButton, { props: { label: "Inbox", badge: 120 } }).body).toContain(
    'data-badge="99+" aria-label="Inbox, 99+"',
  );
  expect(render(IconButton, { props: { label: "Inbox", badge: 0 } }).body).not.toContain("data-badge");
  const avatar = render(Avatar, { props: { name: "Ada", badge: true, badgeLabel: "online" } }).body;
  expect(avatar).toContain('data-badge="" role="img" aria-label="Ada, online"');
});
