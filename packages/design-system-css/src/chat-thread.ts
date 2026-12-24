import { addListener, createAttributeStore, createCleanup, rootOf, visibleText } from "./internal/dom.js";
import type { ChatMessageModel, ChatThreadLabels, Controller } from "./types.js";

export interface ChatRowOptions {
  /** Locale of the dates and times. */
  locale?: string | undefined;
  /** IANA time zone of the dates and times. */
  timeZone?: string | undefined;
  /** Replaces the text of a date separator. The keys are days in the time zone, such as `2026-07-19`. */
  dateLabels?: Readonly<Record<string, string>> | undefined;
}

export interface ChatRow {
  groupStart: boolean;
  groupEnd: boolean;
  /** Date separator before this message. */
  date?: { day: string; label: string };
  /** Visible time. An explicit `timestamp` replaces the formatted `dateTime`. */
  time?: string;
}

const typingNames = 3;

/** English texts of the thread. */
export const defaultChatThreadLabels: ChatThreadLabels = {
  sending: "Sending",
  sent: "Sent",
  read: "Read",
  failed: "Not sent",
  retry: "Retry",
  newMessages: "New messages",
  latest: "Latest messages",
  edited: "Edited",
  select: "Select message",
  typing: (names) =>
    names.length > typingNames
      ? "Several people are typing"
      : `${new Intl.ListFormat("en").format(names)} ${names.length === 1 ? "is" : "are"} typing`,
};

