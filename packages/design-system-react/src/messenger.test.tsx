import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import {
  AudioPlayer,
  EmojiPicker,
  Listbox,
  MessageComposer,
  Poll,
  Reactions,
  VoiceRecorder,
} from "./client.js";
import { AttachmentList, ChatThread, LinkPreview, MediaGrid, MessageQuote } from "./static.js";

it("renders the message types, the new messages line, and the names of ChatThread", () => {
  const { container, rerender } = render(
    <ChatThread
      authors="others"
      unreadFrom="2"
      messages={[
        { id: "1", author: "Ada", text: "Ada joined", variant: "event" },
        { id: "2", author: "Ada", text: "Hi" },
        { id: "3", author: "Me", text: "Hello", own: true, edited: true, status: "read" },
        { id: "4", author: "Me", body: <img alt="Cat" />, own: true, variant: "plain" },
      ]}
    />,
  );
  expect(container.querySelector(".cf-chat__event")).toHaveTextContent("Ada joined");
  expect(container.querySelector(".cf-chat__unread + .cf-chat__row")).toHaveTextContent("Hi");
  expect([...container.querySelectorAll(".cf-chat__author")].map((node) => node.textContent)).toEqual([
    "Ada",
  ]);
  expect(container.querySelector(".cf-chat__status")).toHaveAttribute("data-status", "read");
  expect(container.querySelector(".cf-chat__edited")).toHaveTextContent("Edited");
  expect(container.querySelector('[data-variant="plain"] img')).toHaveAttribute("alt", "Cat");
  expect(container.querySelector('[data-message-id="3"]')).toHaveTextContent("Me: Hello");
  rerender(<ChatThread authors="none" messages={[{ id: "2", author: "Ada", text: "Hi" }]} />);
  expect(container.querySelector(".cf-chat__avatar, .cf-chat__author")).toBeNull();
});

it("selects messages", () => {
  const onSelectedChange = vi.fn();
  render(
    <ChatThread
      selected={["1"]}
      onSelectedChange={onSelectedChange}
      messages={[
        { id: "1", author: "Ada", text: "A" },
        { id: "2", author: "Bo", text: "B", timestamp: "10:00" },
      ]}
    />,
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Select message: Bo, 10:00" }));
  expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "2"]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select message: Ada" }));
  expect(onSelectedChange).toHaveBeenLastCalledWith([]);
});

it("tells the thread controller about more messages", () => {
  const props = { messages: [{ id: "1", author: "Ada", text: "A" }], scrollable: true };
  const { rerender } = render(<ChatThread {...props} onLoadOlder={vi.fn()} onJumpToEnd={vi.fn()} />);
  const thread = screen.getByRole("list");
  expect(thread).toHaveAttribute("data-has-older", "true");
  expect(thread.querySelector("[data-cf-chat-end]")).toHaveAttribute("aria-label", "Latest messages");
  rerender(<ChatThread {...props} />);
  expect(thread).not.toHaveAttribute("data-has-older");
});

it("shows the header of MessageComposer, takes files, and formats text", () => {
  const onFiles = vi.fn();
  const { container } = render(
    <MessageComposer label="Message" header={<p>Header</p>} onFiles={onFiles} formatting />,
  );
  expect(container.querySelector(".cf-message-composer__header")).toHaveTextContent("Header");
  const input = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
  const file = new File(["a"], "a.txt");
  fireEvent.paste(input, { clipboardData: { files: [file], types: ["Files"] } });
  expect(onFiles).toHaveBeenCalledWith([file]);
  fireEvent.change(input, { target: { value: "hello" } });
  input.setSelectionRange(0, 5);
  fireEvent.keyDown(input, { key: "b", ctrlKey: true });
  expect(input).toHaveValue("**hello**");
});

it("shows the waveform and the length in AudioPlayer", () => {
  const { container } = render(<AudioPlayer src="/a.ogg" durationHint={12} waveform={[0.2, 1]} />);
  expect(container.querySelectorAll(".cf-audio-player__waveform path")).toHaveLength(2);
  expect(container.querySelector(".cf-audio-player__time")).toHaveTextContent(/^0:12$/u);
  expect(screen.queryByRole("slider", { name: "Volume" })).toBeNull();
});

it("renders the meta of a Listbox item and the tiles of MediaGrid", () => {
  const { container } = render(
    <>
      <Listbox label="Mail" items={[{ id: "a", label: "Ada", meta: "09:41" }]} />
      <MediaGrid variant="tiles" />
    </>,
  );
  expect(screen.getByRole("option", { name: "Ada 09:41" })).toBeInTheDocument();
  expect(container.querySelector(".cf-media-grid")).toHaveAttribute("data-variant", "tiles");
});

it("renders MessageQuote as text, a link, or a button", () => {
  const onSelect = vi.fn();
  const onRemove = vi.fn();
  const { container, rerender } = render(<MessageQuote author="Ada">Hi</MessageQuote>);
  expect(container.querySelector("div.cf-message-quote__content")).toHaveTextContent("Ada Hi");
  rerender(
    <MessageQuote author="Ada" href="#m">
      Hi
    </MessageQuote>,
  );
  expect(screen.getByRole("link", { name: "Ada Hi" })).toHaveAttribute("href", "#m");
  rerender(
    <MessageQuote author="Ada" onSelect={onSelect} onRemove={onRemove}>
      Hi
    </MessageQuote>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Ada Hi" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove quote" }));
  expect(onSelect).toHaveBeenCalledWith();
  expect(onRemove).toHaveBeenCalledWith();
});

