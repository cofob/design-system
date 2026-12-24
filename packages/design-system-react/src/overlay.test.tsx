import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { IconButton } from "./static.js";
import { ConfirmDialog, Dialog, Drawer, DropdownMenu, Popover, Tabs, useConfirm } from "./client.js";

beforeEach(() => {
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
const button = (name: string) => screen.getByRole("button", { name });
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

it("forwards refs to the root elements", () => {
  const dialog = createRef<HTMLDialogElement>();
  const drawer = createRef<HTMLDialogElement>();
  const confirm = createRef<HTMLDialogElement>();
  const popover = createRef<HTMLDivElement>();
  const menu = createRef<HTMLDivElement>();
  const tabs = createRef<HTMLDivElement>();
  render(
    <>
      <Dialog ref={dialog} title="Dialog" size="lg" fullScreenOnMobile />
      <Drawer ref={drawer} title="Drawer" />
      <ConfirmDialog ref={confirm} title="Confirm" />
      <Popover ref={popover} trigger="Popover" />
      <DropdownMenu ref={menu} trigger="Menu" items={[]} />
      <Tabs ref={tabs} items={[]} />
    </>,
  );
  expect([dialog, drawer, confirm, popover, menu, tabs].map((ref) => ref.current?.classList[0])).toEqual([
    "cf-dialog",
    "cf-drawer",
    "cf-dialog",
    "cf-popover",
    "cf-menu",
    "cf-tabs",
  ]);
  expect(dialog.current).toHaveAttribute("data-size", "lg");
  expect(dialog.current).toHaveAttribute("data-full-screen-on-mobile", "true");
});

it("keeps a confirmation open while pending and after a failure", async () => {
  let reject!: (error: Error) => void;
  let resolve!: () => void;
  const onConfirm = vi.fn(
    () =>
      new Promise<void>((accept, refuse) => {
        resolve = accept;
        reject = refuse;
      }),
  );
  const onOpenChange = vi.fn();
  render(
    <ConfirmDialog
      trigger="Delete"
      title="Delete?"
      tone="danger"
      confirmLabel="Yes"
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      formatError={(error) => (error as Error).message}
    />,
  );
  fireEvent.click(button("Delete"));
  const dialog = screen.getByRole<HTMLDialogElement>("alertdialog");
  expect(button("Cancel")).toHaveFocus();
  fireEvent.click(button("Yes"));
  expect(button("Yes")).toHaveAttribute("aria-busy", "true");
  fireEvent.click(button("Cancel"));
  fireEvent.click(button("Yes"));
  expect(fireEvent(dialog, new Event("cancel", { cancelable: true }))).toBe(false);
  // The browser can force the dialog closed.
  act(() => dialog.close());
  expect(dialog.open).toBe(true);
  expect(onConfirm).toHaveBeenCalledTimes(1);

  reject(new Error("No access"));
  await flush();
  expect(screen.getByRole("alert")).toHaveTextContent("No access");
  expect(button("Yes")).not.toHaveAttribute("aria-busy");
  fireEvent.click(button("Yes"));
  expect(screen.queryByRole("alert")).toBeNull();
  resolve();
  await flush();
  expect(dialog.open).toBe(false);
  expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
});

it("resolves useConfirm in StrictMode, and with false after unmounting", async () => {
  const results: boolean[] = [];
  function Example() {
    const confirm = useConfirm();
    return <button onClick={async () => results.push(await confirm({ title: "Sure?" }))}>Ask</button>;
  }
  const { unmount } = render(<Example />, { wrapper: StrictMode });
  fireEvent.click(button("Ask"));
  fireEvent.click(button("Confirm"));
  await flush();
  expect(results).toEqual([true]);
  fireEvent.click(button("Ask"));
  unmount();
  await flush();
  expect(results).toEqual([true, false]);
  expect(document.querySelector("dialog")).toBeNull();
});

it("renders groups, separators, and state items, and keeps the menu open on request", () => {
  const onSelect = vi.fn();
  render(
    <DropdownMenu
      defaultOpen
      trigger="View"
      onSelect={onSelect}
      items={[
        { id: "reload", label: "Reload", shortcut: "F5" },
        {
          id: "columns",
          label: "Columns",
          items: [{ id: "size", label: "Size", type: "checkbox", checked: true, keepOpen: true }],
        },
        { id: "sort", items: [{ id: "new", label: "Newest", type: "radio" }] },
        { id: "delete", label: "Delete" },
      ]}
    />,
  );
  expect(screen.getAllByRole("separator")).toHaveLength(3);
  expect(screen.getByRole("group", { name: "Columns" })).toBeInTheDocument();
  expect(screen.getByRole("menuitemradio")).toHaveAttribute("aria-checked", "false");
  const size = screen.getByRole("menuitemcheckbox", { name: "Size" });
  expect(size).toHaveAttribute("aria-checked", "true");
  fireEvent.click(size);
  expect(onSelect.mock.calls[0]![0].id).toBe("size");
  expect(screen.getByRole("menu")).toHaveAttribute("data-state", "open");
  fireEvent.keyDown(size, { key: "ArrowDown" });
  expect(screen.getByRole("menuitemradio")).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: "r" });
  expect(screen.getByRole("menuitem", { name: /Reload/ })).toHaveFocus();
});

it("keeps the name of an icon button that opens an overlay", () => {
  render(
    <>
      <Popover trigger={<IconButton label="Snap steps" tooltip />}>Steps</Popover>
      <Dialog title="Settings" trigger={<IconButton label="Open settings" />}>
        Settings
      </Dialog>
    </>,
  );
  expect(screen.getByRole("button", { name: "Snap steps" }).getAttribute("aria-label")).toBe("Snap steps");
  expect(screen.getByRole("button", { name: "Open settings" }).getAttribute("aria-label")).toBe(
    "Open settings",
  );
});
