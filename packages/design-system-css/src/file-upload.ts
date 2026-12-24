import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  onFormReset,
  ownerDocument,
} from "./internal/dom.js";
import { formatBytes } from "./format.js";
import type { Controller, FileUploadLabels, FileUploadState } from "./types.js";

export interface FileUploadControllerOptions {
  /** Largest number of files. `data-max-files` does the same. */
  maxFiles?: number;
  /** Largest size of one file, in bytes. `data-max-size` does the same. */
  maxSize?: number;
  /** Shows a small preview of each image. `data-thumbnails="true"` does the same. */
  thumbnails?: boolean;
  labels?: Partial<FileUploadLabels>;
  onFilesChange?: (files: readonly File[]) => void;
  /** Adds a retry button to each file with an error. */
  onRetry?: (file: File) => void;
}

export interface FileUploadController extends Controller {
  getFiles(): readonly File[];
  setFiles(files: readonly File[]): void;
  /** Shows the upload progress or the error of a file. Undefined removes both. */
  setFileState(file: File, state: FileUploadState | undefined): void;
}

/** Text that FileUpload shows or that a screen reader reads. */
export const defaultFileUploadLabels: FileUploadLabels = {
  files: "Selected files",
  remove: "Remove",
  retry: "Retry",
  uploaded: "Uploaded",
  rejected: (count) => `${count} ${count === 1 ? "file was" : "files were"} not accepted.`,
  limit: "Some files exceed the upload limit.",
};

function acceptsFile(file: File, accept: string): boolean {
  if (!accept) return true;
  return accept.split(",").some((entry) => {
    const rule = entry.trim().toLocaleLowerCase();
    if (!rule) return false;
    if (rule === "*" || rule === "*/*") return true;
    if (rule.startsWith(".")) return file.name.toLocaleLowerCase().endsWith(rule);
    if (rule.endsWith("/*")) return file.type.toLocaleLowerCase().startsWith(rule.slice(0, -1));
    return file.type.toLocaleLowerCase() === rule;
  });
}

interface FileItem {
  element: HTMLLIElement;
  render(): void;
  destroy(): void;
}

