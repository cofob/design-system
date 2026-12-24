import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { Combobox, TagsInput } from "./client.js";
import type { ComboboxOption } from "./client.js";

const frameworks: ComboboxOption[] = [
  { value: "astro", label: "Astro", group: "Sites" },
  { value: "react", label: "React", group: "Apps" },
  { value: "svelte", label: "Svelte", group: "Apps" },
];
const form = (children: React.ReactNode) => <form data-testid="form">{children}</form>;
const submitted = (name: string) => new FormData(screen.getByTestId<HTMLFormElement>("form")).getAll(name);
const live = (container: HTMLElement) => container.querySelector("[aria-live]")?.textContent;

afterEach(() => vi.useRealTimers());

describe("Combobox", () => {
  it("types the value and the callback by multiple", () => {
    const single = (
      <Combobox label="A" options={[]} onValueChange={(value) => expectTypeOf(value).toBeString()} />
    );
    const several = (
      <Combobox
        label="A"
        multiple
        onValueChange={(value, options) => {
          expectTypeOf(value).toEqualTypeOf<string[]>();
          expectTypeOf(options).toEqualTypeOf<ComboboxOption[]>();
        }}
      />
    );
    // @ts-expect-error one value needs `multiple` to be absent
    const wrong = <Combobox label="A" multiple value="astro" />;
    expect([single, several, wrong]).toHaveLength(3);
  });

  it("selects, toggles, removes, and submits several values", () => {
    const onValueChange = vi.fn();
    const { container } = render(
      form(
        <Combobox
          label="Frameworks"
          name="framework"
          options={frameworks}
          defaultValue={["astro"]}
          onValueChange={onValueChange}
          multiple
          required
        />,
      ),
    );
    const input = screen.getByRole("combobox", { name: "Frameworks" });
    expect(input).not.toHaveAttribute("required");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "sv" } });
    expect(live(container)).toBe("1 result");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue("");
    expect(live(container)).toBe("Added Svelte");
    expect(submitted("framework")).toEqual(["astro", "svelte"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["astro", "svelte"], [frameworks[0], frameworks[2]]);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Svelte" })).toHaveAttribute("data-active");
    fireEvent.keyDown(input, { key: "Backspace", repeat: true });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(live(container)).toBe("Removed Svelte");
    fireEvent.click(screen.getByRole("button", { name: "Remove Astro" }));
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toBeRequired();
    expect(submitted("framework")).toEqual([]);
  });

  it("restores several values on form reset and keeps a value that the parent refuses to change", async () => {
    render(
      form(
        <>
          <Combobox label="A" name="a" options={frameworks} defaultValue={["astro"]} multiple />
          <Combobox label="B" name="b" options={frameworks} value={["react"]} multiple />
        </>,
      ),
    );
    fireEvent.keyDown(screen.getByRole("combobox", { name: "A" }), { key: "Backspace" });
    fireEvent.keyDown(screen.getByRole("combobox", { name: "B" }), { key: "Backspace" });
    expect(submitted("a")).toEqual([]);
    expect(submitted("b")).toEqual(["react"]);
    act(() => screen.getByTestId<HTMLFormElement>("form").reset());
    await waitFor(() => expect(submitted("a")).toEqual(["astro"]));
  });

  it("names option groups", () => {
    render(<Combobox label="Framework" options={frameworks} />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(screen.getAllByRole("group").map((group) => group.getAttribute("aria-labelledby"))).toHaveLength(
      2,
    );
    expect(screen.getByRole("group", { name: "Apps" })).toHaveTextContent("ReactSvelte");
  });

  it("clears one value", () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        label="Framework"
        options={frameworks}
        defaultValue="react"
        onValueChange={onValueChange}
        clearable
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear Framework" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("", { value: "", label: "" });
    expect(screen.getByRole("combobox")).toHaveValue("");
    expect(screen.getByRole("combobox")).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("loads options, drops late answers, and shows errors", async () => {
    vi.useFakeTimers();
    const answers = new Map<string, { resolve: (options: ComboboxOption[]) => void; reject: () => void }>();
    const loadOptions = (query: string) =>
      new Promise<ComboboxOption[]>((resolve, reject) => answers.set(query, { resolve, reject }));
    const { container } = render(
      <StrictMode>
        <Combobox label="City" loadOptions={loadOptions} defaultValue={[]} multiple />
      </StrictMode>,
    );
    const input = screen.getByRole("combobox");
    const listbox = container.querySelector("[role='listbox']")!;
    const type = async (value: string) => {
      fireEvent.change(input, { target: { value } });
      expect(listbox).toHaveTextContent("Loading options");
      await act(() => vi.advanceTimersByTimeAsync(250));
    };
    fireEvent.focus(input);
    expect(input).toHaveAttribute("aria-expanded", "false");
    await type("ta");
    await type("tal");
    await act(async () => answers.get("tal")!.resolve([{ value: "tll", label: "Tallinn" }]));
    await act(async () => answers.get("ta")!.resolve([{ value: "tmp", label: "Tampere" }]));
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Tallinn"]);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Remove Tallinn" })).toBeInTheDocument();
    await type("x");
    await act(async () => answers.get("x")!.reject());
    expect(listbox).toHaveTextContent("Could not load the options");
  });
});

describe("TagsInput", () => {
  it("renders its values on the server", () => {
    const html = renderToString(<TagsInput label="Topics" name="topic" defaultValue={["Design"]} />);
    expect(html).toContain('aria-label="Remove Design"');
    expect(html).toContain('type="hidden" name="topic" value="Design"');
  });

  it("adds, pastes, ignores duplicates, validates, and resets", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      form(
        <TagsInput
          label="Topics"
          name="topic"
          hint="Hint"
          defaultValue={["a"]}
          max={4}
          validate={(value) => (value === "bad" ? "Not allowed." : undefined)}
          onValueChange={onValueChange}
        />,
      ),
    );
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Topics" });
    expect(input).toHaveAccessibleDescription("Hint");
    fireEvent.change(input, { target: { value: "b" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.change(input, { target: { value: "a," } });
    expect(input).toHaveValue("");
    expect(live(container)).toBe("a is already added");
    fireEvent.paste(input, { clipboardData: { getData: () => "bad, c" } });
    expect(submitted("topic")).toEqual(["a", "b", "c"]);
    expect(input).toHaveValue("bad");
    expect(input).toHaveAccessibleDescription("Not allowed.");
    expect(input.validationMessage).toBe("Not allowed.");
    fireEvent.change(input, { target: { value: "d" } });
    fireEvent.blur(input);
    fireEvent.change(input, { target: { value: "e" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByRole("alert")).toHaveTextContent("Add no more than 4.");
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b", "c", "d"]);
    act(() => screen.getByTestId<HTMLFormElement>("form").reset());
    await waitFor(() => expect(submitted("topic")).toEqual(["a"]));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input).toHaveValue("");
  });

  it("supports controlled values and moves focus after a removal", () => {
    function Example() {
      const [value, setValue] = useState(["a", "b"]);
      return <TagsInput label="Topics" value={value} onValueChange={setValue} />;
    }
    render(<Example />);
    fireEvent.click(screen.getByRole("button", { name: "Remove a" }));
    expect(screen.getByRole("button", { name: "Remove b" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Remove b" }));
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
