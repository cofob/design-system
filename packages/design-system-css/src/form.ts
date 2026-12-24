import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  focusElement,
  ownerDocument,
} from "./internal/dom.js";
import type { Controller, FormErrors } from "./types.js";

type FieldElement = HTMLElement & { disabled?: boolean };

const textControls = ["input:not([type='hidden'])", "select:not([hidden])", "textarea"];
/** Wrappers that own the label, the hint, and the error of one field. */
const fieldRoots =
  "[data-cf-field], .cf-field, .cf-combobox, .cf-file-upload, .cf-slider, .cf-radio-group, .cf-checkbox-group, .cf-segmented-control";
const choiceRoots = ".cf-checkbox, .cf-switch, .cf-radio";

/** Elements that only submit a value. A component with several values has a hidden select. */
const hiddenControls = "input[type='hidden'], select[hidden]";
const isHidden = (element: Element) => element.matches(hiddenControls);

/** `data-cf-field-name` names a control whose value is submitted by other, hidden inputs. */
const nameOf = (element: Element) =>
  element.getAttribute("name") || element.getAttribute("data-cf-field-name") || "";

const namedElements = (form: HTMLFormElement) =>
  Array.from(form.elements).filter((element) => nameOf(element)) as FieldElement[];

function firstEnabled(root: ParentNode, selectors: readonly string[]): FieldElement | null {
  return (
    Array.from(root.querySelectorAll<FieldElement>(selectors.join(","))).find(
      (element) => !element.matches(":disabled"),
    ) ?? null
  );
}

/** The visible control of a component that submits its value through a hidden control. */
function visibleControl(form: HTMLFormElement, hidden: Element): FieldElement | null {
  const name = nameOf(hidden);
  let button: FieldElement | null = null;
  for (let root = hidden.parentElement; root && root !== form; root = root.parentElement) {
    // The next wrapper holds other fields too.
    if (namedElements(form).some((element) => root!.contains(element) && nameOf(element) !== name)) break;
    const control = firstEnabled(root, textControls);
    if (control) return control;
    button ??= firstEnabled(root, ["button:not([tabindex='-1'])"]);
  }
  return button;
}

function findControl(form: HTMLFormElement, names: ReadonlySet<string>): FieldElement | null {
  const elements = namedElements(form);
  for (const element of elements) {
    const name = nameOf(element);
    if (!names.has(name)) continue;
    const control = element.matches("fieldset")
      ? firstEnabled(element, [...textControls, "button"])
      : isHidden(element)
        ? visibleControl(form, element)
        : element.matches("input[type='radio']")
          ? ((elements.find(
              (other) => nameOf(other) === name && (other as HTMLInputElement).checked,
            ) as FieldElement) ?? element)
          : element;
    if (control && !control.matches(":disabled")) return control;
  }
  return null;
}

/** Focuses the first control, in page order, that has one of the names. */
export function focusFormField(form: HTMLFormElement, names: string | readonly string[]): boolean {
  const control = findControl(form, new Set(typeof names === "string" ? [names] : names));
  focusElement(control);
  return control !== null;
}

/**
 * Reports the name of each field that changes, also of a hidden control that a component writes to.
 * Changes that come from a form reset are not reported.
 */
export function onFormFieldChange(form: HTMLFormElement, callback: (name: string) => void): () => void {
  const cleanup = createCleanup();
  let resetting = false;
  const report = (element: Element) => {
    // An error of a fieldset is about its fields, so a change in one of them counts as well.
    const names = new Set([nameOf(element)]);
    for (let set = element.closest("fieldset"); set; set = set.parentElement?.closest("fieldset") ?? null)
      names.add(nameOf(set));
    for (const name of names) if (name && !resetting) callback(name);
  };
  const handle = (event: Event) => {
    const target = event.target as Element | null;
    // The text input of a component in HTML has no name.
    const named =
      target && !nameOf(target) ? target.closest(fieldRoots)?.querySelector(hiddenControls) : target;
    if (named && nameOf(named)) report(named);
  };
  cleanup.add(addListener(form, "input", handle));
  cleanup.add(addListener(form, "change", handle));
  cleanup.add(
    addListener(form, "reset", (event) => {
      if (event.target !== form) return;
      resetting = true;
      // Components restore their initial values in a task of their own.
      setTimeout(() => (resetting = false));
    }),
  );
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "childList" && isHidden(record.target as Element)) report(record.target as Element);
      const nodes =
        record.type === "attributes" ? [record.target] : [...record.addedNodes, ...record.removedNodes];
      for (const node of nodes) {
        if (node.nodeType !== 1) continue;
        const element = node as Element;
        const hidden = record.type === "attributes" ? [] : element.querySelectorAll(hiddenControls);
        for (const input of [element, ...hidden]) if (isHidden(input)) report(input);
      }
    }
  });
  observer.observe(form, { attributes: true, attributeFilter: ["value"], childList: true, subtree: true });
  cleanup.add(() => observer.disconnect());
  return () => cleanup.destroy();
}

function parseErrors(value: string | undefined): Map<string, string> {
  try {
    const entries = Object.entries(JSON.parse(value || "{}") as FormErrors);
    return new Map(entries.filter((entry): entry is [string, string] => Boolean(entry[1])));
  } catch {
    return new Map();
  }
}

