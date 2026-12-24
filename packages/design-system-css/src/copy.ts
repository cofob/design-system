import { addListener, createCleanup, defaultRoot, eventElement } from "./internal/dom.js";
import type { Controller, DesignSystemRoot } from "./types.js";

export type CopyState = "idle" | "copied" | "error";

export interface CopyControllerOptions {
  copiedDuration?: number;
  writeText?: (value: string) => Promise<void>;
}

export interface CopyController extends Controller {
  copy(value: string): Promise<boolean>;
}

export interface CopyActionOptions extends CopyControllerOptions {
  onStateChange: (state: CopyState) => void;
}

export interface CopyAction extends Controller {
  /** Writes the value and resolves to false when the clipboard is unavailable or denied. */
  copy(value: string): Promise<boolean>;
}

/** Copies text without accessing browser globals during module import. */
export async function copyText(value: string): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    throw new Error("The Clipboard API is unavailable.");
  }
  await navigator.clipboard.writeText(value);
}

/** Runs the idle, copied, and error lifecycle shared by every copy control. */
export function createCopyAction(options: CopyActionOptions): CopyAction {
  const { onStateChange, writeText = copyText, copiedDuration = 1800 } = options;
  let attempt = 0;
  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  return {
    async copy(value) {
      attempt += 1;
      const currentAttempt = attempt;
      clearTimeout(resetTimer);
      let succeeded = true;
      try {
        await writeText(value);
      } catch {
        succeeded = false;
      }
      // A newer attempt or destroy() owns the visible state now.
      if (currentAttempt !== attempt) return succeeded;
      onStateChange(succeeded ? "copied" : "error");
      resetTimer = setTimeout(() => onStateChange("idle"), copiedDuration);
      return succeeded;
    },
    destroy() {
      attempt += 1;
      clearTimeout(resetTimer);
    },
  };
}

interface IdleCopyLabels {
  ariaLabel: string | null;
  text: string | null;
}

function setCopyState(button: HTMLButtonElement, state: CopyState, idle: IdleCopyLabels): void {
  const scope = button.closest<HTMLElement>("[data-cf-copy-scope]");
  const label = button.querySelector<HTMLElement>("[data-cf-copy-label]");
  const status = scope?.querySelector<HTMLElement>("[data-cf-copy-status]");
  const copyLabel = button.dataset.copyLabel ?? idle.text ?? "Copy";
  const copiedLabel = button.dataset.copiedLabel ?? "Copied";
  const errorLabel = button.dataset.copyErrorLabel ?? "Try again";
  // A button around the code gets its name from the code and the label.
  const setName = (name: string) => {
    if (!button.querySelector("[data-cf-copy-source]")) button.setAttribute("aria-label", name);
  };

  button.dataset.copyState = state;
  if (state === "copied") {
    if (label) label.textContent = copiedLabel;
    setName(button.dataset.copiedAriaLabel ?? "Copied to clipboard");
    if (status) status.textContent = button.dataset.copiedMessage ?? "Copied to clipboard.";
    return;
  }
  if (state === "error") {
    if (label) label.textContent = errorLabel;
    setName(button.dataset.copyErrorAriaLabel ?? "Copy failed. Try again");
    if (status) status.textContent = button.dataset.copyErrorMessage ?? "Could not copy to clipboard.";
    return;
  }
  if (label) label.textContent = copyLabel;
  setName(button.dataset.copyAriaLabel ?? idle.ariaLabel ?? copyLabel);
  if (status) status.textContent = "";
}

/** The first visible source. A code block with files hides the sources of the other files. */
function copySource(scope: HTMLElement): HTMLElement | undefined {
  const sources = Array.from(scope.querySelectorAll<HTMLElement>("[data-cf-copy-source]"));
  return sources.find((source) => !source.closest("[hidden]")) ?? sources[0];
}

/** Clicks that a copy controller has handled. A controller on an outer root must not copy again. */
const handledClicks = new WeakSet<Event>();

/** Enhances native `[data-cf-copy-button]` controls below a root. */
export function createCopyController(
  root: DesignSystemRoot | null = defaultRoot(),
  options: CopyControllerOptions = {},
): CopyController {
  const cleanup = createCleanup();
  const actions = new Map<HTMLButtonElement, CopyAction>();
  const idleLabels = new Map<HTMLButtonElement, IdleCopyLabels>();
  const writeText = options.writeText ?? copyText;

  const actionFor = (button: HTMLButtonElement): CopyAction => {
    let action = actions.get(button);
    if (!action) {
      action = createCopyAction({
        ...options,
        onStateChange(state) {
          const idle = idleLabels.get(button) ?? {
            ariaLabel: button.getAttribute("aria-label"),
            text: button.querySelector("[data-cf-copy-label]")?.textContent?.trim() || null,
          };
          setCopyState(button, state, idle);
          if (state === "idle") idleLabels.delete(button);
          else idleLabels.set(button, idle);
        },
      });
      actions.set(button, action);
    }
    return action;
  };

  const copy = async (value: string): Promise<boolean> => {
    try {
      await writeText(value);
      return true;
    } catch {
      return false;
    }
  };

  if (root) {
    cleanup.add(
      addListener(root, "click", (event) => {
        if (handledClicks.has(event)) return;
        const button = eventElement(event)?.closest<HTMLButtonElement>("[data-cf-copy-button]");
        if (!button || button.dataset.cfCopyManaged === "true" || button.disabled) return;
        const scope = button.closest<HTMLElement>("[data-cf-copy-scope]");
        const value =
          button.dataset.copyValue ?? (scope ? copySource(scope)?.textContent : undefined) ?? null;
        if (value === null) return;
        handledClicks.add(event);
        void actionFor(button).copy(value);
      }),
    );
  }

  return {
    copy,
    destroy() {
      cleanup.destroy();
      for (const action of actions.values()) action.destroy();
      actions.clear();
      for (const [button, idle] of idleLabels) setCopyState(button, "idle", idle);
      idleLabels.clear();
    },
  };
}
