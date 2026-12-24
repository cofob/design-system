import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createConfirm,
  createConfirmDialogController,
  createMenuController,
  initDesignSystem,
} from "../src/index.js";

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const flush = () => new Promise((resolve) => setTimeout(resolve));
const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((accept, refuse) => {
    resolve = accept;
    reject = refuse;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (returnValue) {
    this.open = false;
    if (returnValue !== undefined) this.returnValue = returnValue;
    setTimeout(() => this.dispatchEvent(new Event("close")));
  };
});
afterEach(() => {
  document.body.innerHTML = "";
});

const markup = `
  <button data-cf-dialog-trigger="ask">Open</button>
  <dialog class="cf-dialog cf-confirm-dialog" id="ask" role="alertdialog" data-cf-confirm-dialog>
    <p role="alert" hidden data-cf-confirm-dialog-error>Try again.</p>
    <button id="cancel" data-cf-dialog-close>Cancel</button>
    <button id="accept" data-cf-confirm-dialog-accept>Delete</button>
  </dialog>`;

describe("createConfirmDialogController", () => {
  it("closes with a return value, and resets it for the next opening", async () => {
    document.body.innerHTML = markup;
    const system = initDesignSystem();
    const dialog = find<HTMLDialogElement>("#ask");
    find("[data-cf-dialog-trigger]").click();
    find("#accept").click();
    await flush();
    expect([dialog.open, dialog.returnValue]).toEqual([false, "confirm"]);
    find("[data-cf-dialog-trigger]").click();
    dialog.open = false;
    dialog.dispatchEvent(new Event("close"));
    expect(dialog.returnValue).toBe("");
    system.destroy();
  });

  it("stays open while pending, shows an error, and restores the markup", async () => {
    document.body.innerHTML = markup;
    const before = document.body.cloneNode(true);
    const action = deferred();
    const onOpenChange = vi.fn();
    const dialog = find<HTMLDialogElement>("#ask");
    const controller = createConfirmDialogController(dialog, {
      onConfirm: () => action.promise,
      onOpenChange,
    });
    controller.open();
    find("#accept").click();
    expect(controller.isPending()).toBe(true);
    expect(find("#accept").getAttribute("aria-busy")).toBe("true");
    find("#cancel").click();
    find("#accept").click();
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(true);
    // The browser can force the dialog closed.
    dialog.close();
    await flush();
    expect(dialog.open).toBe(true);
    action.reject(new Error("No"));
    await flush();
    expect(controller.isPending()).toBe(false);
    expect(find("[role=alert]").hidden).toBe(false);
    expect(find("[role=alert]").textContent).toBe("Try again.");
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    find("#cancel").click();
    await flush();
    expect(dialog.open).toBe(false);
    expect(find("[role=alert]").hidden).toBe(true);
    controller.destroy();
    dialog.removeAttribute("data-state");
    expect(document.body.isEqualNode(before)).toBe(true);
  });

  it("ignores the result of an action after the dialog was closed from code", async () => {
    document.body.innerHTML = markup;
    const action = deferred();
    const controller = createConfirmDialogController(find<HTMLDialogElement>("#ask"), {
      onConfirm: () => action.promise,
      formatError: () => "Late",
    });
    controller.open();
    find("#accept").click();
    controller.close();
    controller.open();
    action.reject(new Error("No"));
    await flush();
    expect(find("[role=alert]").hidden).toBe(true);
    expect(controller.isOpen()).toBe(true);
    controller.destroy();
  });
});

describe("createConfirm", () => {
  const title = () => document.querySelector("dialog h2")?.textContent;
  const press = (label: string) =>
    [...document.querySelectorAll("button")].find((button) => button.textContent === label)!.click();

  it("queues calls of all owners and leaves no markup", async () => {
    const one = createConfirm();
    const two = createConfirm();
    const first = one.confirm({ title: "First", confirmLabel: "Yes" });
    const second = two.confirm({ title: "Second", tone: "danger", cancelLabel: "No" });
    expect(document.querySelectorAll("dialog")).toHaveLength(1);
    expect(title()).toBe("First");
    press("Yes");
    expect(await first).toBe(true);
    expect(title()).toBe("Second");
    expect(find("dialog [autofocus]").textContent).toBe("No");
    press("No");
    expect(await second).toBe(false);
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("resolves with false when its owner goes away", async () => {
    const one = createConfirm();
    const two = createConfirm();
    const open = one.confirm({ title: "Open" });
    const waiting = one.confirm({ title: "Waiting" });
    const other = two.confirm({ title: "Other" });
    one.destroy();
    expect(await Promise.all([open, waiting])).toEqual([false, false]);
    expect(await one.confirm({ title: "Late" })).toBe(false);
    await flush();
    expect(title()).toBe("Other");
    two.destroy();
    expect(await other).toBe(false);
  });

  it("does not wait for a dialog that a page swap removed", async () => {
    const { confirm } = createConfirm();
    const lost = confirm({ title: "Lost" });
    document.body.innerHTML = "";
    const next = confirm({ title: "Next" });
    expect(await lost).toBe(false);
    await flush();
    expect(title()).toBe("Next");
    press("Confirm");
    expect(await next).toBe(true);
  });
});

describe("menu state items", () => {
  it("changes checkbox and radio items, reports them, and keeps the menu open on request", () => {
    document.body.innerHTML = `
      <button data-cf-menu-trigger="menu">Menu</button>
      <div id="menu" role="menu">
        <button role="menuitemcheckbox" id="box" data-cf-menu-keep-open="true">Box</button>
        <div role="group">
          <button role="menuitemradio" id="a" aria-checked="true">A</button>
          <button role="menuitemradio" id="b">B</button>
        </div>
        <div role="group"><button role="menuitemradio" id="c" aria-checked="true">C</button></div>
      </div>`;
    const menu = find("#menu");
    const controller = createMenuController(menu);
    const changes: string[] = [];
    menu.addEventListener("change", (event) => changes.push((event.target as HTMLElement).id));
    const checked = () => [...menu.querySelectorAll("[aria-checked=true]")].map((item) => item.id).join();
    controller.open(false);
    find("#box").click();
    expect(controller.isOpen()).toBe(true);
    expect(checked()).toBe("box,a,c");
    find("#b").click();
    expect(controller.isOpen()).toBe(false);
    expect(checked()).toBe("box,b,c");
    find("#b").click();
    expect(changes).toEqual(["box", "b"]);
    controller.destroy();
  });
});
