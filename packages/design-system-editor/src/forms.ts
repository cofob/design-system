import { createPopoverController, type PopoverController } from "@cofob/design-system-css";

interface FormField {
  name: string;
  label: string;
  value: string;
}

interface FormAction {
  label: string;
  /** The primary action also runs on Enter. */
  primary?: boolean;
  /** Returns false to keep the form open. */
  run: (values: Record<string, string>, showError: (message: string) => void) => boolean;
}

export interface EditorFormOptions {
  id: string;
  title: string;
  fields: readonly FormField[];
  actions: readonly FormAction[];
}

interface OpenForm {
  element: HTMLElement;
  controller: PopoverController;
}

export interface EditorForm {
  open(options: EditorFormOptions): void;
  close(): void;
  isOpen(): boolean;
  destroy(): void;
}

/** One popover for the URL forms of links and images. The page can have a form around it, so it has no form element. */
export function createEditorForm(
  container: HTMLElement,
  anchor: HTMLElement,
  events: { onClose: () => void; onSubmit: () => void },
): EditorForm {
  const document = container.ownerDocument;
  let popover: OpenForm | null = null;

  const remove = (form: OpenForm | null = popover) => {
    if (!form) return;
    if (popover === form) popover = null;
    form.controller.destroy();
    form.element.remove();
  };

  const close = () => popover?.controller.close();

  return {
    open({ id, title, fields, actions }) {
      remove();
      const element = document.createElement("div");
      element.id = `${id}-form`;
      element.className = "cf-popover cf-rich-text-editor__form";
      element.setAttribute("role", "dialog");
      element.setAttribute("aria-label", title);

      const inputs = fields.map((field) => {
        const row = document.createElement("div");
        row.className = "cf-field";
        const label = document.createElement("label");
        label.className = "cf-field__label";
        label.textContent = field.label;
        const input = document.createElement("input");
        input.type = "text";
        input.className = "cf-input";
        input.dataset.size = "sm";
        input.autocomplete = "off";
        input.id = `${id}-${field.name}`;
        input.value = field.value;
        if (field.name === "url") {
          input.inputMode = "url";
          input.spellcheck = false;
        }
        label.htmlFor = input.id;
        row.append(label, input);
        element.append(row);
        return [field.name, input] as const;
      });

      const error = document.createElement("span");
      error.id = `${id}-form-error`;
      error.className = "cf-field__error";
      error.setAttribute("role", "alert");
      const firstInput = inputs[0]?.[1];
      const showError = (message: string) => {
        error.textContent = message;
        firstInput?.closest(".cf-field")?.append(error);
        firstInput?.setAttribute("aria-invalid", "true");
        firstInput?.setAttribute("aria-describedby", error.id);
        firstInput?.focus();
      };

      const run = (action: FormAction) => {
        const values = Object.fromEntries(inputs.map(([name, input]) => [name, input.value.trim()]));
        if (!action.run(values, showError)) return;
        close();
        // The popover returns focus to the control that opened it. The text is the better place after a change.
        queueMicrotask(events.onSubmit);
      };

      const row = document.createElement("div");
      row.className = "cf-rich-text-editor__actions";
      for (const action of actions) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cf-button";
        button.dataset.size = "sm";
        if (!action.primary) button.dataset.variant = "ghost";
        button.textContent = action.label;
        button.addEventListener("click", () => run(action));
        row.append(button);
      }
      element.append(row);

      element.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing || !(event.target instanceof HTMLInputElement)) return;
        // Enter would submit the form of the page.
        event.preventDefault();
        const primary = actions.find((action) => action.primary);
        if (primary) run(primary);
      });
      // These inputs are not part of the page's form.
      for (const type of ["input", "change"]) {
        element.addEventListener(type, (event) => event.stopPropagation());
      }

      container.append(element);
      const controller = createPopoverController(element, {
        anchor,
        triggers: [],
        onOpenChange: (open) => {
          if (open) return;
          events.onClose();
          // Removed after the popover has returned focus.
          queueMicrotask(() => queueMicrotask(() => remove(form)));
        },
      });
      const form = { element, controller };
      popover = form;
      controller.open();
      firstInput?.focus();
      firstInput?.select();
    },
    close,
    isOpen: () => popover?.controller.isOpen() ?? false,
    destroy: () => remove(),
  };
}