/** A value without an offset would depend on the time zone of the computer, so it is read as UTC. */
function parseInstant(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(/T[\d:.,]+$/u.test(value) ? `${value}Z` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Groups messages by sender and day. The result does not depend on the current time, locale, or time zone. */
export function getChatRows(
  messages: readonly Pick<ChatMessageModel, "author" | "own" | "dateTime" | "timestamp" | "variant">[],
  { locale = "en", timeZone = "UTC", dateLabels }: ChatRowOptions = {},
): ChatRow[] {
  const dates = messages.map((message) => parseInstant(message.dateTime));
  const hasDates = dates.some(Boolean);
  const dayFormat = hasDates
    ? new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    : null;
  const labelFormat = hasDates
    ? new Intl.DateTimeFormat(locale, { timeZone, year: "numeric", month: "long", day: "numeric" })
    : null;
  const timeFormat = hasDates ? new Intl.DateTimeFormat(locale, { timeZone, timeStyle: "short" }) : null;
  let currentDay = "";
  const separators = dates.map((date) => {
    if (!date) return undefined;
    const parts = new Map(dayFormat?.formatToParts(date).map(({ type, value }) => [type, value]));
    const day = `${parts.get("year")?.padStart(4, "0")}-${parts.get("month")}-${parts.get("day")}`;
    if (day === currentDay) return undefined;
    currentDay = day;
    return { day, label: dateLabels?.[day] ?? labelFormat?.format(date) ?? day };
  });
  const startsGroup = (index: number) => {
    const previous = messages[index - 1];
    const message = messages[index];
    return (
      !previous ||
      !message ||
      previous.variant === "event" ||
      message.variant === "event" ||
      previous.author !== message.author ||
      Boolean(previous.own) !== Boolean(message.own) ||
      separators[index] !== undefined
    );
  };
  return messages.map((message, index) => {
    const date = separators[index];
    const instant = dates[index];
    // Engines disagree about the narrow space before AM and PM, which would break hydration.
    const time =
      message.timestamp ?? (instant ? timeFormat?.format(instant).replaceAll("\u202f", " ") : undefined);
    return {
      groupStart: startsGroup(index),
      groupEnd: startsGroup(index + 1),
      ...(date ? { date } : {}),
      ...(time ? { time } : {}),
    };
  });
}

/** Distance from the end, in pixels, that still counts as the end. */
const endTolerance = 16;

function describe(row: Element): string {
  const parts = Array.from(row.querySelector(".cf-chat__bubble")?.children ?? []);
  const author = parts.find((part) => part.matches(".cf-chat__author"))?.textContent?.trim();
  const text = parts
    .filter((part) => !part.matches(".cf-chat__author, .cf-chat__timestamp, .cf-chat__meta"))
    .map(visibleText)
    .filter(Boolean)
    .join(" ");
  return author ? `${author}: ${text}` : text;
}

/** Callbacks for a conversation that is shown in parts. */
export interface ChatThreadControllerOptions {
  /** Runs near the first message while the thread has `data-has-older="true"`. Add older messages at the start. */
  onLoadOlder?: () => void;
  /**
   * Runs near the last message while the thread has `data-has-newer="true"`. Add the next messages at the end. The
   * thread does not count them as new.
   */
  onLoadNewer?: () => void;
  /** Runs before the thread goes to the end. With `data-has-newer`, show the last messages here. */
  onJumpToEnd?: () => void;
}

const shownRows = new WeakMap<HTMLElement, (row: HTMLElement) => void>();

/**
 * Scrolls a thread to a message, moves the focus to it, and marks it for a moment. The result is false if the
 * thread does not have the message.
 */
export function showChatMessage(thread: HTMLElement, id: string): boolean {
  const row = Array.from(thread.querySelectorAll<HTMLElement>(".cf-chat__row")).find(
    (candidate) => candidate.dataset.messageId === id,
  );
  if (!row) return false;
  const show = shownRows.get(thread);
  if (show) show(row);
  else row.scrollIntoView({ block: "center" });
  focusRow(row);
  row.dataset.shown = "true";
  setTimeout(() => delete row.dataset.shown, 2000);
  return true;
}

function focusRow(row: HTMLElement): void {
  if (!row.hasAttribute("tabindex")) {
    row.setAttribute("tabindex", "-1");
    row.addEventListener("blur", () => row.removeAttribute("tabindex"), { once: true });
  }
  row.focus({ preventScroll: true });
}

/**
 * Manages the scroll position of a scrollable thread. New messages keep the view at the end only if the reader
 * is there. Otherwise the "New messages" button shows their number. Older messages do not move the view. With
 * `data-focusable-messages`, the arrow keys move the focus from message to message.
 */
export function createChatThreadController(
  thread: HTMLElement,
  options: ChatThreadControllerOptions = {},
): Controller {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const button = thread.querySelector<HTMLButtonElement>("[data-cf-chat-new]");
  const endButton = thread.querySelector<HTMLButtonElement>("[data-cf-chat-end]");
  const count = thread.querySelector<HTMLElement>("[data-cf-chat-new-count]");
  const status = thread.querySelector<HTMLElement>("[data-cf-chat-status]");
  const unread = new Set<Element>();

  const readRows = () => Array.from(thread.children).filter((child) => child.matches(".cf-chat__row"));
  const contentTop = (element: Element) =>
    element.getBoundingClientRect().top - thread.getBoundingClientRect().top + thread.scrollTop;
  /** The text, because the author above it disappears when an older message joins the group. */
  const anchorTop = (row: Element) => contentTop(row.querySelector(".cf-chat__text, .cf-link") ?? row);
  const hasOlder = () => thread.dataset.hasOlder === "true";
  const hasNewer = () => thread.dataset.hasNewer === "true";
  const distanceToEnd = () => thread.scrollHeight - thread.clientHeight - thread.scrollTop;
  const isAtEnd = () => !hasNewer() && distanceToEnd() <= endTolerance;

  let rows = readRows();
  // A page that restores a scroll position keeps it. Otherwise the thread opens at the end.
  let following = thread.scrollTop === 0 || isAtEnd();
  let settledTop = 0;
  let settledEnd = 0;
  let anchors: [Element, number][] = [];
  /** The next messages at the end were there before, and are not new. */
  let paging = hasNewer();
  /** The person wants the end, and the last messages come now. */
  let jumping = false;
  const requested = { older: false, newer: false };

  /** Asks for more messages one view before the reader comes to the last one. */
  const load = () => {
    const view = thread.clientHeight;
    if (view === 0) return;
    const nearStart = hasOlder() && thread.scrollTop < view;
    const nearEnd = hasNewer() && distanceToEnd() < view;
    if (nearStart && !requested.older) options.onLoadOlder?.();
    if (nearEnd && !requested.newer) options.onLoadNewer?.();
    requested.older = nearStart;
    requested.newer = nearEnd;
  };
  /** A thread with new messages opens at the line above them. */
  const openAtUnread = () => {
    const line = thread.querySelector(".cf-chat__unread");
    if (!line || thread.clientHeight === 0) return;
    thread.scrollTop = contentTop(line) - thread.clientHeight / 4;
    following = isAtEnd();
    settle();
  };

  const toggle = (control: HTMLElement | null, visible: boolean) => {
    if (!control) return;
    if (!visible && rootOf(thread).activeElement === control) thread.focus({ preventScroll: true });
    attributes.set(control, "hidden", visible ? null : "");
  };
  /** Remembers what the reader sees, and counts the new messages below it. */
  const settle = () => {
    settledTop = thread.scrollTop;
    settledEnd = thread.scrollHeight - thread.clientHeight;
    const viewport = thread.getBoundingClientRect();
    const first = rows.findIndex((row) => row.getBoundingClientRect().bottom > viewport.top);
    // More than one row, because the first one can be removed later.
    anchors = first < 0 ? [] : rows.slice(first, first + 8).map((row) => [row, anchorTop(row)]);
    for (const row of unread) {
      if (following || !rows.includes(row) || row.getBoundingClientRect().bottom <= viewport.bottom + 1)
        unread.delete(row);
    }
    if (count) count.textContent = String(unread.size);
    const atEnd = !hasNewer() && distanceToEnd() <= thread.clientHeight / 2;
    toggle(button, unread.size > 0);
    toggle(endButton, unread.size === 0 && !atEnd);
    load();
  };
  /** Restores the position after the content or the size of the thread has changed. */
  const restore = () => {
    if (thread.clientHeight > 0) {
      // The reader has scrolled, or a link has jumped to a message, and the scroll event did not arrive yet.
      if (Math.abs(thread.scrollTop - settledTop) >= 1)
        following = isAtEnd() || thread.scrollTop >= settledEnd - endTolerance;
      const anchor = anchors.find(([row]) => row.parentElement === thread);
      if (following) thread.scrollTop = thread.scrollHeight;
      else if (anchor) thread.scrollTop += anchorTop(anchor[0]) - anchor[1];
    }
    settle();
  };
  const readMessages = () => {
    const next = readRows();
    const wasPaging = paging;
    paging = hasNewer();
    requested.older = requested.newer = false;
    const known = new Set(rows);
    const lastKnown = next.reduce((last, row, index) => (known.has(row) ? index : last), -1);
    const isSameThread = lastKnown >= 0;
    if (!isSameThread) {
      // The first messages, or another conversation.
      following = !paging;
      jumping = false;
      unread.clear();
    }
    // A row that replaces a removed row, such as a sent message with its final ID, is not a new message.
    const replaced = isSameThread ? rows.length - 1 - rows.indexOf(next[lastKnown] as Element) : 0;
    const added = isSameThread ? next.slice(lastKnown + 1 + replaced) : [];
    rows = next;
    if (paging) following = false;
    if (jumping && !paging) {
      jumping = false;
      following = true;
      return;
    }
    if (wasPaging && isSameThread) return;
    const received = added.filter((row) => row.getAttribute("data-own") !== "true");
    if (received.length < added.length) following = true;
    else if (!following) for (const row of received) unread.add(row);
    if (status && received.length > 0) status.textContent = received.map(describe).join("\n");
  };

  const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(restore);
  const mutationObserver = new MutationObserver((records) => {
    for (const { addedNodes, removedNodes } of records) {
      for (const node of removedNodes) if (node.nodeType === 1) resizeObserver?.unobserve(node as Element);
      for (const node of addedNodes)
        if (node.parentNode === thread && node.nodeType === 1) resizeObserver?.observe(node as Element);
    }
    const previous = rows;
    const jumped = jumping;
    readMessages();
    restore();
    if (!jumped && !rows.some((row) => previous.includes(row))) openAtUnread();
  });

  if (count) {
    const text = count.textContent;
    cleanup.add(() => {
      count.textContent = text;
    });
  }
  cleanup.add(
    addListener(thread, "scroll", () => {
      // This event can also report a position that restore() has set, after the content has grown again.
      if (Math.abs(thread.scrollTop - settledTop) < 1) return;
      following = isAtEnd();
      settle();
    }),
  );
  if (button) {
    cleanup.add(
      addListener(button, "click", () => {
        const row = rows.find((candidate) => unread.has(candidate)) as HTMLElement | undefined;
        if (!row) return;
        const padding = Number.parseFloat(getComputedStyle(thread).paddingBlockStart) || 0;
        thread.scrollTop = contentTop(row) - padding;
        focusRow(row);
        following = isAtEnd();
        settle();
      }),
    );
  }
  if (endButton) {
    cleanup.add(
      addListener(endButton, "click", () => {
        jumping = hasNewer();
        following = !jumping;
        options.onJumpToEnd?.();
        if (!following) return;
        thread.scrollTop = thread.scrollHeight;
        settle();
      }),
    );
  }
  cleanup.add(
    addListener(thread, "keydown", (event) => {
      const { key, altKey, ctrlKey, metaKey, shiftKey } = event as KeyboardEvent;
      const target = event.target as Element;
      if (event.defaultPrevented || altKey || ctrlKey || metaKey || shiftKey) return;
      if (thread.dataset.focusableMessages !== "true" || !["ArrowUp", "ArrowDown"].includes(key)) return;
      const step = key === "ArrowUp" ? -1 : 1;
      let row: Element | undefined;
      if (target === thread) {
        // The message at the edge of the view that the key comes from.
        const viewport = thread.getBoundingClientRect();
        const visible = rows.filter((candidate) => {
          const box = candidate.getBoundingClientRect();
          return box.bottom > viewport.top + 1 && box.top < viewport.bottom - 1;
        });
        row = step < 0 ? visible.at(-1) : visible[0];
      } else if (rows.includes(target)) row = rows[rows.indexOf(target) + step];
      else return;
      event.preventDefault();
      if (!row) return;
      focusRow(row as HTMLElement);
      const viewport = thread.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      const space = Number.parseFloat(getComputedStyle(thread).paddingBlockStart) || 0;
      if (box.top < viewport.top + space) thread.scrollTop -= viewport.top + space - box.top;
      else if (box.bottom > viewport.bottom - space)
        thread.scrollTop += Math.min(box.bottom - viewport.bottom + space, box.top - viewport.top - space);
    }),
  );
  shownRows.set(thread, (row) => {
    const top = contentTop(row) - (thread.clientHeight - row.getBoundingClientRect().height) / 2;
    thread.scrollTop = Math.min(top, contentTop(row));
    following = isAtEnd();
    settle();
  });
  cleanup.add(() => shownRows.delete(thread));
  restore();
  openAtUnread();
  mutationObserver.observe(thread, { childList: true });
  resizeObserver?.observe(thread);
  for (const child of Array.from(thread.children)) resizeObserver?.observe(child);

  return {
    destroy() {
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      cleanup.destroy();
      attributes.restore();
      if (status) status.textContent = "";
    },
  };
}
