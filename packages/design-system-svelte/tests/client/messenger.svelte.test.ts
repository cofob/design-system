import { createRawSnippet, flushSync, mount, tick, unmount } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import {
  AttachmentList,
  AudioPlayer,
  ChatThread,
  EmojiPicker,
  LinkPreview,
  Listbox,
  MediaGrid,
  MessageComposer,
  MessageQuote,
  Poll,
  Reactions,
  VoiceRecorder,
} from "../../src/lib/index.js";

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));
const clean = (selector: string) => find(selector).textContent.replace(/\s+/gu, " ").trim();

let instances: Record<string, unknown>[] = [];
const show = <Props extends Record<string, unknown>>(
  component: Parameters<typeof mount<Props, Record<string, unknown>>>[0],
  props: Props,
) => {
  instances.push(mount(component, { target: document.body, props }));
  flushSync();
};
afterEach(async () => {
  await Promise.all(instances.map((instance) => unmount(instance)));
  instances = [];
});

it("renders the message types, the new messages line, and the names of ChatThread", () => {
  show(ChatThread, {
    authors: "others",
    unreadFrom: "2",
    messages: [
      { id: "1", author: "Ada", text: "Ada joined", variant: "event" },
      { id: "2", author: "Ada", text: "Hi" },
      { id: "3", author: "Me", text: "Hello", own: true, edited: true, status: "read" },
      { id: "4", author: "Me", body: text("Cat"), own: true, variant: "plain" },
    ],
  });
  expect(clean(".cf-chat__event")).toBe("Ada joined");
  expect(clean(".cf-chat__unread + .cf-chat__row .cf-chat__text")).toBe("Hi");
  expect(document.querySelectorAll(".cf-chat__author")).toHaveLength(1);
  expect(find(".cf-chat__status").dataset.status).toBe("read");
  expect(clean(".cf-chat__edited")).toBe("Edited");
  expect(clean('[data-variant="plain"] .cf-chat__text')).toBe("Cat");
});

it("selects messages and tells the controller about more of them", () => {
  const onSelectedChange = vi.fn();
  show(ChatThread, {
    selected: ["1"],
    onSelectedChange,
    scrollable: true,
    onLoadOlder: vi.fn(),
    onJumpToEnd: vi.fn(),
    messages: [
      { id: "1", author: "Ada", text: "A" },
      { id: "2", author: "Bo", text: "B", timestamp: "10:00" },
    ],
  });
  find('[aria-label="Select message: Bo, 10:00"]').click();
  expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "2"]);
  expect(find("ol").dataset.hasOlder).toBe("true");
  expect(find("ol").dataset.hasNewer).toBeUndefined();
  expect(find("[data-cf-chat-end]").getAttribute("aria-label")).toBe("Latest messages");
});

it("shows the header of MessageComposer, takes files, and formats text", () => {
  const onFiles = vi.fn();
  show(MessageComposer, { label: "Message", header: text("Header"), onFiles, formatting: true });
  expect(clean(".cf-message-composer__header")).toBe("Header");
  const input = find<HTMLTextAreaElement>("textarea");
  const files = [new File(["a"], "a.txt")];
  input.dispatchEvent(
    Object.assign(new Event("paste", { bubbles: true, cancelable: true }), {
      clipboardData: { files, types: ["Files"] },
    }),
  );
  expect(onFiles).toHaveBeenCalledWith(files);
  input.value = "hello";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.setSelectionRange(0, 5);
  input.dispatchEvent(
    new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true, cancelable: true }),
  );
  flushSync();
  expect(input.value).toBe("**hello**");
});

it("shows the waveform and the length in AudioPlayer", () => {
  show(AudioPlayer, { src: "/a.ogg", durationHint: 12, waveform: [0.2, 1] });
  expect(document.querySelectorAll(".cf-audio-player__waveform path")).toHaveLength(2);
  expect(clean(".cf-audio-player__time")).toBe("0:12");
  expect(document.querySelector(".cf-audio-player__volume")).toBeNull();
});

it("renders the meta of a Listbox item and the tiles of MediaGrid", () => {
  show(Listbox, { label: "Mail", items: [{ id: "a", label: "Ada", meta: "09:41" }] });
  show(MediaGrid, { variant: "tiles" });
  expect(clean("[role=option]")).toBe("Ada 09:41");
  expect(find(".cf-media-grid").dataset.variant).toBe("tiles");
});

