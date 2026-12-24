import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createChatThreadController,
  createMessageComposerController,
  defaultChatThreadLabels,
  getChatRows,
  initDesignSystem,
} from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

describe("getChatRows", () => {
  it("adds a separator for each day of the time zone and starts a new group there", () => {
    const messages = ["2026-07-19T21:30:00Z", "2026-07-19T22:30:00Z", "2026-07-19T23:00:00Z"].map(
      (dateTime) => ({ author: "Mira", dateTime }),
    );
    expect(
      getChatRows(messages, {
        locale: "en-GB",
        timeZone: "Europe/Berlin",
        dateLabels: { "2026-07-20": "Today" },
      }),
    ).toEqual([
      { groupStart: true, groupEnd: true, date: { day: "2026-07-19", label: "19 July 2026" }, time: "23:30" },
      { groupStart: true, groupEnd: false, date: { day: "2026-07-20", label: "Today" }, time: "00:30" },
      { groupStart: false, groupEnd: true, time: "01:00" },
    ]);
    expect(getChatRows(messages).filter((row) => row.date)).toHaveLength(1);
  });

  it("reads a time without an offset as UTC, prefers the given text, and ignores invalid dates", () => {
    const rows = getChatRows([
      { dateTime: "2026-07-19T09:41:00" },
      { dateTime: "2026-07-19T09:42:00Z", timestamp: "now" },
      { dateTime: "yesterday" },
    ]);
    expect(rows.map((row) => row.time)).toEqual(["9:41 AM", "now", undefined]);
    expect(rows.filter((row) => row.date)).toHaveLength(1);
  });

  it("names the people who type", () => {
    const { typing } = defaultChatThreadLabels;
    expect(typing(["Mira"])).toBe("Mira is typing");
    expect(typing(["Mira", "Ada"])).toBe("Mira and Ada are typing");
    expect(typing(["A", "B", "C", "D"])).toBe("Several people are typing");
  });
});

const row = (text: string, own = false) =>
  `<li class="cf-chat__row"${own ? ' data-own="true"' : ""}><div class="cf-chat__bubble"><p class="cf-chat__author">${own ? "Me" : "Mira"}</p><span class="cf-chat__text">${text}</span><time class="cf-chat__timestamp">09:41</time></div></li>`;

/** Each row is 50px high, and the view shows two of them. */
function setupThread(rows = 4) {
  document.body.innerHTML = `<ol data-cf-chat-thread tabindex="0">${Array.from({ length: rows }, (_, index) => row(`m${index}`)).join("")}
    <li class="cf-chat__new"><span data-cf-chat-status></span><button data-cf-chat-new hidden>New <span data-cf-chat-new-count></span></button></li></ol>`;
  const thread = get("ol");
  let top = 0;
  const all = () => Array.from(thread.querySelectorAll(".cf-chat__row"));
  const max = () => Math.max(0, all().length * 50 - 100);
  Object.defineProperties(thread, {
    clientHeight: { value: 100 },
    scrollHeight: { get: () => all().length * 50 },
    scrollTop: {
      get: () => Math.min(top, max()),
      set: (value) => (top = Math.max(0, Math.min(value, max()))),
    },
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const index = all().indexOf(this.closest(".cf-chat__row")!);
    return index < 0 ? new DOMRect(0, 0, 100, 100) : new DOMRect(0, index * 50 - thread.scrollTop, 100, 50);
  });
  return {
    thread,
    button: get<HTMLButtonElement>("[data-cf-chat-new]"),
    status: get("[data-cf-chat-status]"),
    max,
    all,
    scrollTo(value: number) {
      thread.scrollTop = value;
      thread.dispatchEvent(new Event("scroll"));
    },
    append(html: string) {
      get(".cf-chat__new").insertAdjacentHTML("beforebegin", html);
      return Promise.resolve();
    },
  };
}

