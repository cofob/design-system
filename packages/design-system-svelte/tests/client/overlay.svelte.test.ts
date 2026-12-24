import { flushSync, mount, unmount } from "svelte";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmDialog, Dialog, Drawer, DropdownMenu } from "../../src/lib/index.js";
import OverlayHarness from "./OverlayHarness.svelte";

beforeEach(() => {
  document.body.innerHTML = "";
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (returnValue) {
    this.open = false;
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.dispatchEvent(new Event("close"));
  };
});
const button = (name: string) =>
  [...document.querySelectorAll("button")].find((item) => item.textContent?.trim() === name)!;
const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  flushSync();
};
const click = (name: string) => {
  button(name).click();
  flushSync();
};

it("keeps a confirmation open while pending and after a failure", async () => {
  let reject!: (error: Error) => void;
  const onConfirm = vi.fn(() => new Promise<void>((_, refuse) => (reject = refuse)));
  const onOpenChange = vi.fn();
  const instance = mount(ConfirmDialog, {
    target: document.body,
    props: {
      defaultOpen: true,
      title: "Delete?",
      tone: "danger",
      confirmLabel: "Yes",
      onConfirm,
      onOpenChange,
    },
  });
  flushSync();
  const dialog = document.querySelector("dialog")!;
  expect(document.activeElement).toBe(button("Cancel"));
  click("Yes");
  expect(button("Yes").getAttribute("aria-busy")).toBe("true");
  click("Cancel");
  click("Yes");
  // The browser can force the dialog closed.
  dialog.close();
  flushSync();
  expect(dialog.open).toBe(true);
  expect(onConfirm).toHaveBeenCalledTimes(1);
  reject(new Error("No"));
  await flush();
  expect(document.querySelector("[role=alert]")!.textContent).toBe("The action failed. Try again.");
  click("Cancel");
  expect(dialog.open).toBe(false);
  expect(document.querySelector("[role=alert]")).toBeNull();
  expect(onOpenChange.mock.calls).toEqual([[false]]);
  await unmount(instance);
});

it("resolves useConfirm, and with false after unmounting", async () => {
  const results: boolean[] = [];
  const instance = mount(OverlayHarness, {
    target: document.body,
    props: { onResult: (confirmed: boolean) => results.push(confirmed) },
  });
  click("Ask");
  click("Confirm");
  await flush();
  expect(results).toEqual([true]);
  click("Ask");
  await unmount(instance);
  await flush();
  expect(results).toEqual([true, false]);
  expect(document.querySelector("dialog")).toBeNull();
});

it("renders groups and state items, and keeps the menu open on request", async () => {
  const onSelect = vi.fn();
  const onOpenChange = vi.fn();
  const instance = mount(DropdownMenu, {
    target: document.body,
    props: {
      defaultOpen: true,
      onSelect,
      onOpenChange,
      items: [
        { id: "reload", label: "Reload", shortcut: "F5" },
        {
          id: "columns",
          label: "Columns",
          items: [{ id: "size", label: "Size", type: "checkbox", checked: true, keepOpen: true }],
        },
        { id: "sort", items: [{ id: "new", label: "Newest", type: "radio" }] },
        { id: "delete", label: "Delete" },
      ],
    },
  });
  flushSync();
  expect(document.querySelectorAll("[role=separator]")).toHaveLength(3);
  expect(document.querySelector("[role=menuitemradio]")!.getAttribute("aria-checked")).toBe("false");
  const size = document.querySelector<HTMLElement>("[role=menuitemcheckbox]")!;
  expect(size.getAttribute("aria-checked")).toBe("true");
  size.click();
  expect(onSelect.mock.calls[0]![0].id).toBe("size");
  expect(onOpenChange).not.toHaveBeenCalled();
  size.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  expect(document.activeElement!.getAttribute("role")).toBe("menuitemradio");
  await unmount(instance);
});

it.each([Dialog, Drawer])("ignores a close event that comes after the removal", async (component) => {
  const onError = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", onError);
  const onOpenChange = vi.fn();
  const instance = mount(component, {
    target: document.body,
    props: { defaultOpen: true, title: "Late", onOpenChange },
  });
  flushSync();
  const dialog = document.querySelector("dialog")!;
  await unmount(instance);
  dialog.open = false;
  dialog.dispatchEvent(new Event("close"));
  window.removeEventListener("error", onError);
  expect(onError).not.toHaveBeenCalled();
  expect(onOpenChange).not.toHaveBeenCalled();
});
