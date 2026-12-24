import { createCopyController } from "@cofob/design-system-css";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AudioPlayer,
  CodeBlock,
  Combobox,
  FileUpload,
  Slider,
  TerminalCodeBlock,
  VideoPlayer,
} from "./client.js";
import {
  Avatar,
  ChatThread,
  Checkbox,
  CircularProgress,
  Field,
  IconButton,
  Link,
  Pagination,
  Progress,
  Radio,
  RadioGroup,
  Select,
  Stepper,
  Switch,
  Textarea,
  TextField,
} from "./static.js";

const frameworks = [
  { value: "astro", label: "Astro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
];

afterEach(() => vi.restoreAllMocks());

const submitted = (form: HTMLFormElement, name: string) => new FormData(form).get(name);

describe("labelled controls", () => {
  it("associates label, hint, and error without an id or name", () => {
    render(
      <>
        <TextField label="Email" hint="Never shared" aria-describedby="extra" />
        <Textarea label="Note" error="Required" />
        <Select label="Theme" hint="Pick one">
          <option>Dark</option>
        </Select>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription("Never shared");
    expect(screen.getByRole("textbox", { name: "Email" }).getAttribute("aria-describedby")).toMatch(
      /^extra /,
    );
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveAccessibleDescription("Required");
    expect(screen.getByRole("textbox", { name: "Note" })).toBeInvalid();
    expect(screen.getByRole("combobox", { name: "Theme" })).toHaveAccessibleDescription("Pick one");
  });

  it("derives Field description ids that a nested TextField already references", () => {
    render(
      <Field label="Slug" htmlFor="slug" error="Taken">
        <TextField id="slug" error="Taken" />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Slug" })).toHaveAccessibleDescription("Taken");
  });

  it("keeps descriptions separate for radio groups that share a name", () => {
    render(
      <>
        <RadioGroup name="план" label="First" description="One" options={[{ value: "a", label: "A" }]} />
        <RadioGroup name="план" label="Second" description="Two" options={[{ value: "a", label: "A" }]} />
      </>,
    );
    expect(screen.getByRole("group", { name: "First" })).toHaveAccessibleDescription("One");
    expect(screen.getByRole("group", { name: "Second" })).toHaveAccessibleDescription("Two");
  });

  it("renders a controlled radio group without a React warning", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <RadioGroup name="plan" label="Plan" value="a" onValueChange={() => undefined} options={frameworks} />,
    );
    expect(error).not.toHaveBeenCalled();
  });
});

describe("Combobox", () => {
  it("gives options with symbolic or non-Latin values distinct ids", () => {
    render(
      <Combobox
        label="Language"
        options={[
          { value: "c++", label: "C++" },
          { value: "c#", label: "C#" },
          { value: "си", label: "Си" },
        ]}
      />,
    );
    fireEvent.focus(screen.getByRole("combobox"));
    expect(new Set(screen.getAllByRole("option").map((option) => option.id)).size).toBe(3);
  });

  it("keeps the selection when Enter is pressed right after focusing", () => {
    const onValueChange = vi.fn();
    render(
      <Combobox label="Framework" options={frameworks} defaultValue="svelte" onValueChange={onValueChange} />,
    );
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue("Svelte");
    expect(onValueChange).not.toHaveBeenCalledWith("astro", expect.anything());
  });

  it("opens on the first option after Escape and on click", () => {
    render(<Combobox label="Framework" options={frameworks} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(
      screen.getByRole("option", { name: "Astro" }).id,
    );
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
  });

  it("ignores Enter during IME composition", () => {
    const onValueChange = vi.fn();
    render(<Combobox label="Framework" options={frameworks} onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("never submits a value that differs from the visible text", () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <Combobox
          label="Framework"
          name="framework"
          options={frameworks}
          defaultValue="svelte"
          onValueChange={onValueChange}
        />
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "sve nonsense" } });
    fireEvent.blur(input);
    expect(input).toHaveValue("Svelte");
    fireEvent.change(input, { target: { value: "" } });
    expect(submitted(form, "framework")).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith("", { value: "", label: "" });
  });

  it("follows a controlled value and keeps the text when the parent refuses a choice", () => {
    function Parent({ accept }: { accept: boolean }) {
      const [value, setValue] = useState("astro");
      return (
        <>
          <Combobox
            label="Framework"
            options={frameworks}
            value={value}
            onValueChange={accept ? setValue : undefined}
          />
          <button onClick={() => setValue("svelte")}>Reset</button>
        </>
      );
    }
    const { rerender } = render(<Parent accept={false} />);
    const input = screen.getByRole("combobox");
    fireEvent.click(screen.getByText("Reset"));
    expect(input).toHaveValue("Svelte");

    fireEvent.focus(input);
    fireEvent.click(screen.getByRole("option", { name: "React" }));
    expect(input).toHaveValue("Svelte");

    rerender(<Parent accept />);
    fireEvent.click(input);
    fireEvent.click(screen.getByRole("option", { name: "React" }));
    expect(input).toHaveValue("React");
  });

  it("omits a disabled value and restores the default on form reset", async () => {
    const { container, rerender } = render(
      <form>
        <Combobox label="Framework" name="framework" options={frameworks} defaultValue="astro" />
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.click(screen.getByRole("option", { name: "React" }));
    expect(submitted(form, "framework")).toBe("react");
    act(() => form.reset());
    await waitFor(() => expect(submitted(form, "framework")).toBe("astro"));
    expect(input).toHaveValue("Astro");

    rerender(
      <form>
        <Combobox label="Framework" name="framework" options={frameworks} defaultValue="astro" disabled />
      </form>,
    );
    expect(submitted(form, "framework")).toBeNull();
  });
});

describe("Slider", () => {
  it("merges descriptions, clamps its output, and speaks the formatted value", () => {
    render(
      <Slider
        label="Volume"
        min={10}
        max={50}
        hint="Arrow keys"
        aria-describedby="extra"
        formatValue={(value) => `${value}%`}
      />,
    );
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-describedby")).toMatch(/^extra .+-hint$/);
    expect(slider).toHaveAttribute("aria-valuetext", "10%");
    expect(screen.getByRole("status")).toHaveTextContent("10%");
  });

  it("restores its default on form reset", async () => {
    const { container } = render(
      <form>
        <Slider label="Volume" name="volume" defaultValue={40} />
      </form>,
    );
    const form = container.querySelector("form")!;
    fireEvent.change(screen.getByRole("slider"), { target: { value: "80" } });
    expect(submitted(form, "volume")).toBe("80");
    act(() => form.reset());
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("40"));
    expect(submitted(form, "volume")).toBe("40");
  });
});

describe("FileUpload", () => {
  const png = new File(["a"], "a.png", { type: "image/png" });
  const exe = new File(["b"], "b.exe", { type: "application/x-msdownload" });
  const input = () => document.querySelector<HTMLInputElement>("input[type='file']")!;

  it("keeps the current file when a replacement is rejected or a drop has no files", () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileUpload label="Avatar" accept="image/*" defaultFiles={[png]} onFilesChange={onFilesChange} />,
    );
    fireEvent.change(input(), { target: { files: [exe] } });
    expect(screen.getByText("a.png")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("1 file was not accepted.");
    fireEvent.drop(container.firstElementChild!, { dataTransfer: { files: [] } });
    expect(screen.getByText("a.png")).toBeInTheDocument();
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it("accepts any file for a wildcard rule", () => {
    render(<FileUpload label="File" accept="*/*" />);
    fireEvent.change(input(), { target: { files: [exe] } });
    expect(screen.getByText("b.exe")).toBeInTheDocument();
  });

  it("clears a stale error and keeps focus in the field after removal", () => {
    render(<FileUpload label="Files" accept="image/*" multiple defaultFiles={[png]} />);
    fireEvent.change(input(), { target: { files: [exe] } });
    fireEvent.click(screen.getByRole("button", { name: "Remove a.png" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input()).toHaveFocus();
  });
});

describe("progress", () => {
  it.each([
    [{ value: Number.NaN }, "0%", 0],
    [{ value: -5 }, "0%", 0],
    [{ value: 150 }, "100%", 100],
    [{ value: 50, max: 0 }, "50%", 50],
    [{ value: 100, max: "200" }, "50%", 100],
  ])("normalizes %j", (props, text, value) => {
    const { container } = render(<Progress {...props} />);
    expect(container.querySelector(".cf-progress__value")).toHaveTextContent(text);
    expect(container.querySelector("progress")!.value).toBe(value);
  });

  it("speaks a custom circular value", () => {
    render(
      <CircularProgress
        value={3}
        max={5}
        label="Files"
        formatValue={(_, value, max) => `${value} of ${max}`}
      />,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "3 of 5");
  });
});

describe("Pagination", () => {
  it("marks gaps and steps back into range from a stale page", () => {
    const onPageChange = vi.fn();
    const { container } = render(
      <Pagination
        items={[{ page: 1 }, { page: 2 }, { page: 9 }]}
        currentPage={12}
        onPageChange={onPageChange}
      />,
    );
    expect(container.querySelectorAll(".cf-pagination__ellipsis")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledWith(9);
  });

  it("reports plain link activation but not clicks that open another tab", () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        items={[
          { page: 1, href: "#1" },
          { page: 2, href: "#2" },
        ]}
        currentPage={1}
        onPageChange={onPageChange}
      />,
    );
    fireEvent.click(screen.getByRole("link", { name: "Page 2" }), { ctrlKey: true });
    expect(onPageChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("link", { name: "Page 2" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("attaches no handlers when it only renders links, so server components can use it", () => {
    const element = Pagination({ items: [{ page: 1, href: "/1" }], currentPage: 1 });
    expect(JSON.stringify(element, (_, value) => (typeof value === "function" ? "fn" : value))).not.toContain(
      '"onClick":"fn"',
    );
  });
});

describe("Stepper", () => {
  const items = [
    { id: "account", label: "Account" },
    { id: "details", label: "Details" },
    { id: "review", label: "Review", disabled: true },
  ];

  it("announces complete steps and exposes disabled ones", () => {
    render(<Stepper items={items} currentStep="details" onStepChange={() => undefined} />);
    expect(screen.getByRole("button", { name: "Account Completed" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("button", { name: "Review" })).toBeDisabled();
  });

  it("exposes a disabled link step without a destination", () => {
    render(
      <Stepper
        items={items.map((item) => ({ ...item, href: `#${item.id}` }))}
        currentStep="account"
        completeLabel=""
      />,
    );
    const review = screen.getByRole("link", { name: "Review" });
    expect(review).toHaveAttribute("aria-disabled", "true");
    expect(review).not.toHaveAttribute("href");
  });
});

it("reflects Link and IconButton appearance props", () => {
  render(
    <>
      <Link href="/a" quiet underline="none">
        Quiet
      </Link>
      <Link href="/b">Plain</Link>
      <IconButton label="Archive" tone="success" />
      <IconButton label="Delete" variant="danger" tone="success" />
    </>,
  );
  expect(screen.getByRole("link", { name: "Quiet" })).toHaveAttribute("data-quiet", "true");
  expect(screen.getByRole("link", { name: "Quiet" })).toHaveAttribute("data-underline", "none");
  expect(screen.getByRole("link", { name: "Plain" })).not.toHaveAttribute("data-underline");
  expect(screen.getByRole("button", { name: "Archive" })).toHaveAttribute("data-tone", "success");
  expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("data-tone", "danger");
});

it("leaves server-rendered copy buttons to the native controller until they mount", async () => {
  const element = (
    <>
      <CodeBlock code="const a = 1;" copiedLabel="Done" />
      <TerminalCodeBlock entries={[{ command: "npm ci" }]} />
    </>
  );
  const root = document.createElement("div");
  root.innerHTML = renderToString(element);
  document.body.append(root);
  const writeText = vi.fn(async () => undefined);
  const controller = createCopyController(root, { writeText });
  const [code, terminal] = root.querySelectorAll("button");
  code!.click();
  terminal!.click();
  await waitFor(() => expect(code).toHaveTextContent("Done"));
  expect(writeText.mock.calls).toEqual([["const a = 1;"], ["npm ci"]]);
  controller.destroy();
  root.remove();

  const { container } = render(element);
  expect(container.querySelectorAll("[data-cf-copy-managed='true']")).toHaveLength(2);
});

describe("code landmarks", () => {
  it("exposes no landmarks for unlabelled blocks", () => {
    render(
      <>
        <CodeBlock code="a" language="css" />
        <TerminalCodeBlock entries={[{ command: "a", output: "b" }]} />
      </>,
    );
    expect(screen.queryAllByRole("region")).toHaveLength(0);
    expect(screen.getByRole("group", { name: "css code" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("group", { name: "Terminal" })).toBeInTheDocument();
  });

  it("exposes exactly one region per labelled block", () => {
    render(
      <>
        <CodeBlock code="a" language="css" aria-label="Theme" />
        <CodeBlock code="b" language="css" aria-labelledby="heading" />
        <h2 id="heading">Layout</h2>
        <TerminalCodeBlock label="Install" entries={[{ command: "a", output: "b" }]} />
      </>,
    );
    expect(screen.getAllByRole("region")).toEqual([
      screen.getByRole("region", { name: "Theme" }),
      screen.getByRole("region", { name: "Layout" }),
      screen.getByRole("region", { name: "Install" }),
    ]);
    expect(screen.getByRole("region", { name: "Theme" })).toHaveClass("cf-code-block__pre");
  });
});

describe("copy feedback", () => {
  it.each([
    [() => Promise.resolve(), "Copied to clipboard."],
    [() => Promise.reject(new Error("denied")), "Could not copy to clipboard."],
  ])("announces the result in the live region", async (writeText, message) => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const { container } = render(
      <>
        <CodeBlock code="const ready = true;" />
        <TerminalCodeBlock entries={[{ command: "npm ci" }]} />
      </>,
    );
    for (const button of container.querySelectorAll("button")) fireEvent.click(button);
    await waitFor(() => {
      for (const status of container.querySelectorAll("[data-cf-copy-status]")) {
        expect(status).toHaveTextContent(message);
      }
    });
  });
});

describe("media", () => {
  it("adopts metadata that loaded before hydration", () => {
    vi.spyOn(HTMLMediaElement.prototype, "duration", "get").mockReturnValue(3725);
    const { container } = render(
      <>
        <AudioPlayer src="/a.ogg" audioProps={{ muted: true }} />
        <VideoPlayer src="/a.webm" label="Demo" />
      </>,
    );
    expect(container.querySelector(".cf-audio-player__time")).toHaveTextContent("0:00 / 1:02:05");
    expect(container.querySelector(".cf-video-player__time")).toHaveTextContent("0:00 / 1:02:05");
    expect(container.querySelector(".cf-audio-player")).toHaveAttribute("data-muted", "true");
  });

  it("follows element state after an external volume change or a source reset", () => {
    const { container } = render(<AudioPlayer src="/a.ogg" />);
    const audio = container.querySelector("audio")!;
    fireEvent.play(audio);
    expect(container.firstElementChild).toHaveAttribute("data-state", "playing");
    fireEvent(audio, new Event("emptied"));
    expect(container.firstElementChild).toHaveAttribute("data-state", "paused");
    audio.volume = 0.3;
    fireEvent(audio, new Event("volumechange"));
    expect(screen.getByRole("slider", { name: "Volume" })).toHaveValue("0.3");
  });

  it("renders VideoPlayer children inside the video element", () => {
    const html = renderToString(
      <VideoPlayer src="/a.webm" label="Demo">
        <track kind="captions" src="/a.vtt" />
      </VideoPlayer>,
    );
    expect(html).toMatch(/<video[^>]*><track kind="captions"/);
  });
});

it("does not split emoji names into broken initials", () => {
  const { container } = render(
    <>
      <Avatar name="🦊 Fox" />
      <ChatThread messages={[{ id: "1", author: "🦊 Fox", text: "Hi" }]} />
    </>,
  );
  expect(within(container).getByRole("img", { name: "🦊 Fox" })).toHaveTextContent("🦊F");
  expect(container.querySelector(".cf-chat__avatar")).toHaveTextContent("🦊F");
});

describe("choice controls", () => {
  it("uses children as the label", () => {
    render(
      <>
        <Checkbox>
          I accept the <a href="#terms">terms</a>
        </Checkbox>
        <Switch>Updates</Switch>
        <Radio name="plan">Free</Radio>
      </>,
    );
    expect(screen.getByRole("checkbox", { name: "I accept the terms" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Updates" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Free" })).toBeTruthy();
  });

  it("sets and clears the mixed state and keeps the caller's ref", () => {
    const ref = { current: null as HTMLInputElement | null };
    const { rerender } = render(<Checkbox ref={ref} label="All" indeterminate />);
    expect(ref.current?.indeterminate).toBe(true);
    expect(ref.current?.getAttribute("aria-checked")).toBe("mixed");
    rerender(<Checkbox ref={ref} label="All" indeterminate={false} defaultChecked />);
    expect(ref.current?.indeterminate).toBe(false);
    expect(ref.current?.hasAttribute("aria-checked")).toBe(false);
  });

  it("keeps the mixed state after a click until the prop changes, with one stable ref call", () => {
    const ref = vi.fn();
    const { rerender } = render(<Checkbox ref={ref} label="All" indeterminate />);
    const input = screen.getByRole<HTMLInputElement>("checkbox");
    // jsdom does not clear the mixed state on click as browsers do.
    input.addEventListener("click", () => (input.indeterminate = false));
    fireEvent.click(input);
    expect(input.indeterminate).toBe(true);
    rerender(<Checkbox ref={ref} label="All" indeterminate={false} />);
    expect(input.indeterminate).toBe(false);
    expect(ref).toHaveBeenCalledExactlyOnceWith(input);
  });

  it("reports the new state after the native handler", () => {
    const calls: unknown[] = [];
    render(
      <Switch
        label="Updates"
        onChange={() => calls.push("native")}
        onCheckedChange={(checked) => calls.push(checked)}
      />,
    );
    fireEvent.click(screen.getByRole("switch"));
    expect(calls).toEqual(["native", true]);
  });
});

describe("Select options", () => {
  it("shows the placeholder until the user selects an option", () => {
    render(
      <Select
        label="Region"
        placeholder="Select a region"
        options={[
          { value: "eu", label: "Europe" },
          { value: "us", label: "United States", disabled: true },
        ]}
      />,
    );
    const select = screen.getByRole<HTMLSelectElement>("combobox", { name: "Region" });
    expect(select.value).toBe("");
    fireEvent.change(select, { target: { value: "eu" } });
    expect(select.value).toBe("eu");
    expect(screen.getByRole<HTMLOptionElement>("option", { name: "United States" }).disabled).toBe(true);
  });
});

describe("TextField content", () => {
  it("wraps the input only when it has leading or trailing content", () => {
    const { container, rerender } = render(
      <TextField label="Price" leading="$" size="lg" className="price" />,
    );
    const input = screen.getByRole("textbox", { name: "Price" });
    expect(input.className).toBe("");
    expect(container.querySelector(".cf-input.price[data-size='lg'] > .cf-input__leading")?.textContent).toBe(
      "$",
    );
    rerender(<TextField label="Price" className="price" />);
    expect(screen.getByRole("textbox", { name: "Price" }).className).toBe("cf-input price");
  });
});
