import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Dialog,
  Popover,
  Tabs,
  ThemeProvider,
  ThemeToggle,
  toast,
  ToastProvider,
  ToastViewport,
  Tooltip,
} from "./client.js";
import { ThemeScript } from "./static.js";

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.removeAttribute("data-theme");
});

function installDialog() {
  const prototype = HTMLDialogElement.prototype;
  Object.defineProperty(prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    },
  });
}

describe("React overlays", () => {
  it("reopens a controlled dialog that the platform closed but the parent keeps open", () => {
    installDialog();
    const onOpenChange = vi.fn();
    render(<Dialog open title="Locked" onOpenChange={onOpenChange} />);
    const dialog = screen.getByRole<HTMLDialogElement>("dialog");
    act(() => dialog.close());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(dialog.open).toBe(true);
  });

  it("returns focus when an open dialog unmounts", () => {
    installDialog();
    function Example() {
      const [mounted, setMounted] = useState(false);
      return (
        <>
          <button onClick={() => setMounted(true)}>Open</button>
          {mounted ? (
            <Dialog open title="Temporary">
              <button onClick={() => setMounted(false)}>Unmount</button>
            </Dialog>
          ) : null}
        </>
      );
    }
    render(<Example />);
    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);
    const unmount = screen.getByRole("button", { name: "Unmount" });
    unmount.focus();
    fireEvent.click(unmount);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
  });

  it("anchors a popover to a trigger component that drops its class name", () => {
    const Bare = ({ onClick }: { onClick?: () => void }) => <button onClick={onClick}>Bare</button>;
    render(<Popover trigger={<Bare />}>Content</Popover>);
    fireEvent.click(screen.getByRole("button", { name: "Bare" }));
    expect(screen.getByText("Content")).toHaveAttribute("data-state", "open");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.getByText("Content")).toHaveAttribute("data-state", "closed");
  });

  it("keeps tabs reachable when the active tab disappears, and links ids with spaces", () => {
    const items = [
      { id: "first tab", label: "First", content: "First panel" },
      { id: "second tab", label: "Second", content: "Second panel" },
    ];
    const { rerender } = render(<Tabs items={items} defaultValue="second tab" />);
    const second = screen.getByRole("tab", { name: "Second" });
    expect(document.getElementById(second.getAttribute("aria-controls")!)).toHaveTextContent("Second panel");
    expect(second.getAttribute("aria-controls")).not.toContain(" ");
    rerender(<Tabs items={items.slice(0, 1)} defaultValue="second tab" />);
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("First panel")).toBeVisible();
  });

  it("reports each uncontrolled theme change once, with the current callback", () => {
    const stale = vi.fn();
    const onPreferenceChange = vi.fn();
    const { rerender } = render(
      <ThemeProvider onPreferenceChange={stale}>
        <ThemeToggle />
      </ThemeProvider>,
    );
    rerender(
      <ThemeProvider onPreferenceChange={onPreferenceChange}>
        <ThemeToggle />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button"));
    expect(onPreferenceChange.mock.calls).toEqual([["light"], ["dark"]]);
    expect(stale).not.toHaveBeenCalled();
    expect(localStorage.getItem("cf-theme")).toBe("dark");
  });

  it("does not apply a theme that a controlled parent refuses, or one from another tab", () => {
    const onPreferenceChange = vi.fn();
    render(
      <ThemeProvider preference="light" onPreferenceChange={onPreferenceChange}>
        <ThemeToggle />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onPreferenceChange).toHaveBeenCalledWith("dark");
    window.dispatchEvent(new StorageEvent("storage", { key: "cf-theme", newValue: "dark" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("cf-theme")).toBe("light");
  });

  it("completes partial theme labels and enters the cycle at a visible change", () => {
    render(
      <ThemeProvider preference="system">
        <ThemeToggle cycle={["light", "dark"]} labels={{ light: "Day" }} />
      </ThemeProvider>,
    );
    // jsdom resolves the system preference to light, so "light" would change nothing.
    expect(screen.getByRole("button")).toHaveAccessibleName("System theme. Switch to Dark theme.");
  });

  it("renders the theme script for the provider default", () => {
    const { container } = render(<ThemeScript defaultPreference="dark" />);
    expect(container.querySelector("script")!.textContent).toContain(':"dark"');
  });

  it("follows a tooltip child that swaps its interactive element", async () => {
    const { rerender } = render(
      <Tooltip content="Help" delay={0}>
        <button key="a">First</button>
      </Tooltip>,
    );
    rerender(
      <Tooltip content="Help" delay={0}>
        <a key="b" href="#help">
          Second
        </a>
      </Tooltip>,
    );
    await act(async () => {});
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("aria-describedby", expect.stringMatching(/.+/));
    fireEvent.focus(link);
    expect(document.querySelector(".cf-tooltip")).toHaveAttribute("data-state", "open");
  });

  it("holds a focused toast and never expires an infinite one", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastViewport />
        <button>Elsewhere</button>
      </ToastProvider>,
    );
    act(() => {
      toast({ title: "Forever", duration: Infinity });
      toast({ title: "Short", duration: 100 });
    });
    screen.getAllByRole("button", { name: "Dismiss notification" })[1]!.focus();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("Short")).toBeInTheDocument();
    screen.getByRole("button", { name: "Elsewhere" }).focus();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByText("Short")).toBeNull();
    expect(screen.getByText("Forever")).toBeInTheDocument();
  });
});
