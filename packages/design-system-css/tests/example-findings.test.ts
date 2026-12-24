import { afterEach, expect, it, vi } from "vitest";
import {
  createChatThreadController,
  createLightboxController,
  createMessageComposerController,
  createTableOfContentsController,
} from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const row = (text: string) =>
  `<li class="cf-chat__row"><div class="cf-chat__bubble"><p class="cf-chat__author">Mira</p><span class="cf-chat__text">${text}</span><time class="cf-chat__timestamp">09:41</time></div></li>`;

function setupThread() {
  let resize = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  document.body.innerHTML = `<ol>${row("a")}<li class="cf-chat__new"><span data-cf-chat-status></span></li></ol>`;
  const thread = get("ol");
  const size = { height: 1000 };
  let top = 0;
  Object.defineProperties(thread, {
    clientHeight: { value: 100 },
    scrollHeight: { get: () => size.height },
    scrollTop: {
      get: () => Math.min(top, size.height - 100),
      set: (value: number) => (top = Math.max(0, Math.min(value, size.height - 100))),
    },
  });
  return {
    thread,
    load(height: number) {
      size.height = height;
      resize();
    },
  };
}

it("follows the end of a thread while pictures load only if the reader is there", () => {
  const { thread, load } = setupThread();
  createChatThreadController(thread);
  load(1200);
  expect(thread.scrollTop).toBe(1100);
  // Two steps down inside the tolerance still count as the end.
  thread.scrollTop = 1090;
  load(1300);
  expect(thread.scrollTop).toBe(1200);
  // The scroll event of a jump comes after the picture.
  thread.scrollTop = 300;
  load(1500);
  expect(thread.scrollTop).toBe(300);
  thread.dispatchEvent(new Event("scroll"));
  load(1600);
  expect(thread.scrollTop).toBe(300);
  thread.scrollTop = 1500;
  load(1700);
  expect(thread.scrollTop).toBe(1600);
});

it("announces only the visible text of a message", async () => {
  const { thread } = setupThread();
  createChatThreadController(thread);
  get(".cf-chat__new").insertAdjacentHTML(
    "beforebegin",
    row(
      `<p>One</p><p>t<b>w</b>o<br>three</p><div popover role="menu">Delete</div><dialog>Sure?</dialog><i hidden>x</i><i aria-hidden="true">+</i>`,
    ),
  );
  await Promise.resolve();
  expect(get("[data-cf-chat-status]").textContent).toBe("Mira: One two three");
});

it("sends an empty message if the field is not required", () => {
  document.body.innerHTML = `<form><textarea required></textarea><button data-cf-message-send></button></form>`;
  const form = get<HTMLFormElement>("form");
  const submit = vi.fn((event: Event) => event.preventDefault());
  form.addEventListener("submit", submit);
  createMessageComposerController(form);
  const button = get("button");
  button.click();
  expect(submit).not.toHaveBeenCalled();
  get("textarea").removeAttribute("required");
  button.click();
  expect(submit).toHaveBeenCalledOnce();
});

it("keeps a space between the lines of a caption", () => {
  document.body.innerHTML = `<div><figure><a href="/a.png"><img alt="A"></a><figcaption>First<br>second<p>third</p></figcaption></figure></div>`;
  createLightboxController(get("div")).setIndex(0);
  expect(get(".cf-lightbox__caption").textContent).toBe("First second third");
});

it("reads headings that the page adds or replaces later", async () => {
  let observed: Element[] = [];
  let notify = (_ids: string[]) => {};
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: unknown[]) => void) {
        observed = [];
        notify = (ids) => callback(ids.map((id) => ({ target: get(`#${id}`), isIntersecting: true })));
      }
      observe(element: Element) {
        observed.push(element);
      }
      disconnect() {}
    },
  );
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
  document.body.innerHTML = `<nav><a href="#one">One</a><a href="#two">Two</a></nav><main></main>`;
  const onActiveChange = vi.fn();
  const controller = createTableOfContentsController(get("nav"), { onActiveChange });
  get("main").innerHTML = `<h2 id="one"></h2>`;
  await frame();
  await frame();
  expect(observed.map(({ id }) => id)).toEqual(["one"]);
  notify(["one"]);
  get("main").innerHTML = `<h2 id="one"></h2><h2 id="two"></h2>`;
  await frame();
  await frame();
  expect(observed).toEqual(Array.from(document.querySelectorAll("h2")));
  expect(controller.getActiveId()).toBe("one");
  notify(["one", "two"]);
  expect(get("[aria-current]").textContent).toBe("Two");
  get("main").replaceChildren();
  await frame();
  await frame();
  expect(onActiveChange.mock.calls.flat()).toEqual(["one", "two", null]);
  controller.destroy();
  Reflect.deleteProperty(document.documentElement, "scrollHeight");
});
