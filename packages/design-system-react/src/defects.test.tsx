import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  DateField,
  Field,
  Form,
  IconButton,
  PasswordInput,
  SearchField,
  Select,
  SkipLink,
  Stepper,
  Textarea,
  TextField,
  ThemeProvider,
  ThemeToggle,
  ToastProvider,
  ToastViewport,
  useToast,
} from "./index.js";

describe("fields without a label", () => {
  const fields = { TextField, Textarea, Select, DateField, PasswordInput, SearchField };
  for (const [name, Control] of Object.entries(fields))
    it(`${name} shows its hint and its error`, () => {
      const field = (props: { error?: string }) => (
        <Control aria-label="City" name="city" hint="Where you live" {...props} />
      );
      const { rerender } = render(field({}));
      const control = screen.getByLabelText("City");
      expect(control).toHaveAccessibleDescription("Where you live");
      control.focus();
      rerender(field({ error: "Required" }));
      expect(control).toHaveFocus();
      expect(control).toHaveAccessibleDescription("Required");
      expect(screen.getByRole("alert")).toHaveTextContent("Required");
      expect(screen.queryByText("Where you live")).toBeNull();
    });

  it("shows the error of a Form, and not the one that a Field shows already", () => {
    render(
      <>
        <Form errors={{ city: "Required" }}>
          <TextField aria-label="City" name="city" />
        </Form>
        <Field label="Slug" htmlFor="slug" error="Taken">
          <TextField id="slug" error="Taken" />
        </Field>
      </>,
    );
    expect(screen.getByLabelText("City")).toHaveAccessibleDescription("Required");
    expect(screen.getAllByText("Taken")).toHaveLength(1);
    expect(screen.getByLabelText("Slug")).toHaveAccessibleDescription("Taken");
  });
});

describe("Stepper", () => {
  it("announces a failed step that is also the current one", () => {
    const items = [
      { id: "a", label: "Build" },
      { id: "b", label: "Test", state: "error" as const },
      { id: "c", label: "Lint", state: "error" as const },
    ];
    const { container } = render(<Stepper items={items} currentStep="b" />);
    const steps = [...container.querySelectorAll("li")];
    expect(steps.map((step) => step.textContent)).toEqual([
      "✓Build Completed",
      "!Test Failed",
      "!Lint Failed",
    ]);
    expect(steps.map((step) => step.dataset.state)).toEqual(["complete", "error", "error"]);
    expect(container.querySelectorAll("[aria-current=step]")).toHaveLength(1);
    expect(steps[1]!.querySelector("[aria-current=step]")).not.toBeNull();
  });
});

describe("SkipLink", () => {
  it("moves the focus without a navigation, and lets the application prevent it", () => {
    render(
      <>
        <SkipLink />
        <SkipLink onClick={(event) => event.preventDefault()}>Own</SkipLink>
        <main id="main-content" tabIndex={-1} />
      </>,
    );
    fireEvent.click(screen.getByText("Own"));
    expect(document.body).toHaveFocus();
    expect(fireEvent.click(screen.getByText("Skip to content"))).toBe(false);
    expect(screen.getByRole("main")).toHaveFocus();
  });
});

describe("ThemeProvider", () => {
  it("reports a change, but not the stored theme at the start", () => {
    localStorage.setItem("cf-theme", "dark");
    const onPreferenceChange = vi.fn();
    render(
      <ThemeProvider onPreferenceChange={onPreferenceChange}>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("data-preference", "dark");
    expect(onPreferenceChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button"));
    fireEvent(window, new StorageEvent("storage", { key: "cf-theme", newValue: "light" }));
    expect(onPreferenceChange.mock.calls).toEqual([["system"], ["light"]]);
  });
});

describe("loading buttons", () => {
  it("keep the focus and block the click and the submit", () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const form = (loading: boolean) => (
      <form onSubmit={onSubmit}>
        <Button type="submit" loading={loading} onClick={onClick}>
          Send
        </Button>
        <IconButton label="Refresh" loading={loading} onClick={onClick}>
          +
        </IconButton>
      </form>
    );
    const { rerender } = render(form(false));
    const button = screen.getByRole("button", { name: "Send" });
    button.focus();
    rerender(form(true));
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-disabled", "true");
    for (const item of screen.getAllByRole("button")) fireEvent.click(item);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(form(false));
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("stay disabled if they are disabled too", () => {
    expect(renderToString(<Button loading disabled />)).toContain(' disabled=""');
    expect(renderToString(<Button loading />)).not.toContain(' disabled=""');
  });
});

describe("ToastViewport", () => {
  it("is a region and not a list", () => {
    const Show = () => {
      const { toast } = useToast();
      return <button onClick={() => toast({ title: "Saved" })}>Show</button>;
    };
    render(
      <ToastProvider>
        <Show />
        <ToastViewport />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText("Show"));
    expect(screen.getByRole("region", { name: "Notifications" })).toContainElement(
      screen.getByRole("status"),
    );
    expect(document.querySelector(".cf-toast-root :is(ol, li)")).toBeNull();
  });
});
