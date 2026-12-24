import { render } from "svelte/server";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import CheckboxGroup from "../src/lib/components/CheckboxGroup.svelte";
import CommandPalette from "../src/lib/components/CommandPalette.svelte";
import CopyButton from "../src/lib/components/CopyButton.svelte";
import FieldList from "../src/lib/components/FieldList.svelte";
import NumberField from "../src/lib/components/NumberField.svelte";
import SegmentedControl from "../src/lib/components/SegmentedControl.svelte";
import TableOfContents from "../src/lib/components/TableOfContents.svelte";

const tag = (body: string, pattern: RegExp) => body.match(pattern)?.[0] ?? "";

describe("new interactive components render on the server", () => {
  it("renders SegmentedControl radios with the selected and disabled options", () => {
    const { body } = render(SegmentedControl, {
      props: {
        label: "View",
        name: "view",
        value: "board",
        class: "custom",
        fullWidth: true,
        options: [
          { value: "list", label: "List" },
          { value: "board", label: "Board" },
          { value: "map", label: "Map", disabled: true },
        ],
      },
    });
    expect(tag(body, /<fieldset[^>]*>/u)).toMatch(/cf-segmented-control custom.*data-full-width="true"/u);
    expect(tag(body, /<input[^>]*value="board"[^>]*>/u)).toContain("checked");
    expect(tag(body, /<input[^>]*value="list"[^>]*>/u)).not.toContain("checked");
    expect(tag(body, /<input[^>]*value="map"[^>]*>/u)).toContain("disabled");
    expect(body.match(/name="view"/gu)).toHaveLength(3);
  });

  it("renders CheckboxGroup values and connects the error", () => {
    const { body } = render(CheckboxGroup, {
      props: {
        name: "letters",
        label: "Letters",
        value: ["b"],
        error: "Pick one",
        options: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ],
      },
    });
    expect(tag(body, /<input[^>]*value="b"[^>]*>/u)).toContain("checked");
    expect(tag(body, /<input[^>]*value="a"[^>]*>/u)).not.toContain("checked");
    const describedBy = tag(body, /aria-describedby="[^"]+"/u).slice(18, -1);
    expect(describedBy).not.toBe("");
    expect(body).toContain(`id="${describedBy}"`);
    expect(body).toContain('data-invalid="true"');
  });

  it("renders NumberField with native attributes and disabled steps at a limit", () => {
    const { body } = render(NumberField, {
      props: {
        label: "Count",
        id: "count",
        value: 5,
        min: 1,
        max: 5,
        name: "count",
        description: "Up to 5.",
      },
    });
    const input = tag(body, /<input[^>]*>/u);
    expect(input).toContain('type="number"');
    expect(input).toContain('value="5"');
    expect(input).toContain('max="5"');
    expect(input).toContain('name="count"');
    expect(tag(body, /<button[^>]*data-cf-number-increment[^>]*>/u)).toContain('aria-disabled="true"');
    expect(tag(body, /<button[^>]*data-cf-number-decrement[^>]*>/u)).not.toContain("aria-disabled");
    expect(render(NumberField, { props: { label: "Count" } }).body).not.toContain('value="null"');
  });

  it("renders CopyButton with an idle state and an empty live region", () => {
    const { body } = render(CopyButton, {
      props: { value: "secret", copyLabel: "Copy token", iconOnly: true },
    });
    expect(body).toContain('data-copy-state="idle"');
    expect(body).toMatch(/cf-visually-hidden[^>]*data-cf-copy-label[^>]*>[\s\S]*Copy token/u);
    expect(body).toMatch(/aria-live="polite"/u);
    expect(body).not.toContain("secret");
  });

  it("renders nested TableOfContents links that work without JavaScript", () => {
    const { body } = render(TableOfContents, {
      props: { activeId: "b", items: [{ id: "a", label: "A", children: [{ id: "b", label: "B" }] }] },
    });
    expect(body.match(/<ol/gu)).toHaveLength(2);
    expect(tag(body, /<a[^>]*href="#b"[^>]*>/u)).toContain('aria-current="location"');
    expect(tag(body, /<a[^>]*href="#a"[^>]*>/u)).not.toContain("aria-current");
  });

  it("renders a closed CommandPalette with links, buttons, and disabled commands", () => {
    const { body } = render(CommandPalette, {
      props: {
        id: "palette",
        groups: [
          {
            id: "go",
            label: "Go",
            commands: [
              { id: "docs", label: "Docs", href: "/docs" },
              { id: "archive", label: "Archive", disabled: true, shortcut: "A" },
            ],
          },
        ],
      },
    });
    expect(tag(body, /<dialog[^>]*>/u)).toContain('data-state="closed"');
    expect(tag(body, /<dialog[^>]*>/u)).not.toMatch(/\sopen[\s=>]/u);
    expect(tag(body, /<a[^>]*role="option"[^>]*>/u)).toContain('href="/docs"');
    expect(tag(body, /<button[^>]*role="option"[^>]*>/u)).toContain('aria-disabled="true"');
    expect(body).toContain('aria-expanded="false"');
    expect(body).toMatch(/<kbd[^>]*>A<\/kbd>/u);
  });
});

describe("FieldList", () => {
  it("renders a spare row for a page without JavaScript", () => {
    const list = (max: number) =>
      render(FieldList, {
        props: {
          label: "Guests",
          spareRow: true,
          max,
          createItem: () => ({ id: "new" }),
          children: createRawSnippet<[{ id: string | number }, { index: number }]>((_item, row) => ({
            render: () => `<input name="guest-${row().index}" />`,
          })),
        },
      }).body;
    expect(list(1)).toMatch(/<noscript>.*name="guest-0"/s);
    expect(list(0)).not.toContain("guest-0");
  });
});
