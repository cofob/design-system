import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { Combobox, FieldList, MessageComposer, Navbar, TextField, type FieldListProps } from "./index.js";

afterEach(() => vi.restoreAllMocks());

it("keeps the input when null content of a TextField changes", () => {
  const { rerender } = render(<TextField label="User" trailing={null} />);
  const input = screen.getByRole<HTMLInputElement>("textbox");
  fireEvent.change(input, { target: { value: "hello" } });
  rerender(<TextField label="User" trailing={<span>Checks</span>} />);
  expect(screen.getByRole("textbox")).toBe(input);
  expect(input.value).toBe("hello");
});

interface Row {
  id: string;
  type: string;
  value: string;
}
type Update = Parameters<FieldListProps<Row>["children"]>[1]["update"];

it("keeps each change of a FieldList, also from an old render", () => {
  const updates: Update[][] = [];
  const onValueChange = vi.fn();
  render(
    <FieldList<Row>
      label="Rows"
      name="rows"
      defaultValue={[
        { id: "1", type: "a", value: "x" },
        { id: "2", type: "a", value: "" },
      ]}
      createItem={() => ({ id: "3", type: "a", value: "" })}
      onValueChange={onValueChange}
    >
      {(_, { index, update }) => {
        (updates[index] ??= []).push(update);
        return null;
      }}
    </FieldList>,
  );
  const old = updates[0]![0]!;
  act(() => {
    old({ type: "b" });
    old({ value: "" });
  });
  act(() => updates[1]!.at(-1)!({ value: "10115" }));
  act(() => old({ value: "Paris" }));
  expect(onValueChange.mock.lastCall![0]).toEqual([
    { id: "1", type: "b", value: "Paris" },
    { id: "2", type: "a", value: "10115" },
  ]);
});

it("shows the label when the options of a Combobox come after the value", () => {
  const options = [{ value: "a", label: "Alpha" }];
  const { rerender } = render(<Combobox label="Letter" value="a" options={[]} />);
  const input = screen.getByRole<HTMLInputElement>("combobox");
  expect(input.value).toBe("");
  rerender(<Combobox label="Letter" value="a" options={options} />);
  expect(input.value).toBe("Alpha");
  // An empty text is a choice of the person after that.
  fireEvent.change(input, { target: { value: "" } });
  rerender(<Combobox label="Letter" value="a" options={[...options]} />);
  expect(input.value).toBe("");
});

it("renders a Navbar without a listener, so that a server component can use it", () => {
  const element = Navbar({ links: [] });
  const props = JSON.stringify(element, (key, value: unknown) =>
    typeof value === "function" ? `function ${key}` : key === "_owner" ? undefined : value,
  );
  expect(props).not.toContain("function on");
});

it("reports a message that a person wrote before the hydration", () => {
  const onValueChange = vi.fn();
  const element = <MessageComposer label="Message" onValueChange={onValueChange} />;
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(element);
  container.querySelector("textarea")!.value = "Hello";
  render(element, { container, hydrate: true });
  expect(onValueChange.mock.calls).toEqual([["Hello"]]);
  expect(container.querySelector("textarea")!.value).toBe("Hello");
});
