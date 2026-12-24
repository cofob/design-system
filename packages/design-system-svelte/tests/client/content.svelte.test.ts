import { createRawSnippet, flushSync, mount, unmount } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { Disclosure, Lightbox } from "../../src/lib/index.js";

let mounted: Record<string, unknown> | undefined;
afterEach(async () => {
  if (mounted) await unmount(mounted);
  mounted = undefined;
});

it("Disclosure reports clicks and follows the browser", () => {
  const onOpenChange = vi.fn();
  mounted = mount(Disclosure, { target: document.body, props: { heading: "More", onOpenChange } });
  flushSync();
  const details = document.querySelector("details")!;
  document.querySelector("summary")!.click();
  flushSync();
  expect(details.open).toBe(true);
  details.open = false;
  details.dispatchEvent(new Event("toggle"));
  flushSync();
  expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  expect(details.open).toBe(false);
});

it("Lightbox keeps the bound index when the binding refuses a change", async () => {
  const children = createRawSnippet(() => ({
    render: () => `<p><a href="/1.jpg"><img alt="One"></a><a href="/2.jpg"><img alt="Two"></a></p>`,
  }));
  const onIndexChange = vi.fn();
  mounted = mount(Lightbox, {
    target: document.body,
    props: {
      children,
      onIndexChange,
      get index() {
        return 0;
      },
      set index(_) {},
    },
  });
  flushSync();
  const dialog = document.querySelector(".cf-lightbox__dialog")!;
  expect(dialog.textContent).toContain("1 / 2");
  dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
  flushSync();
  expect(onIndexChange).toHaveBeenCalledWith(1);
  expect(dialog.textContent).toContain("1 / 2");
  await unmount(mounted);
  mounted = undefined;
  expect(document.querySelector(".cf-lightbox__dialog")).toBeNull();
});
