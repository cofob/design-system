import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PasswordInput, SearchField } from "./client.js";
import { DateField, Textarea, TextField, TimeField } from "./static.js";

afterEach(() => vi.useRealTimers());

const text = () => document.querySelector(".cf-character-counter")!.firstElementChild!.textContent;
const status = () => document.querySelector("[aria-live]")!.textContent;

describe("DateField and TimeField", () => {
  it("report ISO values and forward refs and limits", () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLInputElement>();
    render(
      <>
        <DateField ref={ref} label="Date" min="2026-08-01" hint="August" onValueChange={onValueChange} />
        <TimeField label="Time" defaultValue="09:30" step={900} />
      </>,
    );
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-08-10" } });
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-08-10");
    expect(ref.current).toHaveAttribute("min", "2026-08-01");
    expect(ref.current).toHaveAccessibleDescription("August");
    expect(screen.getByLabelText("Time")).toHaveValue("09:30");
  });
});

describe("PasswordInput", () => {
  it("shows the text, and hides it before submit handlers run", () => {
    let submitted = "";
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted = event.currentTarget.querySelector("input")!.type;
        }}
      >
        <PasswordInput label="Password" name="password" defaultValue="secret" />
        <button type="submit">Send</button>
      </form>,
    );
    const input = screen.getByLabelText<HTMLInputElement>("Password");
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(input).toHaveAttribute("autocomplete", "current-password");
    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(submitted).toBe("password");
    expect(input.type).toBe("password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(input.value).toBe("secret");
  });
});

describe("SearchField", () => {
  it("clears a controlled value with the button and Escape, and reports Enter", () => {
    const onSearch = vi.fn();
    const onValueChange = vi.fn();
    function Example() {
      const [value, setValue] = useState("tax");
      return (
        <SearchField
          label="Search"
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
          onSearch={onSearch}
        />
      );
    }
    render(<Example />);
    const input = screen.getByRole("searchbox", { name: "Search" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("tax");
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "vat" } });
    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
    expect(input).toHaveValue("");
    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);
  });

  it("lets the consumer prevent the Escape key", () => {
    render(<SearchField label="Search" defaultValue="tax" onKeyDown={(event) => event.preventDefault()} />);
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(screen.getByRole("searchbox")).toHaveValue("tax");
  });
});

describe("character counter", () => {
  it("renders the count on the server", () => {
    expect(renderToString(<TextField label="Title" maxLength={20} defaultValue="abc" showCount />)).toContain(
      "3/20",
    );
  });

  it("follows typing and form reset, and announces near the limit", () => {
    vi.useFakeTimers();
    const { container } = render(
      <form>
        <Textarea label="Note" maxLength={20} defaultValue="abc" showCount countLabel="Left" />
      </form>,
    );
    fireEvent.input(screen.getByLabelText("Note"), { target: { value: "a".repeat(19) } });
    expect(text()).toBe("19/20");
    expect(status()).toBe("");
    act(() => void vi.advanceTimersByTime(1000));
    expect(status()).toBe("Left: 1");
    act(() => {
      container.querySelector("form")!.reset();
      vi.advanceTimersByTime(0);
    });
    expect(text()).toBe("3/20");
    expect(status()).toBe("");
  });

  it("shows the controlled value and not the rejected text", () => {
    const { rerender } = render(<TextField label="Title" maxLength={20} value="abc" showCount readOnly />);
    fireEvent.input(screen.getByLabelText("Title"), { target: { value: "abcdef" } });
    expect(text()).toBe("3/20");
    rerender(<TextField label="Title" maxLength={20} value="" showCount readOnly />);
    expect(text()).toBe("0/20");
  });
});

describe("Textarea autosize", () => {
  it("passes the rows to CSS and keeps the own style", () => {
    render(<Textarea label="Note" autosize rows={2} maxRows={6} style={{ color: "red" }} />);
    const { style, dataset } = screen.getByLabelText("Note");
    expect(dataset.autosize).toBe("true");
    expect(style.getPropertyValue("--cf-textarea-rows")).toBe("2");
    expect(style.getPropertyValue("--cf-textarea-max-rows")).toBe("6");
    expect(style.color).toBe("red");
  });
});
