import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommandPalette, Navbar, Sidebar, TabNav, useMediaQuery } from "./index.js";
import type { CommandGroup, SidebarGroup } from "./client.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const commands = (...labels: string[]): CommandGroup[] => [
  { id: "found", label: "Found", commands: labels.map((label) => ({ id: label, label })) },
];
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);

describe("Navbar", () => {
  it("has another name than a Sidebar and no empty list", () => {
    render(
      <>
        <Navbar links={[]} />
        <Sidebar groups={[]} />
      </>,
    );
    const navbar = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(navbar).queryByRole("list")).toBeNull();
  });
});

describe("useMediaQuery", () => {
  function Example({ serverValue }: { serverValue?: boolean }) {
    return <p>{String(useMediaQuery("(x)", serverValue))}</p>;
  }

  it("renders the server value on the server and hydrates without a difference", async () => {
    const listeners = new Set<() => void>();
    const media = {
      matches: true,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    };
    vi.stubGlobal("matchMedia", () => media);
    const consoleError = vi.spyOn(console, "error");
    expect(renderToString(<Example serverValue />)).toBe("<p>true</p>");
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<Example />);
    expect(container.textContent).toBe("false");
    const { unmount } = render(<Example />, { container, hydrate: true });
    expect(container.textContent).toBe("true");
    act(() => {
      media.matches = false;
      for (const listener of listeners) listener();
    });
    expect(container.textContent).toBe("false");
    unmount();
    container.remove();
    expect(listeners.size).toBe(0);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe("Sidebar", () => {
  const groups: SidebarGroup[] = [
    { id: "main", label: "Main", links: [{ href: "#a", label: "A", badge: 3 }] },
    {
      id: "more",
      label: "More",
      collapsible: true,
      defaultOpen: false,
      links: [{ href: "#b", label: "B" }],
    },
    {
      id: "current",
      label: "Current",
      collapsible: true,
      defaultOpen: false,
      links: [{ href: "#c", label: "C", current: true }],
    },
  ];

  it("has the links in the server output, once", () => {
    const html = renderToString(<Sidebar groups={groups} />);
    expect(html.match(/href="#[abc]"/gu)).toHaveLength(3);
    expect(html).toContain('aria-current="page"');
  });

  it("moves the navigation into the drawer, keeps opened groups, and closes on a link", () => {
    const { container } = render(<Sidebar groups={groups} label="Site" header="Top" className="custom" />);
    expect(container.firstElementChild).toHaveClass("cf-sidebar", "custom");
    const details = () => [...container.querySelectorAll("details")];
    expect(details().map((element) => element.open)).toEqual([false, true]);
    details()[0]!.open = true;
    fireEvent(details()[0]!, new Event("toggle"));
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const dialog = screen.getByRole("dialog", { name: "Site" });
    expect(within(dialog).getByRole("link", { name: "A 3" })).toBeInTheDocument();
    expect(container.querySelectorAll("nav")).toHaveLength(1);
    expect(details().map((element) => element.open)).toEqual([true, true]);
    fireEvent.click(screen.getByRole("link", { name: "B" }));
    expect(container.querySelector("dialog")).not.toHaveAttribute("open");
    expect(container.querySelector(".cf-sidebar > nav")).toBeInTheDocument();
  });
});

it("TabNav marks the current page", () => {
  render(
    <TabNav
      label="Project"
      links={[
        { href: "/a", label: "A" },
        { href: "/b", label: "B", current: true },
      ]}
    />,
  );
  const nav = screen.getByRole("navigation", { name: "Project" });
  expect(within(nav).getByRole("link", { current: "page" })).toHaveTextContent("B");
  expect(screen.queryByRole("tab")).toBeNull();
});

describe("CommandPalette pages and search", () => {
  const themes = (onSelect: () => void): CommandGroup[] => [
    {
      id: "do",
      label: "Do",
      commands: [
        { id: "copy", label: "Copy" },
        {
          id: "theme",
          label: "Theme",
          onSelect,
          groups: [
            {
              id: "themes",
              label: "Themes",
              commands: [
                { id: "light", label: "Light" },
                { id: "dark", label: "Dark" },
              ],
            },
          ],
        },
      ],
    },
  ];

  it("opens a page, returns, and runs a nested command", () => {
    const onSelect = vi.fn();
    const onPage = vi.fn();
    const { container } = render(
      <CommandPalette groups={themes(onPage)} trigger="Open" onSelect={onSelect} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const input = screen.getByRole("combobox");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(options()).toEqual(["Light", "Dark"]);
    expect(container.querySelector(".cf-command-palette__title")).toHaveTextContent("Theme");
    fireEvent.keyDown(input, { key: "Enter", repeat: true });
    fireEvent.change(input, { target: { value: "dark" } });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(options()).toEqual(["Dark"]);
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.keyDown(input, { key: "Backspace", repeat: true });
    expect(options()).toEqual(["Light", "Dark"]);
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(options()).toEqual(["Copy", "Theme"]);
    expect(screen.getByRole("option", { name: "Theme" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("option", { name: "Theme" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(input).toHaveFocus();
    fireEvent.click(screen.getByRole("option", { name: "Theme" }));
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelect.mock.calls[0]![0]).toMatchObject({ id: "light" });
    expect(onPage).not.toHaveBeenCalled();
    expect(container.querySelector("dialog")).not.toHaveAttribute("open");
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(options()).toEqual(["Copy", "Theme"]);
  });

  it("loads results, drops late answers, and reports a failure", async () => {
    vi.useFakeTimers();
    const answers = new Map<string, (groups: CommandGroup[]) => void>();
    const search = vi.fn((query: string) =>
      query === "fail"
        ? Promise.reject(new Error("offline"))
        : new Promise<CommandGroup[]>((resolve) => answers.set(query, resolve)),
    );
    render(<CommandPalette search={search} defaultOpen />);
    const input = screen.getByRole("combobox");
    const status = screen.getByRole("status");
    const type = async (value: string) => {
      fireEvent.change(input, { target: { value } });
      await act(() => vi.advanceTimersByTimeAsync(200));
    };
    const answer = async (query: string, ...labels: string[]) => {
      await act(async () => answers.get(query)!(commands(...labels)));
    };
    expect(status).toBeEmptyDOMElement();
    await type("a");
    expect(status).toHaveTextContent("Loading results");
    await type("an");
    await answer("an", "Anna");
    await answer("a", "Late");
    expect(options()).toEqual(["Anna"]);
    expect(status).toBeEmptyDOMElement();
    await type("fail");
    expect(status).toHaveTextContent("Could not load results");
    expect(options()).toEqual([]);
    await type("x");
    await answer("x");
    expect(status).toHaveTextContent("No commands found");
  });
});
