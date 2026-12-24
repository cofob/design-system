import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import {
  ButtonGroup,
  CheckboxGroup,
  DescriptionList,
  Figure,
  Grid,
  Kbd,
  Stat,
  Timeline,
  VisuallyHidden,
} from "../src/lib/index.js";

const text = (html: string) => createRawSnippet(() => ({ render: () => html }));
const withoutComments = (html: string) => html.replaceAll(/<!--[\s\S]*?-->/gu, "");
const visibleText = (html: string) =>
  withoutComments(html)
    .replaceAll(/<[^>]+>/gu, "")
    .replaceAll(/\s+/gu, " ")
    .trim();

describe("static layout components", () => {
  it("server-renders grid options and merges style", () => {
    const { body } = render(Grid, {
      props: {
        as: "ul",
        columns: 3,
        minColumnWidth: "10rem",
        gap: "lg",
        style: "color:red",
        class: "custom",
      },
    });
    expect(body).toMatch(/<ul class="cf-grid custom" data-columns="3" data-gap="lg" data-align="stretch"/u);
    expect(body).toContain('style="--cf-grid-min-column:10rem;color:red"');
    expect(render(Grid, { props: {} }).body).not.toContain("style=");
  });

  it("server-renders the column width of DescriptionList and CheckboxGroup and merges style", () => {
    const list = render(DescriptionList, {
      props: { minColumnWidth: "9rem", termWidth: "6rem", style: "color:red" },
    });
    expect(list.body).toContain(
      'style="--cf-description-list-term-width:6rem;--cf-description-list-min-column:9rem;color:red"',
    );
    const group = render(CheckboxGroup, {
      props: { name: "regions", label: "Regions", minColumnWidth: "11rem", style: "color:red" },
    });
    expect(group.body).toContain('style="--cf-checkbox-group-min-column:11rem;color:red"');
    expect(render(DescriptionList, { props: {} }).body).not.toContain("style=");
    expect(render(CheckboxGroup, { props: { name: "a", label: "A" } }).body).not.toContain("style=");
  });

  it("server-renders a labelled button group", () => {
    const { body } = render(ButtonGroup, { props: { label: "View", attached: true } });
    expect(body).toContain(
      'role="group" aria-label="View" data-orientation="horizontal" data-attached="true"',
    );
    expect(render(ButtonGroup, { props: { label: "View" } }).body).not.toContain("data-attached");
  });

  it("server-renders visually hidden headings and focusable content", () => {
    const { body } = render(VisuallyHidden, {
      props: { as: "h2", focusable: true, children: text("<b>Results</b>") },
    });
    expect(withoutComments(body)).toBe(
      '<h2 class="cf-visually-hidden" data-focusable="true"><b>Results</b></h2>',
    );
  });
});

describe("static data display components", () => {
  it("server-renders a key combination with a spoken label", () => {
    const { body } = render(Kbd, { props: { keys: ["⌘", "K"] } });
    expect(withoutComments(body)).toBe(
      '<kbd class="cf-kbd" data-combination="true"><span class="cf-visually-hidden">Command K</span><span class="cf-kbd__keys" aria-hidden="true"><kbd class="cf-kbd__key">⌘</kbd><span class="cf-kbd__separator">+</span><kbd class="cf-kbd__key">K</kbd></span></kbd>',
    );
  });

  it("server-renders grouped terms and descriptions", () => {
    const { body } = render(DescriptionList, {
      props: {
        layout: "side-by-side",
        divided: true,
        termWidth: "8rem",
        items: [
          { term: "Region", description: "eu-central" },
          { term: "Owner", description: text("<em>Ada</em>") },
        ],
      },
    });
    expect(body).toContain('data-layout="side-by-side" data-divided="true"');
    expect(body).toContain("--cf-description-list-term-width:8rem");
    expect(withoutComments(body)).toContain("<div><dt>Region</dt> <dd>eu-central</dd></div>");
    expect(withoutComments(body)).toContain("<dd><em>Ada</em></dd>");
  });

  it("keeps trend direction and tone independent and spells out both", () => {
    const { body } = render(Stat, {
      props: {
        label: "Latency",
        value: 0,
        unit: "ms",
        description: "vs last week",
        trend: { value: "12%", direction: "down", tone: "success" },
      },
    });
    expect(body).toContain('data-direction="down" data-tone="success"');
    expect(visibleText(body)).toBe("Latency 0 ms Down, favorable: ↓ 12% ✓ vs last week");
    expect(render(Stat, { props: { label: "Posts", value: "42" } }).body).not.toContain("cf-stat__meta");
  });

  it("server-renders timeline times, status text, and an empty neutral marker", () => {
    const { body } = render(Timeline, {
      props: {
        items: [
          { id: "a", title: "Started", time: "09:00", dateTime: "2026-07-19T09:00Z" },
          { id: "b", title: "Failed", time: "Later", tone: "danger", body: "Rolled back." },
        ],
      },
    });
    const html = withoutComments(body);
    expect(html).toContain('<time class="cf-timeline__time" datetime="2026-07-19T09:00Z">09:00</time>');
    expect(html).toContain('<span class="cf-timeline__marker" aria-hidden="true"></span>');
    expect(html).toContain('<span class="cf-timeline__time">Later</span>');
    expect(visibleText(body)).toBe("09:00 Started × Later Error: Failed Rolled back.");
  });

  it("server-renders the caption before or after the figure content", () => {
    const props = { number: 2, label: "Table", caption: "Build times", credit: "Source: CI" };
    const children = text("<b>content</b>");
    const top = render(Figure, { props: { ...props, captionPosition: "top" as const, children } });
    expect(visibleText(top.body)).toBe("Table 2. Build times Source: CI content");
    const bottom = render(Figure, { props: { ...props, children } });
    expect(visibleText(bottom.body)).toBe("content Table 2. Build times Source: CI");
    expect(render(Figure, { props: { children } }).body).not.toContain("figcaption");
  });
});
