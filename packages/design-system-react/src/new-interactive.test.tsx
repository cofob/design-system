import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, useState } from "react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CheckboxGroup,
  CommandPalette,
  CopyButton,
  NumberField,
  SegmentedControl,
  TableOfContents,
} from "./client.js";
import { RadioGroup } from "./static.js";
import type { CommandGroup } from "./client.js";

const consoleError = vi.spyOn(console, "error");
beforeEach(() => consoleError.mockClear());
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  vi.useRealTimers();
});

const views = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
  { value: "map", label: "Map", disabled: true },
];

describe("SegmentedControl", () => {
  it("supports uncontrolled and controlled values", () => {
    const onValueChange = vi.fn();
    const { unmount } = render(
      <SegmentedControl label="View" options={views} defaultValue="list" onValueChange={onValueChange} />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Board" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("board");
    expect(screen.getByRole("radio", { name: "Board" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Map" })).toBeDisabled();
    unmount();

    const ref = createRef<HTMLFieldSetElement>();
    render(
      <SegmentedControl
        ref={ref}
        label="View"
        name="view"
        labelHidden
        fullWidth
        options={views}
        value="list"
        onValueChange={onValueChange}
        className="custom"
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Board" }));
    expect(onValueChange).toHaveBeenLastCalledWith("board");
    expect(screen.getByRole("radio", { name: "List" })).toBeChecked();
    expect(ref.current).toHaveClass("cf-segmented-control", "custom");
    expect(ref.current).toHaveAttribute("data-full-width", "true");
    expect(screen.getByRole("group", { name: "View" })).toBe(ref.current);
  });
});

describe("CheckboxGroup", () => {
  const options = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
  it("reports all values, keeps unrendered ones, and describes errors", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <CheckboxGroup
        name="letters"
        label="Letters"
        description="Any"
        options={options}
        value={["hidden", "a"]}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole("group", { name: "Letters" })).toHaveAccessibleDescription("Any");
    fireEvent.click(screen.getByRole("checkbox", { name: "B" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["hidden", "a", "b"]);
    expect(screen.getByRole("checkbox", { name: "B" })).not.toBeChecked();
    rerender(<CheckboxGroup name="letters" label="Letters" options={options} value={[]} error="Pick one" />);
    expect(screen.getByRole("group", { name: "Letters" })).toHaveAccessibleDescription("Pick one");
    expect(screen.getByRole("checkbox", { name: "A" })).not.toBeChecked();
  });
});

describe("NumberField", () => {
  it("steps exactly and clamps on blur and Enter, not while typing", () => {
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Opacity"
        defaultValue={0.2}
        min={0}
        max={1}
        step={0.1}
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole("spinbutton", { name: "Opacity" });
    fireEvent.click(screen.getByRole("button", { name: "Increase Opacity" }));
    expect(onValueChange).toHaveBeenLastCalledWith(0.3);
    expect(input).toHaveValue(0.3);

    fireEvent.change(input, { target: { value: "7" } });
    expect(input).toHaveValue(7);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    fireEvent.blur(input);
    expect(input).toHaveValue(1);
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole("button", { name: "Increase Opacity" })).toHaveAttribute("aria-disabled", "true");

    fireEvent.change(input, { target: { value: "-3" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue(0);
    fireEvent.change(input, { target: { value: "" } });
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("keeps a rejected controlled value and wires the error", () => {
    render(<NumberField label="Count" value={3} hint="Hint" error="Wrong" required />);
    const input = screen.getByRole("spinbutton", { name: /Count/ });
    fireEvent.click(screen.getByRole("button", { name: /Increase Count/ }));
    expect(input).toHaveValue(3);
    expect(input).toBeInvalid();
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription("Wrong");
  });

  it("restores the initial value on form reset", async () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <NumberField label="Count" defaultValue={3} onValueChange={onValueChange} />
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase Count" }));
    container.querySelector("form")!.reset();
    act(() => vi.runAllTimers());
    expect(screen.getByRole("spinbutton")).toHaveValue(3);
    expect(onValueChange).toHaveBeenLastCalledWith(3);
  });
});

describe("form reset", () => {
  const options = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
  const input = (name: string, value: string) =>
    document.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`)!;
  const checked = (name: string) =>
    ["a", "b"].filter((value) => input(name, value).checked).join() || undefined;
  const names = ["segments", "radios", "boxes"];
  const pickB = () => {
    fireEvent.click(input("segments", "b"));
    fireEvent.click(input("radios", "b"));
    fireEvent.click(input("boxes", "a"));
    fireEvent.click(input("boxes", "b"));
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "5" } });
  };
  const reset = () => {
    document.querySelector("form")!.reset();
    act(() => vi.runAllTimers());
  };
  beforeEach(() => vi.useFakeTimers());

  it("restores and reports uncontrolled values once", () => {
    const report = vi.fn();
    render(
      <form>
        <SegmentedControl
          label="S"
          name="segments"
          options={options}
          defaultValue="a"
          onValueChange={report}
        />
        <RadioGroup label="R" name="radios" options={options} defaultValue="a" onValueChange={report} />
        <CheckboxGroup label="C" name="boxes" options={options} defaultValue={["a"]} onValueChange={report} />
        <NumberField label="N" defaultValue={1} onValueChange={report} />
      </form>,
    );
    reset();
    expect(report).not.toHaveBeenCalled();
    pickB();
    expect(names.map(checked)).toEqual(["b", "b", "b"]);
    report.mockClear();
    reset();
    expect(names.map(checked)).toEqual(["a", "a", "a"]);
    expect(screen.getByRole("spinbutton")).toHaveValue(1);
    expect(report.mock.calls.flat()).toHaveLength(4);
    expect(report.mock.calls.flat()).toEqual(expect.arrayContaining(["a", "a", ["a"], 1]));
  });

  it("reports the initial value to a controlled parent and follows its decision", () => {
    let accept = true;
    function Controlled<T>({
      children,
      initial,
    }: {
      children: (value: T, set: (next: T) => void) => ReactNode;
      initial: T;
    }) {
      const [value, setValue] = useState(initial);
      return children(value, (next) => accept && setValue(next));
    }
    render(
      <form>
        <Controlled initial="a">
          {(value, set) => (
            <SegmentedControl label="S" name="segments" options={options} value={value} onValueChange={set} />
          )}
        </Controlled>
        <Controlled initial="a">
          {(value, set) => (
            <RadioGroup label="R" name="radios" options={options} value={value} onValueChange={set} />
          )}
        </Controlled>
        <Controlled initial={["a"]}>
          {(value, set) => (
            <CheckboxGroup label="C" name="boxes" options={options} value={value} onValueChange={set} />
          )}
        </Controlled>
        <Controlled<number | null> initial={1}>
          {(value, set) => <NumberField label="N" value={value} onValueChange={set} />}
        </Controlled>
      </form>,
    );
    pickB();
    accept = false;
    reset();
    expect(names.map(checked)).toEqual(["b", "b", "b"]);
    expect(screen.getByRole("spinbutton")).toHaveValue(5);
    accept = true;
    reset();
    expect(names.map(checked)).toEqual(["a", "a", "a"]);
    expect(screen.getByRole("spinbutton")).toHaveValue(1);
  });

  it("does nothing when the reset is cancelled or the field unmounts", () => {
    const report = vi.fn();
    const { unmount } = render(
      <form onReset={(event) => event.preventDefault()}>
        <NumberField label="N" defaultValue={1} onValueChange={report} />
      </form>,
    );
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "5" } });
    reset();
    expect(screen.getByRole("spinbutton")).toHaveValue(5);
    document.querySelector("form")!.reset();
    unmount();
    vi.runAllTimers();
    expect(report.mock.calls).toEqual([[5]]);
  });
});

describe("CopyButton", () => {
  it("announces success and failure and respects a prevented click", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("denied"));
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const onCopyStateChange = vi.fn();
    const { container, rerender } = render(
      <CopyButton value="secret" copyLabel="Copy token" onCopyStateChange={onCopyStateChange} iconOnly />,
    );
    const status = container.querySelector("[data-cf-copy-status]")!;
    const click = () => act(async () => void fireEvent.click(screen.getByRole("button")));
    await click();
    expect(writeText).toHaveBeenCalledWith("secret");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(status).toHaveTextContent("Copied to clipboard.");
    act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByRole("button", { name: "Copy token" })).toBeInTheDocument();
    await click();
    expect(status).toHaveTextContent("Could not copy to clipboard.");
    expect(onCopyStateChange.mock.calls.flat()).toEqual(["copied", "idle", "error"]);

    rerender(<CopyButton value="secret" onClick={(event) => event.preventDefault()} />);
    await click();
    expect(writeText).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});

describe("TableOfContents", () => {
  it("renders nested plain links and a controlled current section", () => {
    const html = renderToString(
      <TableOfContents
        activeId="b"
        items={[
          { id: "a", label: "A", children: [{ id: "b", label: "B" }] },
          { id: "c", label: "C" },
        ]}
      />,
    );
    const { container } = render(<div dangerouslySetInnerHTML={{ __html: html }} />);
    expect(within(container).getByRole("navigation", { name: "On this page" })).toBeInTheDocument();
    expect(screen.getAllByRole("list")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "B" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "B" })).toHaveAttribute("href", "#b");
    expect(screen.getByRole("link", { name: "C" })).not.toHaveAttribute("aria-current");
  });
});

describe("CommandPalette", () => {
  const onSelect = vi.fn();
  const groups: CommandGroup[] = [
    { id: "go", label: "Go", commands: [{ id: "docs", label: "Docs", href: "#docs", keywords: ["guide"] }] },
    {
      id: "do",
      label: "Do",
      commands: [
        { id: "archive", label: "Archive", disabled: true, onSelect },
        { id: "draft", label: "Draft", onSelect },
      ],
    },
  ];
  beforeEach(() => onSelect.mockClear());

  it("opens from the shortcut, filters, runs a command, and returns focus", () => {
    const onPaletteSelect = vi.fn();
    render(<CommandPalette groups={groups} trigger="Search" shortcut="mod+k" onSelect={onPaletteSelect} />);
    const trigger = screen.getByRole("button", { name: "Search" });
    trigger.focus();
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    const input = screen.getByRole("combobox", { name: "Search commands" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Docs" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Draft" }).id);
    fireEvent.click(screen.getByRole("option", { name: "Archive" }));
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByRole("status")).toHaveTextContent("No commands found");
    fireEvent.change(input, { target: { value: "dra" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onPaletteSelect.mock.calls[0]![0]).toMatchObject({ id: "draft" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    expect(input).toHaveValue("");
  });

  it("supports controlled state and an element trigger", () => {
    const onOpenChange = vi.fn();
    function Example() {
      const [open, setOpen] = useState(false);
      return (
        <CommandPalette
          groups={groups}
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
          trigger={<button type="button">Find</button>}
        />
      );
    }
    const { container } = render(<Example />);
    fireEvent.click(screen.getByRole("button", { name: "Find" }));
    expect(container.querySelector("dialog")).toHaveAttribute("open");
    fireEvent.click(screen.getByRole("button", { name: "Close command palette" }));
    expect(container.querySelector("dialog")).not.toHaveAttribute("open");
    expect(onOpenChange.mock.calls.flat()).toEqual([true, false]);
  });

  it("closes on a backdrop click but not on a drag that starts inside", () => {
    const onOpenChange = vi.fn();
    const { container } = render(<CommandPalette groups={groups} defaultOpen onOpenChange={onOpenChange} />);
    const dialog = container.querySelector("dialog")!;
    fireEvent.pointerDown(screen.getByRole("combobox"));
    fireEvent.click(dialog);
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  it("stays open when a controlled parent refuses to close it", () => {
    const { container } = render(<CommandPalette groups={groups} open />);
    fireEvent.click(screen.getByRole("button", { name: "Close command palette" }));
    expect(container.querySelector("dialog")).toHaveAttribute("open");
  });
});