it("renders LinkPreview as one link", () => {
  render(<LinkPreview href="/a" title="Walks" description="Ten routes" site="walks.example" external />);
  const link = screen.getByRole("link", { name: "Walks Ten routes walks.example" });
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

it("shows files, progress, and errors in AttachmentList", () => {
  const onRemove = vi.fn();
  const onRetry = vi.fn();
  render(
    <AttachmentList
      onRemove={onRemove}
      onRetry={onRetry}
      items={[
        { id: "1", name: "a.pdf", size: 48_200, href: "/a.pdf" },
        { id: "2", name: "b.zip", progress: 40 },
        { id: "3", name: "c.txt", error: "No connection" },
      ]}
    />,
  );
  const [first, second, third] = within(screen.getByRole("list", { name: "Attachments" })).getAllByRole(
    "listitem",
  );
  expect(within(first!).getByRole("link", { name: "a.pdf" })).toHaveAttribute("download", "a.pdf");
  expect(first).toHaveTextContent("48.2 kB");
  expect(within(second!).getByRole("progressbar", { name: "b.zip" })).toHaveAttribute("value", "40");
  expect(within(third!).getByRole("alert")).toHaveTextContent("No connection");
  fireEvent.click(screen.getByRole("button", { name: "Retry c.txt" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove a.pdf" }));
  expect(onRetry).toHaveBeenCalledWith("3");
  expect(onRemove).toHaveBeenCalledWith("1");
});

it("keeps the focus in Reactions when one goes away", async () => {
  function Example() {
    const [items, setItems] = useState([
      { id: "up", label: "Thumbs up", icon: "👍", count: 1, selected: true },
      { id: "party", label: "Party", icon: "🎉", count: 2 },
    ]);
    return <Reactions items={items} onToggle={(id) => setItems(items.filter((item) => item.id !== id))} />;
  }
  render(<Example />);
  const button = screen.getByRole("button", { name: "Thumbs up 1", pressed: true });
  button.focus();
  await act(async () => button.click());
  expect(screen.getByRole("button", { name: "Party 2" })).toHaveFocus();
});

it("renders Reactions without onToggle as text", () => {
  render(<Reactions items={[{ id: "up", label: "Thumbs up", icon: "👍", count: 1, selected: true }]} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("list", { name: "Reactions" })).toHaveTextContent("Thumbs up 1");
});

it("votes in Poll, shows the results, and changes the vote", () => {
  const onValueChange = vi.fn();
  render(
    <Poll
      question="When?"
      multiple
      options={[
        { id: "a", label: "Saturday", votes: 1 },
        { id: "b", label: "Sunday" },
      ]}
      onValueChange={onValueChange}
    />,
  );
  const button = screen.getByRole("button", { name: "Vote" });
  expect(button).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(button);
  expect(onValueChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox", { name: "Saturday" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Sunday" }));
  fireEvent.click(button);
  expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
  expect(screen.getByRole("checkbox", { name: "Saturday 67%" })).toBeDisabled();
  expect(screen.getByText("3 votes")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Change vote" }));
  expect(onValueChange).toHaveBeenLastCalledWith([]);
  expect(screen.getByRole("checkbox", { name: "Sunday" })).toBeChecked();
});

it("closes Poll", () => {
  render(<Poll question="When?" closed options={[{ id: "a", label: "Saturday", votes: 1 }]} />);
  expect(screen.getByText("1 vote · Closed")).toBeInTheDocument();
  expect(screen.queryByRole("button")).toBeNull();
});

it("searches EmojiPicker, also after the groups have changed", () => {
  const onSelect = vi.fn();
  const smile = { id: "smile", label: "Smile", icon: "🙂", keywords: "happy" };
  const tree = { id: "tree", label: "Tree", icon: "🌳" };
  const { rerender } = render(
    <EmojiPicker groups={[{ id: "a", label: "All", items: [smile] }]} onSelect={onSelect} />,
  );
  fireEvent.input(screen.getByRole("searchbox", { name: "Search" }), { target: { value: "tree" } });
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("Nothing found", { selector: "p" })).toBeVisible();
  rerender(<EmojiPicker groups={[{ id: "a", label: "All", items: [smile, tree] }]} onSelect={onSelect} />);
  fireEvent.click(within(screen.getByRole("group", { name: "All" })).getByRole("button"));
  expect(onSelect).toHaveBeenCalledWith(tree);
});

it("reports a missing microphone in VoiceRecorder", async () => {
  const onCancel = vi.fn();
  render(<VoiceRecorder onCancel={onCancel} />);
  expect(await screen.findByText("The microphone is not available.")).toBeInTheDocument();
  const cancel = screen.getByRole("button", { name: "Cancel" });
  expect(cancel).toHaveFocus();
  fireEvent.click(cancel);
  expect(onCancel).toHaveBeenCalledOnce();
});