/** Adds the file list, limits, drop, paste, thumbnails, and upload states to a native file input. */
export function createFileUploadController(
  root: HTMLElement,
  options: FileUploadControllerOptions = {},
): FileUploadController {
  const input = root.querySelector<HTMLInputElement>("input[type='file']");
  if (!input) throw new Error("FileUpload requires a file input.");

  const document = ownerDocument(root);
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const labels: FileUploadLabels = { ...defaultFileUploadLabels, ...options.labels };
  const dropzone = root.querySelector<HTMLElement>(".cf-file-upload__dropzone");
  const thumbnails = options.thumbnails ?? root.dataset.thumbnails === "true";
  const states = new WeakMap<File, FileUploadState>();
  const items = new Map<File, FileItem>();
  let files: readonly File[] = Array.from(input.files ?? []);
  let announcing = false;

  const list = document.createElement("ul");
  list.className = "cf-file-upload__files";
  list.setAttribute("aria-label", labels.files);
  const error = document.createElement("div");
  error.className = "cf-field__error";
  error.id = createId("cf-file-upload-error");
  error.setAttribute("role", "alert");

  const element = <Tag extends keyof HTMLElementTagNameMap>(
    tag: Tag,
    className: string,
    text = "",
  ): HTMLElementTagNameMap[Tag] => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const createItem = (file: File): FileItem => {
    const item = element("li", "cf-file-upload__file");
    const details = element("span", "cf-file-upload__details");
    const name = element("span", "", file.name);
    name.id = createId("cf-file-upload-name");
    const remove = element("button", "cf-file-upload__remove", labels.remove);
    remove.type = "button";
    remove.id = `${name.id}-remove`;
    remove.setAttribute("aria-labelledby", `${remove.id} ${name.id}`);
    remove.addEventListener("click", () => {
      if (input.disabled) return;
      change(files.filter((entry) => entry !== file));
      // The pressed button has disappeared; keep the keyboard position in the field.
      input.focus();
    });
    details.append(name, " ", element("span", "cf-file-upload__file-meta", formatBytes(file.size)));
    item.append(details, remove);

    let url: string | undefined;
    if (thumbnails && file.type.startsWith("image/")) {
      url = URL.createObjectURL(file);
      const image = element("img", "cf-file-upload__thumbnail");
      image.alt = "";
      image.src = url;
      image.addEventListener("error", () => image.remove());
      item.prepend(image);
    }

    const progress = element("progress", "cf-progress__track");
    progress.max = 100;
    progress.setAttribute("aria-labelledby", name.id);
    const message = element("span", "cf-file-upload__error");
    message.setAttribute("role", "alert");
    const uploaded = element("span", "cf-file-upload__file-meta", labels.uploaded);
    const retry = element("button", "cf-file-upload__retry", labels.retry);
    retry.type = "button";
    retry.id = `${name.id}-retry`;
    retry.setAttribute("aria-labelledby", `${retry.id} ${name.id}`);
    retry.addEventListener("click", () => {
      // The button disappears when the upload starts again.
      input.focus();
      options.onRetry?.(file);
    });
    const toggle = (node: HTMLElement, visible: boolean, place: () => void) => {
      if (!visible) node.remove();
      else if (!node.parentNode) place();
    };

    return {
      element: item,
      render() {
        const state = states.get(file);
        const failed = Boolean(state?.error);
        const value = failed ? undefined : state?.progress;
        if (failed) item.dataset.invalid = "true";
        else delete item.dataset.invalid;
        if (value !== undefined) progress.value = value;
        if (message.textContent !== (state?.error ?? "")) message.textContent = state?.error ?? "";
        remove.disabled = input.disabled;
        retry.disabled = input.disabled;
        toggle(progress, value !== undefined && value < 100, () => details.append(progress));
        toggle(uploaded, value !== undefined && value >= 100, () => details.append(" ", uploaded));
        toggle(message, failed, () => details.append(message));
        toggle(retry, failed && Boolean(options.onRetry), () => remove.before(retry));
      },
      destroy() {
        if (url) URL.revokeObjectURL(url);
        item.remove();
      },
    };
  };

  const render = () => {
    for (const [file, item] of items) {
      if (files.includes(file)) continue;
      item.destroy();
      items.delete(file);
    }
    for (const file of files) {
      const item = items.get(file) ?? createItem(file);
      items.set(file, item);
      item.render();
      list.append(item.element);
    }
    if (files.length === 0) list.remove();
    else if (!list.isConnected) root.append(list);
  };
  const setError = (text: string) => {
    if (error.textContent !== text) error.textContent = text;
    if (text) (dropzone ?? input).after(error);
    else error.remove();
    const tokens = (input.getAttribute("aria-describedby") ?? "").split(/\s+/u);
    const next = [...tokens.filter((token) => token && token !== error.id), ...(text ? [error.id] : [])];
    attributes.set(input, "aria-describedby", next.join(" ") || null);
  };
  /** Mirrors the list into the native input, so that the form submits exactly the listed files. */
  const writeInput = () => {
    if (typeof DataTransfer === "undefined") {
      input.value = "";
      return;
    }
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    input.files = transfer.files;
  };
  const setFiles = (next: readonly File[]) => {
    files = [...next];
    setError("");
    writeInput();
    render();
  };
  /** Applies a change that has no native event. */
  const change = (next: readonly File[], message = "") => {
    setFiles(next);
    setError(message);
    announcing = true;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    announcing = false;
    options.onFilesChange?.(files);
  };
  const limit = (name: string, value: number | undefined) =>
    value ?? (Number(root.dataset[name]) || Number.POSITIVE_INFINITY);
  const select = (incoming: readonly File[]): { next: readonly File[]; message: string } => {
    const accepted = incoming.filter(
      (file) => acceptsFile(file, input.accept) && file.size <= limit("maxSize", options.maxSize),
    );
    const requested = input.multiple ? [...files, ...accepted] : accepted.slice(0, 1);
    const next = requested.slice(0, input.multiple ? limit("maxFiles", options.maxFiles) : 1);
    const rejected = incoming.length - accepted.length;
    return {
      next: accepted.length > 0 ? next : files,
      message: rejected
        ? labels.rejected(rejected)
        : next.length < requested.length || (!input.multiple && accepted.length > 1)
          ? labels.limit
          : "",
    };
  };
  const add = (incoming: readonly File[]) => {
    if (incoming.length === 0 || input.disabled) return;
    const { next, message } = select(incoming);
    if (next === files) setError(message);
    else change(next, message);
  };

  // Capture on the root updates the input before change listeners on it read its files.
  cleanup.add(
    addListener(
      root,
      "change",
      (event) => {
        if (event.target !== input || announcing) return;
        const incoming = Array.from(input.files ?? []);
        const { next, message } =
          incoming.length > 0 ? select(incoming) : { next: files, message: error.textContent ?? "" };
        const changed = next !== files;
        setFiles(next);
        setError(message);
        if (changed) options.onFilesChange?.(files);
      },
      true,
    ),
  );
  const setDragging = (dragging: boolean) => {
    if (dropzone) attributes.set(dropzone, "data-dragging", dragging && !input.disabled ? "true" : null);
  };
  const prevent = (dragging: boolean | undefined) => (event: Event) => {
    event.preventDefault();
    if (dragging !== undefined) setDragging(dragging);
  };
  cleanup.add(addListener(root, "dragenter", prevent(true)));
  cleanup.add(addListener(root, "dragover", prevent(undefined)));
  cleanup.add(
    addListener(root, "dragleave", (event) => {
      if (!root.contains((event as DragEvent).relatedTarget as Node | null)) setDragging(false);
    }),
  );
  cleanup.add(
    addListener(root, "drop", (event) => {
      event.preventDefault();
      setDragging(false);
      add(Array.from((event as DragEvent).dataTransfer?.files ?? []));
    }),
  );
  cleanup.add(
    addListener(root, "paste", (event) => {
      const pasted = Array.from((event as ClipboardEvent).clipboardData?.files ?? []);
      if (pasted.length === 0) return;
      event.preventDefault();
      add(pasted);
    }),
  );
  cleanup.add(
    onFormReset(input, () => {
      const changed = files.length > 0;
      setFiles([]);
      if (changed) options.onFilesChange?.(files);
    }),
  );
  render();

  return {
    getFiles: () => files,
    setFiles,
    setFileState(file, state) {
      if (state) states.set(file, state);
      else states.delete(file);
      items.get(file)?.render();
    },
    destroy() {
      cleanup.destroy();
      setError("");
      for (const item of items.values()) item.destroy();
      items.clear();
      list.remove();
      attributes.restore();
    },
  };
}
