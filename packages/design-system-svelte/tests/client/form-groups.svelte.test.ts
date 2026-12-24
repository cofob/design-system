import { flushSync, mount, tick, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FormErrors } from "../../src/lib/index.js";
import FormFixture from "./FormFixture.svelte";

const names =
  "text area select number checks radios segments check switch slider combo files set date time password search tags combos".split(
    " ",
  );
const allErrors = () => Object.fromEntries(names.map((name) => [name, `Error ${name}`]));
let instance: Record<string, unknown> | undefined;

function show(props: { errors?: FormErrors; pending?: boolean; onsubmit?: (event: SubmitEvent) => void }) {
  instance = mount(FormFixture, { target: document.body, props });
  flushSync();
  return document.querySelector("form")!;
}
const alerts = () => Array.from(document.querySelectorAll("[role='alert']"));

afterEach(async () => {
  if (instance) await unmount(instance);
  document.body.replaceChildren();
});

describe("Form", () => {
  it("shows one connected error at every field", () => {
    show({ errors: allErrors() });
    expect(alerts().map((alert) => alert.textContent)).toEqual(
      expect.arrayContaining(Object.values(allErrors())),
    );
    expect(alerts()).toHaveLength(names.length);
    for (const alert of alerts())
      expect(document.querySelector(`[aria-describedby~="${alert.id}"]`)).not.toBeNull();
  });

  it("clears an error when its field changes and shows new errors after a submit", async () => {
    const props = $state<{ errors: FormErrors; pending: boolean; onsubmit: (event: SubmitEvent) => void }>({
      errors: allErrors(),
      pending: false,
      onsubmit: vi.fn((event: SubmitEvent) => event.preventDefault()),
    });
    const form = show(props);
    expect(document.activeElement).toBe(document.body);
    const check = form.querySelector<HTMLInputElement>("[name='check']")!;
    check.click();
    form.querySelector<HTMLInputElement>("[role='combobox']")!.focus();
    flushSync();
    form.querySelector<HTMLElement>("[role='option']")!.click();
    await tick();
    await new Promise((resolve) => setTimeout(resolve));
    flushSync();
    expect(alerts()).toHaveLength(names.length - 2);
    expect(form.querySelector("[name='check']")).toBe(check);

    form.requestSubmit();
    props.errors = { number: "No" };
    flushSync();
    expect(document.activeElement).toBe(form.querySelector("[name='number']"));
    expect(alerts()).toHaveLength(1);

    props.pending = true;
    flushSync();
    form.requestSubmit();
    expect(props.onsubmit).toHaveBeenCalledTimes(1);
  });
});
