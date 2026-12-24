import type { LiveError, LiveFramework, LiveHost } from "./types";
import { createLiveHost } from "./host";

declare global {
  interface Window {
    /** Set by LiveFrame.astro in a page that shows its preview in a frame. */
    cfLiveHost?: LiveHost;
  }
}

const RUN_DELAY = 250;
/** Code is often incomplete for a moment. */
const ERROR_DELAY = 500;
const HINT_ID = "live-code-hint";
const examples = new WeakMap<HTMLElement, { resume(): void }>();

/** Makes every LiveExample below the root editable. Call it again when a view returns to the document. */
export function startLiveExamples(root: ParentNode = document): void {
  for (const block of root.querySelectorAll<HTMLElement>("[data-live-code]")) {
    const example = examples.get(block);
    if (example) example.resume();
    else examples.set(block, createExample(block));
  }
}

function createHint(): void {
  if (document.getElementById(HINT_ID)) return;
  const hint = document.createElement("span");
  hint.id = HINT_ID;
  hint.hidden = true;
  hint.textContent = "Changes apply to the preview.";
  document.body.append(hint);
}

function plainLine(text: string): string {
  const line = document.createElement("span");
  line.className = "line";
  line.textContent = text;
  return line.outerHTML;
}

/** Replaces the lines that changed. Each line is an element, and a line break follows all but the last one. */
function drawLines(output: HTMLElement, old: readonly string[], next: readonly string[]): void {
  const shortest = Math.min(old.length, next.length) - 1;
  let start = 0;
  while (start < shortest && old[start] === next[start]) start += 1;
  let kept = 0;
  while (kept < shortest - start && old.at(-1 - kept) === next.at(-1 - kept)) kept += 1;
  const range = document.createRange();
  range.setStart(output, start * 2);
  range.setEnd(output, kept > 0 ? (old.length - kept) * 2 : output.childNodes.length);
  range.deleteContents();
  const template = document.createElement("template");
  template.innerHTML = next.slice(start, next.length - kept).join("\n") + (kept > 0 ? "\n" : "");
  range.insertNode(template.content);
}

function createExample(block: HTMLElement): { resume(): void } {
  const framework = block.dataset.liveCode as LiveFramework;
  const preview = block.previousElementSibling as HTMLElement;
  const frame = preview.querySelector<HTMLIFrameElement>(":scope > iframe");
  const area = block.querySelector<HTMLElement>("[data-live-area]")!;
  const pre = area.querySelector("pre")!;
  const output = pre.querySelector("code")!;
  const reset = block.querySelector<HTMLButtonElement>("[data-live-reset]")!;
  const status = block.querySelector<HTMLElement>("[data-live-error]")!;
  const original = output.textContent ?? "";
  const originalLines = output.innerHTML.split("\n");
  const local = frame
    ? undefined
    : createLiveHost({ framework, root: preview, script: block.dataset.liveScript });
  const host = () => local ?? frame?.contentWindow?.cfLiveHost;

  const editor = document.createElement("textarea");
  editor.className = "astro-live-editor";
  editor.setAttribute("aria-label", pre.getAttribute("aria-label") ?? "Code");
  editor.setAttribute("aria-describedby", HINT_ID);
  editor.setAttribute("autocapitalize", "off");
  editor.setAttribute("autocomplete", "off");
  editor.setAttribute("autocorrect", "off");
  editor.setAttribute("wrap", "off");
  editor.spellcheck = false;
  editor.value = original;
  createHint();
  for (const attribute of ["role", "tabindex", "aria-label"]) pre.removeAttribute(attribute);
  pre.setAttribute("aria-hidden", "true");
  area.append(editor);

  let highlight: ((code: string) => string[]) | undefined;
  let drawn = originalLines;
  let prepared = false;
  let waiting = false;
  let runTimer: ReturnType<typeof setTimeout> | undefined;
  let errorTimer: ReturnType<typeof setTimeout> | undefined;

  const draw = () => {
    const code = editor.value;
    const lines = highlight?.(code) ?? code.split("\n").map(plainLine);
    const next = code === original ? originalLines : lines;
    drawLines(output, drawn, next);
    drawn = next;
  };

  const showError = (error: LiveError | null) => {
    clearTimeout(errorTimer);
    const text = error ? `${error.line ? `Line ${error.line}: ` : ""}${error.message}` : "";
    if (status.textContent !== text) status.textContent = text;
    editor.setAttribute("aria-invalid", String(error !== null));
  };

  const run = async () => {
    clearTimeout(runTimer);
    const code = editor.value;
    const target = host();
    // A detached view cannot run its scripts, and a frame can still load.
    waiting = !block.isConnected || !target;
    if (waiting) return;
    let error: LiveError | null | undefined;
    try {
      error = await target!.run(code, showError);
    } catch {
      error = { message: "The editor could not load" };
    }
    if (error === undefined || code !== editor.value) return;
    clearTimeout(errorTimer);
    if (error && !status.textContent) errorTimer = setTimeout(showError, ERROR_DELAY, error);
    else showError(error);
    block.dataset.liveState = error ? "error" : "ready";
  };

  /** Keeps the caret in view. The area scrolls, not the editor. */
  const reveal = () => {
    editor.scrollTop = 0;
    editor.scrollLeft = 0;
    const before = editor.value.slice(0, editor.selectionEnd);
    const line = before.split("\n").length - 1;
    const lineElement = output.children[line];
    if (!lineElement?.firstChild) return;
    const range = document.createRange();
    range.selectNodeContents(lineElement);
    let rest = before.length - before.lastIndexOf("\n") - 1;
    const walker = document.createTreeWalker(lineElement, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode as Text;
      if (rest <= text.length) {
        range.setEnd(text, rest);
        break;
      }
      rest -= text.length;
    }
    const caret = range.getBoundingClientRect().right;
    const { left, right } = area.getBoundingClientRect();
    const margin = 16;
    if (caret > right - margin) area.scrollLeft += caret - right + margin;
    else if (caret < left + margin) area.scrollLeft -= left + margin - caret;
  };

  editor.addEventListener("focus", () => {
    if (prepared) return;
    prepared = true;
    void import("./highlight")
      .then(({ loadHighlighter }) => loadHighlighter(framework))
      .then((load) => {
        highlight = load;
        draw();
      })
      // Without colors the code still works.
      .catch(() => undefined);
    void host()
      ?.preload(original)
      .catch(() => undefined);
  });

  editor.addEventListener("input", () => {
    draw();
    reveal();
    reset.hidden = editor.value === original;
    block.dataset.liveState = "waiting";
    clearTimeout(runTimer);
    clearTimeout(errorTimer);
    runTimer = setTimeout(() => void run(), RUN_DELAY);
  });

  editor.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const before = editor.value.slice(0, editor.selectionStart);
    const indent = /[^\n]*$/.exec(before)![0].match(/^[ \t]*/)![0];
    // This command keeps the undo history. Where it does not work, the browser adds a plain line break.
    if (indent && document.execCommand("insertText", false, `\n${indent}`)) event.preventDefault();
  });

  reset.addEventListener("click", () => {
    editor.value = original;
    draw();
    editor.focus({ preventScroll: true });
    reset.hidden = true;
    block.dataset.liveState = "waiting";
    void run();
  });

  // A frame loads again when its view returns to the document.
  frame?.addEventListener("load", () => {
    if (waiting || editor.value !== original) void run();
  });

  return {
    resume() {
      local?.resume();
      if (waiting) void run();
    },
  };
}