it("renders MessageQuote as a link or a button", () => {
  const onSelect = vi.fn();
  const onRemove = vi.fn();
  show(MessageQuote, { author: "Ada", href: "#m", children: text("Hi") });
  expect(clean("a.cf-message-quote__content")).toBe("Ada Hi");
  show(MessageQuote, { author: "Bo", onSelect, onRemove });
  find("button.cf-message-quote__content").click();
  find('[aria-label="Remove quote"]').click();
  expect(onSelect).toHaveBeenCalledWith();
  expect(onRemove).toHaveBeenCalledWith();
});

it("renders LinkPreview as one link", () => {
  show(LinkPreview, { href: "/a", title: "Walks", site: "walks.example", external: true });
  expect(clean("a")).toBe("Walks walks.example");
  expect(find("a").getAttribute("rel")).toBe("noopener noreferrer");
});

it("shows files, progress, and errors in AttachmentList", () => {
  const onRemove = vi.fn();
  const onRetry = vi.fn();
  show(AttachmentList, {
    onRemove,
    onRetry,
    items: [
      { id: "1", name: "a.pdf", size: 48_200, href: "/a.pdf" },
      { id: "2", name: "b.zip", progress: 40 },
      { id: "3", name: "c.txt", error: "No connection" },
    ],
  });
  expect(find("a").getAttribute("download")).toBe("a.pdf");
  expect(clean(".cf-attachment-list__size")).toBe("48.2 kB");
  expect(find<HTMLProgressElement>("progress").value).toBe(40);
  expect(clean("[role=alert]")).toBe("No connection");
  find('[aria-label="Retry c.txt"]').click();
  find('[aria-label="Remove a.pdf"]').click();
  expect(onRetry).toHaveBeenCalledWith("3");
  expect(onRemove).toHaveBeenCalledWith("1");
});

it("keeps the focus in Reactions when one goes away", async () => {
  const props = $state({
    items: [
      { id: "up", label: "Thumbs up", icon: "👍", count: 1, selected: true },
      { id: "party", label: "Party", icon: "🎉", count: 2 },
    ],
    onToggle: (id: string) => {
      props.items = props.items.filter((item) => item.id !== id);
    },
  });
  show(Reactions, props);
  find("[aria-pressed=true]").focus();
  find("[aria-pressed=true]").click();
  await tick();
  await vi.waitFor(() => expect(document.activeElement).toBe(find("[aria-pressed=false]")));
});

it("votes in Poll, shows the results, and changes the vote", () => {
  const onValueChange = vi.fn();
  show(Poll, {
    question: "When?",
    options: [
      { id: "a", label: "Saturday", votes: 1 },
      { id: "b", label: "Sunday" },
    ],
    onValueChange,
  });
  find("button").click();
  expect(onValueChange).not.toHaveBeenCalled();
  find('input[value="b"]').click();
  flushSync();
  find("button").click();
  flushSync();
  expect(onValueChange).toHaveBeenLastCalledWith(["b"]);
  expect(clean(".cf-poll__share")).toBe("50%");
  expect(clean(".cf-poll__status")).toBe("2 votes");
  find("button").click();
  flushSync();
  expect(onValueChange).toHaveBeenLastCalledWith([]);
  expect(find<HTMLInputElement>('input[value="b"]').checked).toBe(true);
});

it("searches EmojiPicker, also after the groups have changed", () => {
  const onSelect = vi.fn();
  const tree = { id: "tree", label: "Tree", icon: "🌳" };
  const props = $state({
    groups: [{ id: "a", label: "All", items: [{ id: "smile", label: "Smile", icon: "🙂" }] }],
    onSelect,
  });
  show(EmojiPicker, props);
  const search = find<HTMLInputElement>("input");
  search.value = "tree";
  search.dispatchEvent(new Event("input"));
  expect(find("[data-cf-emoji-empty]").hidden).toBe(false);
  props.groups = [{ id: "a", label: "All", items: [tree] }];
  flushSync();
  expect(find("[data-cf-emoji-empty]").hidden).toBe(true);
  find("button").click();
  expect(onSelect).toHaveBeenCalledWith(tree);
});

it("reports a missing microphone in VoiceRecorder", async () => {
  const onCancel = vi.fn();
  show(VoiceRecorder, { onCancel });
  await vi.waitFor(() => expect(clean("[role=status]")).toBe("The microphone is not available."));
  expect(document.activeElement).toBe(find("[data-cf-voice-cancel]"));
  find("[data-cf-voice-cancel]").click();
  expect(onCancel).toHaveBeenCalledOnce();
});
