import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { Calendar, CodeBlock, Log, Tabs, useShortcuts } from "./client.js";
import { Kbd } from "./static.js";

function stubStorage(): void {
  // Node may expose an unavailable localStorage in place of the jsdom one.
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
}

beforeEach(stubStorage);

it("renders the lines of Log", () => {
  render(
    <Log
      label="Server log"
      query="port"
      lines={[
        { id: 1, time: "2026-07-14T08:41:07Z", level: "error", text: "The port is closed" },
        { id: 2, text: "Done" },
      ]}
    />,
  );
  const log = screen.getByRole("log", { name: "Server log" });
  expect(log).toHaveAttribute("aria-live", "off");
  const [first, second] = within(log).getAllByRole("listitem");
  expect(first).toHaveTextContent("08:41:07 error The port is closed");
  expect(first).toHaveAttribute("data-tone", "danger");
  expect(first!.querySelector("mark")).toHaveTextContent("port");
  expect(second).toHaveTextContent("Done");
  expect(second).not.toHaveAttribute("data-tone");
});

it("moves the focus of Calendar over the end of a month and selects a day", () => {
  const onValueChange = vi.fn();
  const onMonthChange = vi.fn();
  render(
    <Calendar
      defaultValue="2026-07-31"
      onValueChange={onValueChange}
      onMonthChange={onMonthChange}
      isDateDisabled={(date) => date === "2026-08-02"}
      renderDay={(date) => (date === "2026-08-01" ? "2 events" : null)}
    />,
  );
  expect(screen.getByRole("grid", { name: "July 2026" })).toBeInTheDocument();
  act(() => screen.getByRole("button", { name: "Friday, July 31, 2026" }).focus());
  fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
  const day = screen.getByRole("button", { name: "Saturday, August 1, 2026 2 events" });
  expect(day).toHaveFocus();
  expect(onMonthChange.mock.calls).toEqual([["2026-08"]]);
  fireEvent.click(day);
  fireEvent.click(screen.getByRole("button", { name: "Sunday, August 2, 2026" }));
  expect(onValueChange.mock.calls).toEqual([["2026-08-01"]]);
  expect(day).toHaveAttribute("aria-pressed", "true");
});

it("keeps a controlled value and month of Calendar", () => {
  render(<Calendar value={null} month="2026-07" />);
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  fireEvent.click(screen.getByRole("button", { name: "Tuesday, July 14, 2026" }));
  expect(screen.getByRole("grid", { name: "July 2026" })).toBeInTheDocument();
  expect(document.querySelector("[aria-pressed=true]")).toBeNull();
});

it("calls the newest action of useShortcuts", () => {
  const save = vi.fn();
  function Editor() {
    const [count, setCount] = useState(0);
    useShortcuts({ n: () => setCount(count + 1), "mod+s": () => save(count) });
    return <p>{count}</p>;
  }
  const { unmount } = render(<Editor />);
  fireEvent.keyDown(document.body, { key: "n" });
  fireEvent.keyDown(document.body, { key: "n" });
  fireEvent.keyDown(document.body, { key: "s", ctrlKey: true });
  expect(save).toHaveBeenCalledWith(2);
  unmount();
  fireEvent.keyDown(document.body, { key: "s", ctrlKey: true });
  expect(save).toHaveBeenCalledTimes(1);
});

it("shares the selection of Tabs and restores it", () => {
  const items = ["npm", "pnpm"].map((id) => ({ id, label: id, content: `${id} text` }));
  const page = (
    <>
      <Tabs label="A" items={items} syncKey="manager" />
      <Tabs label="B" items={items.slice().reverse()} syncKey="manager" />
      <Tabs label="C" items={items} />
    </>
  );
  const selected = () => screen.getAllByRole("tab", { selected: true }).map((tab) => tab.textContent);
  const { unmount } = render(page);
  expect(selected()).toEqual(["npm", "pnpm", "npm"]);
  fireEvent.click(screen.getAllByRole("tab", { name: "pnpm" })[0]!);
  fireEvent.click(screen.getAllByRole("tab", { name: "npm" })[1]!);
  expect(selected()).toEqual(["npm", "npm", "npm"]);
  fireEvent.click(screen.getAllByRole("tab", { name: "pnpm" })[1]!);
  unmount();
  render(page);
  expect(selected()).toEqual(["pnpm", "pnpm", "npm"]);
});

it("shows the title of CodeBlock instead of the language", () => {
  const html = renderToString(<CodeBlock language="ts" title="main.ts" code="1" />);
  expect(html).toContain('<span class="cf-code-block__title">main.ts</span>');
  expect(html).not.toContain("cf-code-block__language");
  expect(html).toContain('aria-label="Copy main.ts"');
  expect(html).toContain('role="group" aria-label="main.ts"');
});

it("shows a key sequence", () => {
  const html = renderToString(<Kbd shortcut="g o" />);
  expect(html).toContain('<span class="cf-visually-hidden">G then O</span>');
});
