import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ColorField, Form, NumberField, Slider } from "./index.js";
import type { NumberFieldProps } from "./index.js";

type Call = [string, unknown];

function Field({
  start,
  calls,
  ...props
}: NumberFieldProps & { start: readonly (number | null)[]; calls: Call[] }) {
  const [values, setValues] = useState(start);
  return (
    <NumberField
      label="Size"
      {...props}
      value={values[0]!}
      mixed={values.some((value) => value !== values[0])}
      onValueChange={(value) => {
        calls.push(["change", value]);
        setValues(values.map(() => value));
      }}
      onValueCommit={(value) => calls.push(["commit", value])}
    />
  );
}

function pointer(target: Element, type: string, clientX: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  fireEvent(target, event);
}

const press = (input: Element, key: string, init = {}) => {
  fireEvent.keyDown(input, { key, ...init });
  fireEvent.keyUp(input, { key, ...init });
};

describe("NumberField", () => {
  it("commits typed numbers after the limits, and only if they differ from the start", () => {
    const calls: Call[] = [];
    render(<Field start={[2]} calls={calls} max={5} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.input(input, { target: { value: "4" } });
    fireEvent.input(input, { target: { value: "42" } });
    fireEvent(input, new Event("change", { bubbles: true }));
    fireEvent.blur(input);
    fireEvent.input(input, { target: { value: "3" } });
    fireEvent.input(input, { target: { value: "5" } });
    fireEvent.blur(input);
    expect(calls).toEqual([
      ["change", 4],
      ["change", 5],
      ["commit", 5],
      ["change", 3],
      ["change", 5],
    ]);
  });

  it("commits one click on a step button", () => {
    const calls: Call[] = [];
    render(<Field start={[2]} calls={calls} unit="mm" />);
    fireEvent.click(screen.getByRole("button", { name: "Increase Size" }));
    expect(calls).toEqual([
      ["change", 3],
      ["commit", 3],
    ]);
    expect(screen.getByRole("spinbutton")).toHaveAttribute("aria-valuetext", "3 mm");
  });

  it("calculates, rounds, and submits the result", () => {
    const calls: Call[] = [];
    const { container } = render(
      <form>
        <Field start={[2]} calls={calls} calculate maximumFractionDigits={2} name="size" />
      </form>,
    );
    const input = screen.getByRole<HTMLInputElement>("spinbutton");
    const submitted = () => new FormData(container.querySelector("form")!).get("size");
    expect(input.type).toBe("text");
    fireEvent.input(input, { target: { value: "10/3" } });
    expect(calls).toEqual([]);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(submitted()).toBe("3.33");
    expect(input).toHaveAttribute("aria-valuenow", "3.33");
    expect(container.querySelector("[data-cf-number-status]")).toHaveTextContent("3.33");
    fireEvent.input(input, { target: { value: "2 px" } });
    fireEvent.blur(input);
    expect(submitted()).toBe("3.33");
    // An arrow key after typing steps from the typed number.
    fireEvent.input(input, { target: { value: "2" } });
    press(input, "ArrowUp", { altKey: true });
    fireEvent.input(input, { target: { value: "9" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveValue("2.1");
    expect(calls).toEqual([
      ["change", 3.33],
      ["commit", 3.33],
      ["change", 2],
      ["change", 2.1],
      ["commit", 2.1],
    ]);
  });

  it("returns to a number that the same event has replaced", () => {
    const calls: Call[] = [];
    render(<Field start={[2]} calls={calls} calculate />);
    const input = screen.getByRole("spinbutton");
    fireEvent.input(input, { target: { value: "3" } });
    press(input, "ArrowDown");
    expect(input).toHaveValue("2");
    expect(calls).toEqual([
      ["change", 3],
      ["change", 2],
    ]);
  });

  it("gives one number to different values, also the first of them", () => {
    const calls: Call[] = [];
    const { container } = render(<Field start={[2, 7]} calls={calls} calculate />);
    const input = screen.getByRole("spinbutton");
    expect(input).toHaveValue("");
    expect(input).toHaveAttribute("placeholder", "—");
    expect(input).toHaveAttribute("aria-valuetext", "Different values");
    expect(input).not.toHaveAttribute("aria-valuenow");
    fireEvent.blur(input);
    expect(calls).toEqual([]);
    fireEvent.input(input, { target: { value: "2" } });
    fireEvent.blur(input);
    expect(calls).toEqual([
      ["change", 2],
      ["commit", 2],
    ]);
    expect(container.querySelector("[data-mixed]")).toBeNull();
    expect(input).toHaveValue("2");
  });

  it("ends the mixed state without a controlled value", () => {
    render(<NumberField label="Size" mixed defaultValue={2} />);
    const input = screen.getByRole("spinbutton");
    press(input, "ArrowUp");
    fireEvent.click(screen.getByRole("button", { name: "Increase Size" }));
    expect(input).toHaveValue(3);
  });

  it("drags the label, commits once, and returns to the start on Escape", () => {
    const calls: Call[] = [];
    render(<Field start={[2]} calls={calls} scrub />);
    const label = screen.getByText("Size");
    pointer(label, "pointerdown", 0);
    pointer(label, "pointermove", 4);
    pointer(label, "pointermove", 12);
    pointer(label, "pointerup", 12);
    pointer(label, "pointerdown", 0);
    pointer(label, "pointermove", 8);
    fireEvent.keyDown(document.body, { key: "Escape" });
    pointer(label, "pointerup", 8);
    expect(calls).toEqual([
      ["change", 3],
      ["change", 5],
      ["commit", 5],
      ["change", 7],
      ["change", 5],
    ]);
  });
});

it("Slider commits a drag once and a held key once", () => {
  const calls: Call[] = [];
  render(
    <Slider
      label="Volume"
      defaultValue={10}
      onValueChange={(value) => calls.push(["change", value])}
      onValueCommit={(value) => calls.push(["commit", value])}
    />,
  );
  const input = screen.getByRole("slider");
  fireEvent.input(input, { target: { value: "20" } });
  fireEvent.input(input, { target: { value: "30" } });
  fireEvent(input, new Event("change", { bubbles: true }));
  fireEvent.keyDown(input, { key: "ArrowRight" });
  fireEvent.input(input, { target: { value: "31" } });
  fireEvent(input, new Event("change", { bubbles: true }));
  fireEvent.input(input, { target: { value: "32" } });
  fireEvent.keyUp(input, { key: "ArrowRight" });
  expect(calls).toEqual([
    ["change", 20],
    ["change", 30],
    ["commit", 30],
    ["change", 31],
    ["change", 32],
    ["commit", 32],
  ]);
});

describe("ColorField", () => {
  it("reports the picker at once and the text when it is finished", () => {
    vi.useFakeTimers();
    const calls: Call[] = [];
    const { container } = render(
      <form>
        <ColorField
          label="Accent"
          name="accent"
          defaultValue="#0ea5e9"
          onValueChange={(value) => calls.push(["change", value])}
          onValueCommit={(value) => calls.push(["commit", value])}
        />
      </form>,
    );
    const text = screen.getByRole("textbox", { name: "Accent" });
    const picker = screen.getByLabelText("Color picker");
    fireEvent.input(picker, { target: { value: "#111111" } });
    fireEvent.input(picker, { target: { value: "#222222" } });
    fireEvent(picker, new Event("change", { bubbles: true }));
    expect(text).toHaveValue("#222222");
    fireEvent.input(text, { target: { value: "ABC" } });
    fireEvent.keyDown(text, { key: "Enter" });
    expect(new FormData(container.querySelector("form")!).get("accent")).toBe("#aabbcc");
    expect(picker).toHaveValue("#aabbcc");
    fireEvent.input(text, { target: { value: "red" } });
    fireEvent.blur(text);
    expect(text).toHaveValue("#aabbcc");
    container.querySelector("form")!.reset();
    vi.runAllTimers();
    vi.useRealTimers();
    expect(calls).toEqual([
      ["change", "#111111"],
      ["change", "#222222"],
      ["commit", "#222222"],
      ["change", "#aabbcc"],
      ["commit", "#aabbcc"],
      ["change", "#0ea5e9"],
      ["commit", "#0ea5e9"],
    ]);
  });

  it("shows the error of the form until the color changes", () => {
    render(
      <Form errors={{ accent: "Choose another color." }}>
        <ColorField label="Accent" name="accent" hint="Any color" />
      </Form>,
    );
    const text = screen.getByRole("textbox", { name: "Accent" });
    expect(text).toHaveAccessibleDescription("Choose another color.");
    fireEvent.input(screen.getByLabelText("Color picker"), { target: { value: "#111111" } });
    expect(text).toHaveAccessibleDescription("Any color");
  });
});
