import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Checkbox,
  CheckboxGroup,
  Combobox,
  DateField,
  Fieldset,
  FileUpload,
  Form,
  NumberField,
  PasswordInput,
  RadioGroup,
  SearchField,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  TagsInput,
  Textarea,
  TextField,
  TimeField,
  ToggleGroup,
} from "./index.js";

afterEach(() => vi.restoreAllMocks());

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];
const names = [
  "text",
  "area",
  "select",
  "number",
  "checks",
  "radios",
  "segments",
  "check",
  "switch",
  "slider",
  "combo",
  "files",
  "set",
  "date",
  "time",
  "password",
  "search",
  "tags",
  "combos",
];
const allErrors = Object.fromEntries(names.map((name) => [name, `Error ${name}`]));
const fields = (
  <>
    <TextField label="Text" name="text" />
    <Textarea label="Area" name="area" />
    <Select label="Select" name="select" options={options} />
    <NumberField label="Number" name="number" />
    <CheckboxGroup label="Checks" name="checks" options={options}>
      <Checkbox label="C" name="checks" value="c" />
    </CheckboxGroup>
    <RadioGroup label="Radios" name="radios" options={options} />
    <SegmentedControl label="Segments" name="segments" options={options} />
    <Checkbox label="Check" name="check" />
    <Switch label="Switch" name="switch" />
    <Slider label="Slider" name="slider" />
    <Combobox label="Combo" name="combo" options={options} />
    <FileUpload label="Files" name="files" />
    <DateField label="Date" name="date" />
    <TimeField label="Time" name="time" />
    <PasswordInput label="Password" name="password" />
    <SearchField label="Search" name="search" />
    <TagsInput label="Tags" name="tags" />
    <Combobox label="Combos" name="combos" multiple options={options} />
    <Fieldset label="Set" name="set">
      <TextField label="Inner" name="inner" />
    </Fieldset>
  </>
);

describe("Form", () => {
  it("shows one error at every field, also on the server", () => {
    const { container } = render(<Form errors={allErrors}>{fields}</Form>);
    const alerts = Array.from(container.querySelectorAll("[role='alert']"));
    expect(alerts.map((alert) => alert.textContent).sort()).toEqual(Object.values(allErrors).sort());
    for (const alert of alerts)
      expect(container.querySelector(`[aria-describedby~="${alert.id}"]`)).not.toBeNull();
    expect(renderToString(<Form errors={allErrors}>{fields}</Form>)).toContain("Error text");
  });

  it("keeps a control mounted when its error disappears and shows equal errors again", () => {
    const view = (errors: Record<string, string>) => (
      <Form errors={errors} summary="Problems">
        <Checkbox label="Terms" name="terms" />
      </Form>
    );
    const { rerender } = render(view({ terms: "Accept" }));
    const input = screen.getByLabelText("Terms");
    fireEvent.click(input);
    expect(screen.queryByText("Problems")).toBeNull();
    expect(screen.getByLabelText("Terms")).toBe(input);
    expect(input).toBeChecked();
    rerender(view({ terms: "Accept" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Accept");
  });

  it("clears the error of a combobox when an option is selected", async () => {
    render(
      <Form errors={{ combo: "Choose" }}>
        <Combobox label="Combo" name="combo" options={options} />
      </Form>,
    );
    fireEvent.focus(screen.getByRole("combobox"));
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: "B" }));
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("focuses after a submit, not on mount, and blocks a submit while pending", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const view = (errors: Record<string, string>, pending = false) => (
      <Form errors={errors} pending={pending} onSubmit={onSubmit} aria-label="Form">
        <TextField label="One" name="one" />
        <TextField label="Two" name="two" />
      </Form>
    );
    const { rerender } = render(view({ two: "No" }));
    expect(document.body).toHaveFocus();
    fireEvent.submit(screen.getByRole("form"));
    rerender(view({ two: "No", one: "No" }));
    expect(screen.getByLabelText("One")).toHaveFocus();
    rerender(view({}, true));
    fireEvent.submit(screen.getByRole("form"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps the first change of a controlled field that has an error", () => {
    const errors = { text: "Empty", plan: "Other", tags: "None" };
    function Example() {
      const [text, setText] = useState("");
      const [plan, setPlan] = useState("a");
      return (
        <Form errors={errors} aria-label="Form">
          <TextField
            label="Text"
            name="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <Select
            label="Plan"
            name="plan"
            options={options}
            value={plan}
            onChange={(event) => setPlan(event.target.value)}
          />
          <TagsInput label="Tags" name="tags" />
        </Form>
      );
    }
    render(<Example />);
    // A browser runs microtasks, and with them urgent renders, between the listeners of a user event.
    for (const type of ["input", "change"])
      screen.getByRole("form").addEventListener(type, () => flushSync(() => {}));
    const text = screen.getByLabelText("Text");
    fireEvent.input(text, { target: { value: "x" } });
    expect(text).toHaveValue("x");
    const plan = screen.getByLabelText("Plan");
    fireEvent.input(plan, { target: { value: "b" } });
    fireEvent.change(plan, { target: { value: "b" } });
    expect(plan).toHaveValue("b");
    fireEvent.input(screen.getByLabelText("Tags"), { target: { value: "one," } });
    expect(screen.getByText("one")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("prefers the own error of a field", () => {
    render(
      <Form errors={{ one: "Form" }}>
        <TextField label="One" name="one" error="Own" />
      </Form>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Own");
  });
});

describe("ToggleGroup", () => {
  it("reports changes without changing a controlled value", () => {
    const onValueChange = vi.fn();
    render(<ToggleGroup label="Group" items={options} value={["a"]} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(onValueChange).toHaveBeenCalledWith(["b"]);
    expect(screen.getByRole("button", { name: "A" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("FileUpload", () => {
  it("revokes thumbnail URLs", () => {
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: () => "blob:1", revokeObjectURL: revoke });
    const file = new File(["x"], "a.png", { type: "image/png" });
    const { unmount } = render(<FileUpload label="Files" thumbnails defaultFiles={[file]} />);
    expect(document.querySelector("img")).toHaveAttribute("src", "blob:1");
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:1");
  });
});