describe("createChatThreadController", () => {
  afterEach(() => vi.restoreAllMocks());

  it("opens at the end, follows it, and announces received messages one time", async () => {
    const { thread, button, status, max, append } = setupThread();
    const controller = createChatThreadController(thread);
    expect(thread.scrollTop).toBe(max());
    await append(row("hello"));
    expect(thread.scrollTop).toBe(150);
    expect(button.hidden).toBe(true);
    expect(status).toHaveProperty("textContent", "Mira: hello");
    controller.destroy();
    expect(status.textContent).toBe("");
    await append(row("later"));
    expect(thread.scrollTop).toBe(150);
  });

  it("counts new messages below the view and jumps to the first one", async () => {
    const { thread, button, all, append, scrollTo } = setupThread();
    const controller = createChatThreadController(thread);
    scrollTo(0);
    await append(row("a") + row("b") + row("c"));
    expect(thread.scrollTop).toBe(0);
    expect(button.hidden).toBe(false);
    expect(button.textContent).toBe("New 3");
    button.focus();
    button.click();
    expect(thread.scrollTop).toBe(200);
    expect(document.activeElement).toBe(all()[4]);
    expect(button.textContent).toBe("New 1");
    scrollTo(250);
    expect(button.hidden).toBe(true);
    controller.destroy();
    expect(button.textContent).toBe("New ");
    thread.focus();
    expect(all()[4]!.hasAttribute("tabindex")).toBe(false);
  });

  it("keeps the view when older messages load, and does not count or announce them", async () => {
    const { thread, button, status, scrollTo } = setupThread(6);
    createChatThreadController(thread);
    scrollTo(75);
    thread.insertAdjacentHTML("afterbegin", row("old") + row("older"));
    await Promise.resolve();
    expect(thread.scrollTop).toBe(175);
    expect(button.hidden).toBe(true);
    expect(status.textContent).toBe("");
  });

  it("shows an own message, but not one that only got its final ID", async () => {
    const { thread, button, max, append, all, scrollTo } = setupThread();
    createChatThreadController(thread);
    scrollTo(0);
    await append(row("mine", true));
    expect(thread.scrollTop).toBe(max());
    scrollTo(0);
    all().at(-1)!.outerHTML = row("mine", true);
    await Promise.resolve();
    expect(thread.scrollTop).toBe(0);
    expect(button.hidden).toBe(true);
  });

  it("goes to the end of another conversation", async () => {
    const { thread, status, max, all, scrollTo } = setupThread();
    createChatThreadController(thread);
    scrollTo(0);
    for (const item of all()) item.remove();
    thread.insertAdjacentHTML("afterbegin", row("x").repeat(5));
    await Promise.resolve();
    expect(thread.scrollTop).toBe(max());
    expect(status.textContent).toBe("");
  });
});

function setupComposer(value = "") {
  document.body.innerHTML = `<form data-cf-message-composer><textarea name="message" required>${value}</textarea><button data-cf-message-send></button></form>`;
  const form = get<HTMLFormElement>("form");
  const input = get<HTMLTextAreaElement>("textarea");
  const submit = vi.fn((event: Event) => event.preventDefault());
  form.addEventListener("submit", submit);
  const press = (init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init });
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { form, input, submit, press, button: get<HTMLButtonElement>("button") };
}

describe("createMessageComposerController", () => {
  it("sends with Enter, but not with Shift+Enter, during composition, or on touch devices", () => {
    const { submit, press } = setupComposer("Hi");
    const system = initDesignSystem();
    expect(press({ shiftKey: true })).toBe(false);
    expect(press({ isComposing: true })).toBe(false);
    expect(press({ keyCode: 229 })).toBe(false);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    expect(press()).toBe(false);
    expect(submit).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    expect(press()).toBe(true);
    expect(submit).toHaveBeenCalledOnce();
    system.destroy();
    expect(press()).toBe(false);
  });

  it("blocks empty messages before the listeners of the page", () => {
    const { input, submit, press, button } = setupComposer("  ");
    createMessageComposerController(get("form"));
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(press()).toBe(true);
    button.click();
    get<HTMLFormElement>("form").requestSubmit();
    expect(submit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
    input.value = "Hi";
    input.dispatchEvent(new Event("input"));
    expect(button.hasAttribute("aria-disabled")).toBe(false);
    button.click();
    expect(submit).toHaveBeenCalledOnce();
  });

  it("keeps the text and blocks the form while it is busy, and follows a reset", async () => {
    const { form, input, submit, press, button } = setupComposer("Hi");
    const controller = createMessageComposerController(form);
    form.setAttribute("aria-busy", "true");
    await Promise.resolve();
    expect(input.readOnly).toBe(true);
    press();
    expect(submit).not.toHaveBeenCalled();
    expect(input.value).toBe("Hi");
    form.removeAttribute("aria-busy");
    await Promise.resolve();
    expect(input.readOnly).toBe(false);
    input.defaultValue = "";
    button.focus();
    form.reset();
    await vi.waitFor(() => expect(button.getAttribute("aria-disabled")).toBe("true"));
    expect(document.activeElement).toBe(input);
    controller.destroy();
    expect(button.hasAttribute("aria-disabled")).toBe(false);
  });
});