/** Shows an error at a field in the same places as the React and Svelte fields. Returns the way back. */
function showFieldError(control: FieldElement, message: string): () => void {
  const document = ownerDocument(control);
  const attributes = createAttributeStore();
  const descriptions = createAttributeStore();
  const field = control.matches("fieldset") ? control : control.closest<HTMLElement>(fieldRoots);
  const choice = field ? null : control.closest<HTMLElement>(choiceRoots);
  const described = field?.matches("fieldset") ? field : control;
  const hints = Array.from(field?.children ?? []).filter((child) =>
    /__(?:hint|description|error)(?:\s|$)/u.test(child.className),
  ) as HTMLElement[];
  const previouslyHidden = hints.map((hint) => hint.hidden);

  const error = document.createElement("div");
  error.className = "cf-field__error";
  error.id = createId("cf-form-error");
  error.setAttribute("role", "alert");
  error.textContent = message;
  for (const hint of hints) hint.hidden = true;
  const before = hints.at(-1) ?? field?.querySelector(":scope > .cf-file-upload__dropzone") ?? null;
  if (before) before.after(error);
  else if (field) field.append(error);
  else (choice ?? control).after(error);

  if (field) attributes.set(field, "data-invalid", "true");
  if (described === control) descriptions.set(control, "aria-invalid", "true");
  const hintIds = new Set(hints.map((hint) => hint.id));
  const describedBy = () => (described.getAttribute("aria-describedby") ?? "").split(/\s+/u).filter(Boolean);
  const authored = describedBy();
  descriptions.set(
    described,
    "aria-describedby",
    [...authored.filter((token) => !hintIds.has(token)), error.id].join(" "),
  );

  return () => {
    error.remove();
    attributes.restore();
    const current = describedBy();
    // A component can show an error of its own in the meantime. It then sets the description and the hint itself.
    const replaced = !current.includes(error.id);
    hints.forEach((hint, index) => {
      if (!replaced || /__error(?:\s|$)/u.test(hint.className))
        hint.hidden = previouslyHidden[index] ?? false;
    });
    if (replaced) return;
    descriptions.restore();
    const added = current.filter((token) => token !== error.id && !authored.includes(token));
    if (added.length > 0) described.setAttribute("aria-describedby", [...authored, ...added].join(" "));
  };
}

/**
 * Shows the errors in `data-cf-errors`, a JSON object of messages by field name, at the fields of a form.
 * While `data-pending` is `"true"`, the form does not submit.
 */
export function createFormController(form: HTMLFormElement): Controller {
  const document = ownerDocument(form);
  const cleanup = createCleanup();
  const summary = form.querySelector<HTMLElement>("[data-cf-form-summary]");
  const summaryList = summary?.querySelector<HTMLElement>("[data-cf-form-summary-list]") ?? null;
  const initialSummary = summary
    ? { hidden: summary.hidden, items: [...(summaryList?.childNodes ?? [])] }
    : null;
  const attributes = createAttributeStore();
  const shown = new Map<string, () => void>();
  let errors = new Map<string, string>();
  let submitted = false;

  const renderSummary = () => {
    if (!summary) return;
    summary.hidden = errors.size === 0;
    summaryList?.replaceChildren(
      ...Array.from(errors, ([name, message]) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${findControl(form, new Set([name]))?.id || name}`;
        link.textContent = message;
        link.addEventListener("click", (event) => {
          if (focusFormField(form, name)) event.preventDefault();
        });
        item.append(link);
        return item;
      }),
    );
  };
  const clear = (names: Iterable<string>) => {
    for (const name of Array.from(names)) {
      shown.get(name)?.();
      shown.delete(name);
      errors.delete(name);
    }
    renderSummary();
  };
  const render = () => {
    clear(errors.keys());
    errors = parseErrors(form.dataset.cfErrors);
    for (const [name, message] of errors) {
      const fieldset = namedElements(form).find(
        (element) => element.matches("fieldset") && nameOf(element) === name,
      );
      const control = fieldset ?? findControl(form, new Set([name]));
      if (control) shown.set(name, showFieldError(control, message));
    }
    renderSummary();
    if (!submitted || errors.size === 0) return;
    submitted = false;
    focusFormField(form, [...errors.keys()]);
  };
  const syncPending = () =>
    attributes.set(form, "aria-busy", form.dataset.pending === "true" ? "true" : null);

  // Capture runs before the submit listeners of the application.
  cleanup.add(
    addListener(
      form,
      "submit",
      (event) => {
        if (event.target !== form) return;
        if (form.dataset.pending === "true") {
          event.preventDefault();
          event.stopImmediatePropagation();
        } else submitted = true;
      },
      true,
    ),
  );
  cleanup.add(
    onFormFieldChange(form, (name) => {
      if (errors.has(name)) clear([name]);
    }),
  );
  cleanup.add(
    addListener(form, "reset", (event) => {
      if (event.target === form && !event.defaultPrevented) clear(errors.keys());
    }),
  );
  const observer = new MutationObserver((records) => {
    if (records.some((record) => record.attributeName === "data-cf-errors")) render();
    syncPending();
  });
  observer.observe(form, { attributes: true, attributeFilter: ["data-cf-errors", "data-pending"] });
  cleanup.add(() => observer.disconnect());
  syncPending();
  render();

  return {
    destroy() {
      cleanup.destroy();
      clear(errors.keys());
      attributes.restore();
      if (!summary || !initialSummary) return;
      summary.hidden = initialSummary.hidden;
      summaryList?.replaceChildren(...initialSummary.items);
    },
  };
}
