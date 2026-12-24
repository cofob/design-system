// @vitest-environment node

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { RichTextEditor } from "../src/svelte/index.js";

describe("Svelte RichTextEditor on the server", () => {
  it("renders a labelled textarea and the toolbar", () => {
    const { body } = render(RichTextEditor, {
      props: {
        id: "text",
        name: "text",
        label: "Text",
        description: "Help",
        defaultValue: "**a** <b>",
        maxlength: 20,
        required: true,
      },
    });
    expect(body).toMatch(/<label[^>]* for="text"/);
    expect(body).toMatch(/<textarea[^>]* name="text"[^>]*>\*\*a\*\* &lt;b>?/);
    expect(body).toMatch(/<textarea[^>]* aria-describedby="text-description"/);
    expect(body.match(/<button[^>]* disabled/g)).toHaveLength(16);
    expect(body).toContain('role="toolbar"');
    expect(body).toContain("9 of 20 characters");
  });

  it("renders no toolbar when it is off", () => {
    const { body } = render(RichTextEditor, { props: { label: "Text", toolbar: false } });
    expect(body).not.toContain("toolbar");
  });
});
