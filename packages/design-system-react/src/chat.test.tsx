import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageComposer } from "./client.js";
import { ChatThread } from "./static.js";
import type { ChatMessage } from "./types.js";

const consoleError = vi.spyOn(console, "error");
beforeEach(() => consoleError.mockClear());
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  vi.useRealTimers();
});

const message: ChatMessage = { id: "1", author: "Jonas", text: "Hi", dateTime: "2026-07-20T07:12:00Z" };

describe("ChatThread", () => {
  it("hydrates dates, typing, and the scroll area without a mismatch", () => {
    const thread = (
      <ChatThread messages={[message]} locale="en-GB" timeZone="Europe/Berlin" typing={[]} scrollable />
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(thread);
    expect(container.querySelector(".cf-chat__date")).toHaveTextContent("20 July 2026");
    expect(container.querySelector(".cf-chat__timestamp")).toHaveTextContent("09:12");
    const { unmount } = render(thread, { container, hydrate: true });
    expect(container.querySelector("ol")).toHaveAttribute("tabindex", "0");
    unmount();
    container.remove();
  });

  it("adds no elements or attributes without the new parameters", () => {
    const { container } = render(<ChatThread messages={[{ id: "1", author: "Mira", text: "Hi" }]} />);
    expect(container.querySelector("ol")?.outerHTML).toMatch(
      /^<ol class="cf-chat-thread" aria-label="Conversation"><li /,
    );
    expect(container.querySelectorAll("li")).toHaveLength(1);
  });

  it("shows actions next to each message and fills its container", () => {
    const { container } = render(
      <ChatThread
        messages={[message, { ...message, id: "2" }]}
        actions={({ id }) => <button type="button">Answer {id}</button>}
        fullHeight
      />,
    );
    const names = [...container.querySelectorAll(".cf-chat__bubble + .cf-chat__actions")];
    expect(names.map(({ textContent }) => textContent)).toEqual(["Answer 1", "Answer 2"]);
    const thread = container.querySelector("ol");
    expect(thread).toHaveAttribute("data-full-height", "true");
    expect(thread).toHaveAttribute("data-scrollable", "true");
    expect(thread).toHaveAttribute("tabindex", "0");
  });

  it("announces the people who type in a region that stays", () => {
    const { container, rerender } = render(<ChatThread messages={[]} typing={[]} />);
    const region = container.querySelector(".cf-chat__typing")!;
    expect(region).toBeEmptyDOMElement();
    expect(region).toHaveAttribute("aria-live", "polite");
    rerender(
      <ChatThread messages={[]} typing={["Mira"]} labels={{ typing: ([name]) => `${name} schreibt` }} />,
    );
    expect(container.querySelector(".cf-chat__typing")).toBe(region);
    expect(region).toHaveTextContent("Mira schreibt");
  });

  it("offers a retry for failed messages only and keeps the focus in the message", () => {
    const onRetry = vi.fn();
    const ref = createRef<HTMLOListElement>();
    const failed: ChatMessage = { ...message, status: "failed" };
    const { rerender } = render(<ChatThread ref={ref} messages={[failed]} />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<ChatThread ref={ref} messages={[failed]} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledExactlyOnceWith(failed);
    rerender(<ChatThread ref={ref} messages={[{ ...message, status: "sending" }]} onRetry={onRetry} />);
    expect(screen.getByText("Sending")).toHaveAttribute("aria-live", "polite");
    expect(screen.queryByRole("button")).toBeNull();
    expect(ref.current?.querySelector(".cf-chat__row")).toHaveFocus();
  });
});

const field = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const enter = () => fireEvent.keyDown(field(), { key: "Enter" });

describe("MessageComposer", () => {
  it("sends the trimmed message, clears the field, and ignores empty messages", async () => {
    const onSend = vi.fn();
    const onValueChange = vi.fn();
    render(<MessageComposer onSend={onSend} onValueChange={onValueChange} />);
    fireEvent.change(field(), { target: { value: "  " } });
    enter();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(field()).toHaveFocus();
    fireEvent.change(field(), { target: { value: " Hi\nMira " } });
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    await act(async () => enter());
    expect(onSend).toHaveBeenCalledExactlyOnceWith("Hi\nMira");
    expect(field()).toHaveValue("");
    expect(onValueChange).toHaveBeenLastCalledWith("");
  });

  it("keeps the text while it is pending and when the result is false", async () => {
    let settle: (sent: boolean) => void = () => {};
    const onSend = vi.fn(() => new Promise<boolean>((resolve) => (settle = resolve)));
    const { container } = render(<MessageComposer defaultValue="Hi" onSend={onSend} />);
    await act(async () => enter());
    expect(container.querySelector("form")).toHaveAttribute("aria-busy", "true");
    expect(field()).toHaveAttribute("readonly");
    await act(async () => enter());
    expect(onSend).toHaveBeenCalledOnce();
    await act(async () => settle(false));
    expect(field()).toHaveValue("Hi");
    expect(container.querySelector("form")).not.toHaveAttribute("aria-busy");
    await act(async () => enter());
    await act(async () => settle(true));
    expect(field()).toHaveValue("");
  });

  it("submits natively without onSend and follows a form reset", () => {
    vi.useFakeTimers();
    const data = vi.fn();
    const ref = createRef<HTMLFormElement>();
    render(
      <MessageComposer
        ref={ref}
        name="question"
        defaultValue="Hi"
        onSubmit={(event) => {
          event.preventDefault();
          data(new FormData(event.currentTarget).get("question"));
        }}
      />,
    );
    fireEvent.change(field(), { target: { value: "Changed" } });
    enter();
    expect(data).toHaveBeenCalledExactlyOnceWith("Changed");
    act(() => {
      ref.current?.reset();
      vi.runAllTimers();
    });
    expect(field()).toHaveValue("Hi");
  });

  it("describes the field with the error and blocks a disabled form", () => {
    const onSend = vi.fn();
    render(<MessageComposer value="Hi" error="Not sent" disabled onSend={onSend} />);
    expect(field()).toHaveAccessibleDescription("Not sent");
    expect(field()).toBeInvalid();
    enter();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    expect(onSend).not.toHaveBeenCalled();
  });
});
