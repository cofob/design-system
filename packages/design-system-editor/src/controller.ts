import {
  createMenuController,
  formatShortcut,
  getAriaKeyShortcuts,
  isApplePlatform,
  type MenuController,
} from "@cofob/design-system-css";
import { dropCursor } from "prosemirror-dropcursor";
import { gapCursor } from "prosemirror-gapcursor";
import { history } from "prosemirror-history";
import { keymap } from "prosemirror-keymap";
import type { Node as ProseMirrorNode } from "prosemirror-model";
import { EditorState, Selection, type Transaction } from "prosemirror-state";
import { tableEditing } from "prosemirror-tables";
import { EditorView } from "prosemirror-view";

import {
  addSelectionOverlay,
  addUploadOverlay,
  createOverlay,
  createPlaceholder,
  createStructure,
  flattenForCell,
  imagePosition,
  insertUpload,
  isTableSlice,
  overlayPosition,
  parsePastedText,
  removeOverlay,
  sliceOf,
  TaskItemView,
  withTrailingParagraph,
} from "./behavior.js";
import { isActive, linkRange, resolveCommand } from "./commands.js";
import { createEditorForm } from "./forms.js";
import { createInputRules } from "./input-rules.js";
import { createKeys, SHORTCUTS, toKeyName } from "./keys.js";
import { fillLabel, resolveRichTextEditorLabels } from "./labels.js";
import { createMarkdownCodec } from "./markdown.js";
import { createToolbar, customToolbarButtons, resolveRichTextEditorToolbar } from "./toolbar.js";
import type {
  RichTextEditorCommand,
  RichTextEditorCommandOptions,
  RichTextEditorController,
  RichTextEditorLabels,
  RichTextEditorOptions,
} from "./types.js";
import { completeLinkUrl, isSafeImageUrl } from "./url.js";

let idCounter = 0;

interface MenuEntry {
  command: RichTextEditorCommand;
  options?: RichTextEditorCommandOptions;
  label: string;
}

/**
 * Replaces the textarea of a `data-cf-rich-text-editor` root with an editor that reads and writes Markdown.
 * The textarea stays the form control: its value, name, and state attributes belong to the page.
 * Importing this module is SSR-safe; browser code runs only after this function is called.
 */
export function createRichTextEditorController(
  root: HTMLElement,
  options: RichTextEditorOptions = {},
): RichTextEditorController {
  const source = root.querySelector<HTMLTextAreaElement>("[data-cf-rich-text-editor-source]");
  const control = source?.parentElement;
  if (!source || !control) {
    throw new Error("Rich text editor root is missing a [data-cf-rich-text-editor-source] textarea");
  }

  const document = root.ownerDocument;
  const labels = resolveRichTextEditorLabels(options.labels);
  const codec = createMarkdownCodec(options);
  const { schema } = codec;
  const customButtons = new Map(customToolbarButtons(options.toolbar).map((button) => [button.id, button]));
  const listeners = new AbortController();
  const listen = { signal: listeners.signal };
  const uploads = new AbortController();
  const restore: (() => void)[] = [];
  const baseId = source.id || `cf-rich-text-editor-${(idCounter += 1)}`;
  let destroyed = false;

  const setAttribute = (element: Element, name: string, value: string | null) => {
    if (value === null) element.removeAttribute(name);
    else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  };
  /** Changes an attribute until destroy() puts the first value back. */
  const borrowAttribute = (element: Element, name: string, value: string) => {
    const original = element.getAttribute(name);
    restore.push(() => setAttribute(element, name, original));
    setAttribute(element, name, value);
  };
  const createElement = (className: string, parent: Element): HTMLElement => {
    const element = document.createElement("div");
    element.className = className;
    parent.append(element);
    restore.push(() => element.remove());
    return element;
  };

  // Value
  const parse = (markdown: string) => withTrailingParagraph(codec.parse(markdown));
  let sourceText = source.value;
  let sourceDocument = parse(sourceText);
  let pendingValue: string | null = null;

  const valueOf = (value: ProseMirrorNode) =>
    value.eq(sourceDocument) ? sourceText : codec.serialize(value);
  let currentValue = sourceText;

  const emitChange = () => {
    options.onValueChange?.(currentValue);
    if (!destroyed) source.dispatchEvent(new Event("input", { bubbles: true }));
  };

  // Elements
  const viewport = createElement("cf-rich-text-editor__viewport", control);
  const anchor = document.createElement("span");
  anchor.className = "cf-rich-text-editor__anchor";
  const footer = createElement("cf-rich-text-editor__footer", root);
  const status = document.createElement("span");
  status.className = "cf-rich-text-editor__status";
  status.setAttribute("role", "status");
  const problem = document.createElement("span");
  problem.className = "cf-field__error";
  problem.id = `${baseId}-problem`;
  problem.setAttribute("role", "alert");
  const help = document.createElement("span");
  help.className = "cf-visually-hidden";
  help.id = `${baseId}-help`;
  help.textContent = labels.help;
  footer.append(problem, status, help);
  let counter: HTMLElement | null = null;
  const capturesTab = Boolean(schema.nodes.list_item ?? schema.nodes.table);

  const isDisabled = () => source.matches(":disabled");
  const isEditable = () => !isDisabled() && !source.readOnly;
  /** The textarea has the attribute only if the page put it there. */
  const isInvalid = () => source.getAttribute("aria-invalid") === "true";
  const limit = () => (source.maxLength >= 0 ? source.maxLength : null);

  const viewAttributes = (): Record<string, string> => {
    const describedBy = [
      source.getAttribute("aria-describedby"),
      problem.textContent ? problem.id : null,
      counter && limit() !== null ? counter.id : null,
      capturesTab && isEditable() ? help.id : null,
    ].filter(Boolean);
    const labelledBy =
      source.getAttribute("aria-labelledby") ??
      Array.from(source.labels ?? [], (label) => (label.id ||= `${baseId}-label`))[0];
    const label = source.getAttribute("aria-label");
    return {
      id: `${baseId}-content`,
      class: "cf-rich-text-editor__content cf-prose",
      role: "textbox",
      "aria-multiline": "true",
      ...(labelledBy ? { "aria-labelledby": labelledBy } : label ? { "aria-label": label } : {}),
      ...(describedBy.length > 0 ? { "aria-describedby": describedBy.join(" ") } : {}),
      ...(isInvalid() || problem.textContent ? { "aria-invalid": "true" } : {}),
      ...(source.required ? { "aria-required": "true" } : {}),
      ...(source.placeholder ? { "aria-placeholder": source.placeholder } : {}),
      ...(isDisabled()
        ? { "aria-disabled": "true" }
        : source.readOnly
          ? { "aria-readonly": "true", tabindex: "0" }
          : {}),
      ...(source.lang ? { lang: source.lang } : {}),
      ...(source.dir ? { dir: source.dir } : {}),
      spellcheck: String(source.spellcheck),
    };
  };

  // Validation
  let ownsCustomValidity = false;
  const updateValidity = () => {
    const max = limit();
    const tooLong = max !== null && source.value.length > max;
    if (tooLong || ownsCustomValidity) {
      source.setCustomValidity(tooLong ? fillLabel(labels.tooLong, { max }) : "");
      ownsCustomValidity = tooLong;
    }
    if (problem.textContent && (!source.willValidate || source.validity.valid)) problem.textContent = "";
    counter = root.querySelector("[data-cf-rich-text-editor-counter]");
    if (max !== null) {
      if (!counter) {
        const created = document.createElement("span");
        restore.push(() => created.remove());
        counter = created;
        counter.className = "cf-rich-text-editor__counter";
        counter.setAttribute("data-cf-rich-text-editor-counter", "");
        footer.before(counter);
      }
      counter.id ||= `${baseId}-counter`;
      counter.textContent = fillLabel(labels.counter, { count: source.value.length, max });
      counter.toggleAttribute("data-over-limit", tooLong);
    }
  };

  // Files
  const uploadFiles = (files: readonly File[], start: number) => {
    const upload = options.onImageUpload;
    if (!upload) return;
    const position = imagePosition(view.state.doc, start);
    for (const file of files) {
      const id = {};
      const name = file.name;
      view.dispatch(addUploadOverlay(view.state, id, position, name));
      status.removeAttribute("data-error");
      status.textContent = fillLabel(labels.uploading, { name });
      root.setAttribute("aria-busy", "true");
      const finish = (result: { src: string; alt?: string } | null) => {
        if (destroyed) return;
        const target = overlayPosition(view.state, id);
        view.dispatch(removeOverlay(view.state, id));
        // The images keep the order of the files, also if a later upload ends first.
        const waiting = pendingUploads.slice(0, pendingUploads.indexOf(id));
        pendingUploads = pendingUploads.filter((pending) => pending !== id);
        if (pendingUploads.length === 0) root.removeAttribute("aria-busy");
        const image =
          result && isSafeImageUrl(result.src)
            ? schema.nodes.image?.create({ src: result.src, alt: result.alt ?? "" })
            : undefined;
        if (image) {
          if (pendingUploads.length === 0 && !status.hasAttribute("data-error")) status.textContent = "";
          // The placeholder is gone if the user deleted the text around it.
          if (target !== null) view.dispatch(insertUpload(view.state, target, image, waiting));
        } else {
          status.textContent = fillLabel(labels.uploadError, { name });
          status.setAttribute("data-error", "");
        }
      };
      pendingUploads.push(id);
      new Promise<Awaited<ReturnType<typeof upload>>>((resolve) => {
        resolve(upload(file, { signal: uploads.signal }));
      }).then(
        (result) => finish(typeof result === "string" ? { src: result } : result),
        () => finish(null),
      );
    }
  };
  let pendingUploads: object[] = [];
  const imagesOf = (files: FileList | undefined) =>
    schema.nodes.image && options.onImageUpload
      ? Array.from(files ?? []).filter((file) => file.type.startsWith("image/"))
      : [];

  // Editor
  const execute = (
    name: RichTextEditorCommand,
    commandOptions: RichTextEditorCommandOptions = {},
  ): boolean => {
    if (destroyed || !isEditable()) return false;
    const command = resolveCommand(schema, name, commandOptions, codec.linkProtocols);
    if (!command) return false;
    if (name === "link" && commandOptions.href === undefined) return command(view.state) && openLinkForm();
    if (name === "image" && commandOptions.src === undefined) return command(view.state) && openImageForm();
    return command(view.state, view.dispatch, view);
  };

  const state = EditorState.create({
    doc: sourceDocument,
    plugins: [
      keymap(
        Object.fromEntries(
          Array.from(customButtons.values(), (button) => [
            button.shortcut ? toKeyName(button.shortcut) : "",
            () => {
              runCustom(button.id);
              return true;
            },
          ]).filter(([key]) => key),
        ),
      ),
      createInputRules(codec),
      ...createKeys({ codec, execute, focusToolbar: () => focusToolbar() }),
      history(),
      dropCursor({ class: "cf-rich-text-editor__drop", color: false, width: 2 }),
      gapCursor(),
      ...(schema.nodes.table ? [tableEditing()] : []),
      createStructure(schema),
      createPlaceholder(() => source.placeholder),
      createOverlay(),
    ],
  });

  const dispatch = (transaction: Transaction) => {
    view.updateState(view.state.apply(transaction));
    if (transaction.docChanged) {
      const value = valueOf(view.state.doc);
      if (value !== currentValue) {
        currentValue = value;
        source.value = value;
        updateValidity();
        refreshView();
        emitChange();
      }
    }
    if (!destroyed) updateToolbar();
  };

  const view: EditorView = new EditorView(
    { mount: createElement("", viewport) },
    {
      state,
      editable: isEditable,
      attributes: viewAttributes,
      dispatchTransaction: dispatch,
      nodeViews: schema.nodes.list_item
        ? {
            list_item: (node, currentView, getPos) => {
              if (node.attrs.checked === null) {
                const item = document.createElement("li");
                return {
                  dom: item,
                  contentDOM: item,
                  update: (next) => next.type === node.type && next.attrs.checked === null,
                };
              }
              return new TaskItemView(node, document, labels.task, currentView.editable, (checked) => {
                const position = getPos();
                if (position === undefined) return;
                const attributes = currentView.state.doc.nodeAt(position)?.attrs;
                currentView.dispatch(
                  currentView.state.tr.setNodeMarkup(position, null, { ...attributes, checked }),
                );
              });
            },
          }
        : {},
      handleDOMEvents: {
        beforeinput(currentView, event) {
          // ProseMirror lets Android browsers handle Enter, and they break an empty item of a nested list.
          const { empty, $from } = currentView.state.selection;
          if (event.inputType !== "insertParagraph" || currentView.composing) return false;
          if (!empty || !$from.parent.isTextblock || $from.parent.content.size > 0) return false;
          event.preventDefault();
          const enter = new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 });
          currentView.someProp("handleKeyDown", (handle) => handle(currentView, enter));
          return true;
        },
      },
      clipboardTextParser(text, $context, plain) {
        if (options.pasteMarkdown === false || plain || $context.parent.type.spec.code) {
          // An empty result makes ProseMirror read the text itself.
          return undefined as never;
        }
        return parsePastedText(codec, text);
      },
      handlePaste(currentView, event, slice) {
        const files = imagesOf(event.clipboardData?.files);
        // Office applications add a picture of the copied text. The text is more useful.
        if (files.length > 0 && !event.clipboardData?.getData("text/plain")) {
          uploadFiles(files, currentView.state.selection.from);
          return true;
        }
        const text = event.clipboardData?.getData("text/plain").trim() ?? "";
        if (schema.marks.link && !currentView.state.selection.empty && /^https?:\/\/\S+$/u.test(text)) {
          return execute("link", { href: text });
        }
        const inline = isTableSlice(slice) ? null : flattenForCell(currentView.state, slice);
        if (!inline) return false;
        currentView.dispatch(currentView.state.tr.replaceSelection(inline).scrollIntoView());
        return true;
      },
      handleDrop(currentView, event) {
        if (!event.dataTransfer?.files.length) return false;
        // The browser would open the file.
        event.preventDefault();
        const files = imagesOf(event.dataTransfer.files);
        const position = currentView.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        if (files.length > 0) uploadFiles(files, position ?? currentView.state.selection.from);
        return true;
      },
      handleClick(_view, _position, event) {
        if (!isEditable() || !(event.ctrlKey || event.metaKey)) return false;
        const link = (event.target as Element | null)?.closest?.("a[href]");
        if (!link) return false;
        document.defaultView?.open((link as HTMLAnchorElement).href, "_blank", "noopener");
        return true;
      },
    },
  );
  restore.push(() => view.destroy());
  viewport.append(anchor);

  // Forms
  const form = createEditorForm(viewport, anchor, {
    onClose: () => {
      if (!destroyed) view.dispatch(removeOverlay(view.state, formSelection));
    },
    onSubmit: () => {
      if (!destroyed) view.focus();
    },
  });
  const formSelection = {};
  const showForm = (fields: Parameters<typeof form.open>[0]) => {
    const { from, empty } = view.state.selection;
    const box = viewport.getBoundingClientRect();
    try {
      const start = view.coordsAtPos(from);
      anchor.style.setProperty("left", `${start.left - box.left + viewport.scrollLeft}px`);
      anchor.style.setProperty("top", `${start.top - box.top + viewport.scrollTop}px`);
      anchor.style.setProperty("height", `${start.bottom - start.top}px`);
    } catch {
      // Without layout, the form opens at the start of the text.
    }
    form.open(fields);
    if (!empty) view.dispatch(addSelectionOverlay(view.state, formSelection));
    return true;
  };

  const openLinkForm = () => {
    const type = schema.marks.link;
    if (!type) return false;
    const range = linkRange(view.state, type);
    return showForm({
      id: `${baseId}-link`,
      title: labels.link,
      fields: [{ name: "url", label: labels.url, value: range?.href ?? "" }],
      actions: [
        {
          label: labels.apply,
          primary: true,
          run: ({ url = "" }, showError) => {
            if (!url && range) return execute("link", { href: "" });
            if (completeLinkUrl(url, codec.linkProtocols) !== null) return execute("link", { href: url });
            showError(labels.invalidUrl);
            return false;
          },
        },
        ...(range
          ? [
              { label: labels.remove, run: () => execute("link", { href: "" }) },
              {
                label: labels.open,
                run: () => {
                  document.defaultView?.open(range.href, "_blank", "noopener");
                  return true;
                },
              },
            ]
          : []),
      ],
    });
  };

  const openImageForm = () => {
    const { selection } = view.state;
    const node = "node" in selection ? (selection.node as ProseMirrorNode) : null;
    const image = node?.type === schema.nodes.image ? node : null;
    return showForm({
      id: `${baseId}-image`,
      title: labels.image,
      fields: [
        { name: "url", label: labels.url, value: (image?.attrs.src as string | undefined) ?? "" },
        { name: "alt", label: labels.imageAlt, value: (image?.attrs.alt as string | undefined) ?? "" },
      ],
      actions: [
        {
          label: labels.apply,
          primary: true,
          run: ({ url = "", alt = "" }, showError) => {
            if (isSafeImageUrl(url)) return execute("image", { src: url, alt });
            showError(labels.invalidUrl);
            return false;
          },
        },
        ...(options.onImageUpload
          ? [
              {
                label: labels.upload,
                run: () => {
                  const input = document.createElement("input");
                  input.type = "file";
                  input.accept = "image/*";
                  input.multiple = true;
                  input.addEventListener("change", () => {
                    if (!destroyed)
                      uploadFiles(imagesOf(input.files ?? undefined), view.state.selection.from);
                  });
                  input.click();
                  return true;
                },
              },
            ]
          : []),
      ],
    });
  };

  // Toolbar
  let toolbar = root.querySelector<HTMLElement>("[data-cf-rich-text-editor-toolbar]");
  if (!toolbar && options.toolbar !== false) {
    const groups = resolveRichTextEditorToolbar(options);
    if (groups.length > 0) {
      const created = createToolbar(document, groups, labels.toolbar);
      control.prepend(created);
      restore.push(() => created.remove());
      toolbar = created;
    }
  }
  const buttons = Array.from(
    toolbar?.querySelectorAll<HTMLButtonElement>("[data-cf-rich-text-editor-item]") ?? [],
  );
  const itemOf = (button: Element) => button.getAttribute("data-cf-rich-text-editor-item") ?? "";
  const menus: { button: HTMLButtonElement; controller: MenuController; sync: () => void }[] = [];
  let currentButton = buttons[0] ?? null;

  const setCurrentButton = (button: HTMLButtonElement) => {
    currentButton = button;
    for (const candidate of buttons) candidate.tabIndex = candidate === button ? 0 : -1;
  };
  const focusToolbar = () => {
    if (!currentButton) return false;
    currentButton.focus();
    return true;
  };
  const runCustom = (id: string) => {
    const button = customButtons.get(id);
    if (!button || !isEditable() || button.isEnabled?.(controller) === false) return;
    button.run(controller);
    updateToolbar();
  };

  const createMenu = (button: HTMLButtonElement, entries: readonly MenuEntry[], choice: boolean) => {
    const menu = document.createElement("div");
    menu.className = "cf-menu";
    menu.id = `${baseId}-${itemOf(button)}-menu`;
    menu.dataset.size = "sm";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", labels[choice ? "heading" : "table"]);
    const items = entries.map((entry) => {
      const item = document.createElement("button");
      item.type = "button";
      item.setAttribute("role", choice ? "menuitemradio" : "menuitem");
      item.textContent = entry.label;
      item.addEventListener("click", (event) => {
        // The checked style stays when the user selects it again. The command would remove it.
        if (!choice || !isActive(view.state, entry.command, entry.options))
          execute(entry.command, entry.options);
        // The menu returns focus to the button. A pointer continues in the text.
        if (event.detail > 0) setTimeout(() => !destroyed && view.focus());
      });
      menu.append(item);
      return { entry, item };
    });
    root.append(menu);
    const sync = () => {
      for (const { entry, item } of items) {
        if (choice)
          item.setAttribute("aria-checked", String(isActive(view.state, entry.command, entry.options)));
        else item.hidden = !controller.canExecute(entry.command);
      }
    };
    const menuController = createMenuController(menu, { trigger: button });
    menus.push({ button, controller: menuController, sync });
    restore.push(() => {
      menuController.destroy();
      menu.remove();
    });
  };

  const updateToolbar = () => {
    const disabled = !isEditable();
    for (const button of buttons) {
      const id = itemOf(button);
      const custom = customButtons.get(id);
      const command = id as RichTextEditorCommand;
      button.disabled = disabled;
      if (disabled) {
        button.removeAttribute("aria-disabled");
      } else {
        const enabled = custom
          ? custom.isEnabled?.(controller) !== false
          : command === "table"
            ? controller.canExecute("table") || isActive(view.state, "table")
            : command === "heading"
              ? headingEntries.some(({ command: name, options: given }) =>
                  controller.canExecute(name, given),
                ) || isActive(view.state, "heading")
              : controller.canExecute(command);
        // Focus stays on a button that is not available now.
        setAttribute(button, "aria-disabled", enabled ? null : "true");
      }
      if (button.hasAttribute("aria-pressed")) {
        const pressed = custom ? custom.isActive?.(controller) === true : isActive(view.state, command);
        setAttribute(button, "aria-pressed", String(pressed));
      }
      if (command === "heading") {
        const current = headingEntries.find((entry) => isActive(view.state, entry.command, entry.options));
        const text = current?.label ?? labels.paragraph;
        const target = button.querySelector("span:not(.cf-icon)");
        if (target && target.textContent !== text) target.textContent = text;
        const name = `${labels.heading}: ${text}`;
        setAttribute(button, "aria-label", name);
        setAttribute(button, "title", name);
      }
    }
    for (const menu of menus) menu.sync();
  };

  const headingEntries: MenuEntry[] = [
    { command: "paragraph", label: labels.paragraph },
    ...codec.headingLevels.map((level) => ({
      command: "heading" as const,
      options: { level },
      label: fillLabel(labels.headingLevel, { level }),
    })),
  ];
  const tableEntries = (
    [
      ["table", "insertTable"],
      ["add-row-before", "addRowBefore"],
      ["add-row-after", "addRowAfter"],
      ["add-column-before", "addColumnBefore"],
      ["add-column-after", "addColumnAfter"],
      ["delete-row", "deleteRow"],
      ["delete-column", "deleteColumn"],
      ["delete-table", "deleteTable"],
    ] satisfies [RichTextEditorCommand, keyof RichTextEditorLabels][]
  ).map(([command, label]) => ({ command, label: labels[label] }));

  const syncDisabled = () => {
    if (destroyed) return;
    updateValidity();
    refreshView();
    for (const checkbox of view.dom.querySelectorAll<HTMLInputElement>("input.cf-checkbox")) {
      checkbox.disabled = !isEditable();
    }
    if (!isEditable()) form.close();
    updateToolbar();
  };
  function refreshView() {
    view.setProps({});
  }

  const controller: RichTextEditorController = {
    view,
    getValue: () => currentValue,
    getHTML: () => {
      const last = view.state.doc.lastChild;
      const trailing =
        view.state.doc.childCount > 1 && last?.type.name === "paragraph" && last.childCount === 0;
      const content = view.state.doc.content;
      return codec.toHTML(
        trailing ? view.state.doc.copy(content.cut(0, content.size - 2)) : view.state.doc,
        document,
      );
    },
    setValue(markdown) {
      if (destroyed) return;
      pendingValue = null;
      if (markdown === currentValue) return;
      if (view.composing) {
        // A change during composition would break the input method. Apply it when the composition ends.
        pendingValue = markdown;
        return;
      }
      const next = parse(markdown);
      sourceText = markdown;
      sourceDocument = next;
      currentValue = markdown;
      source.value = markdown;
      const tr = replaceDocument(view.state, next);
      if (tr.docChanged) view.updateState(view.state.apply(tr.setMeta("addToHistory", false)));
      // Structure plugins can add to the document.
      sourceDocument = view.state.doc;
      updateValidity();
      refreshView();
      updateToolbar();
    },
    insert(markdown) {
      if (destroyed || !isEditable()) return;
      const slice = sliceOf(codec.parse(markdown));
      view.dispatch(
        view.state.tr.replaceSelection(flattenForCell(view.state, slice) ?? slice).scrollIntoView(),
      );
    },
    focus(position) {
      if (destroyed) return;
      if (position) {
        const { doc, tr } = view.state;
        view.dispatch(tr.setSelection(position === "start" ? Selection.atStart(doc) : Selection.atEnd(doc)));
      }
      view.focus();
    },
    execute,
    canExecute: (name, commandOptions) =>
      !destroyed &&
      isEditable() &&
      (resolveCommand(schema, name, commandOptions, codec.linkProtocols)?.(view.state, undefined, view) ??
        false),
    isActive: (name, commandOptions) => isActive(view.state, name, commandOptions),
    refresh: syncDisabled,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      uploads.abort();
      listeners.abort();
      observer.disconnect();
      form.destroy();
      if (ownsCustomValidity) source.setCustomValidity("");
      if (pendingUploads.length > 0) root.removeAttribute("aria-busy");
      for (const undo of restore.reverse()) undo();
    },
  };

  // Field
  borrowAttribute(root, "data-state", "ready");
  borrowAttribute(source, "tabindex", "-1");
  borrowAttribute(source, "aria-hidden", "true");

  if (toolbar) {
    const apple = isApplePlatform();
    borrowAttribute(toolbar, "aria-controls", view.dom.id);
    for (const button of buttons) {
      const id = itemOf(button);
      for (const name of ["aria-disabled", "aria-pressed", "aria-label", "title", "tabindex", "disabled"]) {
        const original = button.getAttribute(name);
        restore.push(() => setAttribute(button, name, original));
      }
      const shortcut = customButtons.get(id)?.shortcut ?? SHORTCUTS[id as RichTextEditorCommand];
      if (shortcut) {
        button.title = `${button.getAttribute("aria-label") ?? ""} (${formatShortcut(shortcut, apple)})`;
        borrowAttribute(button, "aria-keyshortcuts", getAriaKeyShortcuts(shortcut));
      }
      if (id === "heading") {
        const text = button.querySelector("span:not(.cf-icon)");
        const original = text?.textContent ?? "";
        restore.push(() => {
          if (text) text.textContent = original;
        });
        createMenu(button, headingEntries, true);
      } else if (id === "table") {
        createMenu(button, tableEntries, false);
      }
    }
    if (currentButton) setCurrentButton(currentButton);

    // The selection stays in the text while the user presses a button.
    toolbar.addEventListener("mousedown", (event) => event.preventDefault(), listen);
    toolbar.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>(
          "[data-cf-rich-text-editor-item]",
        );
        if (!button || !buttons.includes(button)) return;
        setCurrentButton(button);
        const id = itemOf(button);
        if (button.getAttribute("aria-disabled") === "true") {
          // Menu buttons have their own listener.
          event.stopImmediatePropagation();
          return;
        }
        if (id === "heading" || id === "table") return;
        // A pointer returns to the text. With the keyboard, focus stays in the toolbar.
        if (event.detail > 0 && !view.hasFocus()) view.focus();
        if (customButtons.has(id)) runCustom(id);
        else execute(id as RichTextEditorCommand);
      },
      { capture: true, signal: listeners.signal },
    );
    toolbar.addEventListener(
      "keydown",
      (event) => {
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        if (index < 0 || event.defaultPrevented) return;
        const rtl = document.defaultView?.getComputedStyle(root).direction === "rtl";
        const steps: Record<string, number> = {
          ArrowRight: index + (rtl ? -1 : 1),
          ArrowLeft: index + (rtl ? 1 : -1),
          Home: 0,
          End: buttons.length - 1,
        };
        if (event.key === "Escape" && !menus.some((menu) => menu.controller.isOpen())) {
          event.preventDefault();
          view.focus();
          return;
        }
        const next = steps[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const button = buttons[(next + buttons.length) % buttons.length];
        if (!button) return;
        setCurrentButton(button);
        button.focus();
      },
      listen,
    );
    toolbar.addEventListener(
      "focusin",
      (event) => {
        const button = event.target as HTMLButtonElement;
        if (buttons.includes(button)) setCurrentButton(button);
      },
      listen,
    );
  }

  // The label and native validation move focus to the textarea.
  source.addEventListener(
    "focus",
    () => {
      if (!source.validity.valid) {
        // Browsers show no validation bubble for a blank message. The field shows the message itself.
        const message = source.validity.customError ? source.validationMessage : "";
        source.setCustomValidity(" ");
        setTimeout(() => source.setCustomValidity(message));
      }
      view.focus();
    },
    listen,
  );
  source.addEventListener(
    "invalid",
    () => {
      if (isInvalid()) return;
      problem.textContent = source.validationMessage;
      refreshView();
    },
    listen,
  );
  for (const type of ["input", "change", "beforeinput"]) {
    // The page gets the input event of the textarea, which has the value.
    viewport.addEventListener(type, (event) => event.stopPropagation(), listen);
  }
  view.dom.addEventListener(
    "blur",
    () => {
      if (source.value === valueAtFocus) return;
      valueAtFocus = source.value;
      source.dispatchEvent(new Event("change", { bubbles: true }));
    },
    listen,
  );
  let valueAtFocus = source.value;
  view.dom.addEventListener("focus", () => (valueAtFocus = source.value), listen);
  view.dom.addEventListener(
    "compositionend",
    () => {
      const apply = () => {
        if (pendingValue === null || destroyed) return;
        if (view.composing) setTimeout(apply, 50);
        else controller.setValue(pendingValue);
      };
      setTimeout(apply, 50);
    },
    listen,
  );
  viewport.addEventListener(
    "mousedown",
    (event) => {
      if (event.target !== viewport || !isEditable()) return;
      event.preventDefault();
      controller.focus("end");
    },
    listen,
  );
  document.addEventListener(
    "reset",
    (event) => {
      if (event.target !== source.form) return;
      setTimeout(() => {
        if (destroyed || event.defaultPrevented) return;
        const { value } = source;
        problem.textContent = "";
        if (value === currentValue) return refreshView();
        controller.setValue(value);
        options.onValueChange?.(value);
      });
    },
    { capture: true, signal: listeners.signal },
  );

  const observer = new MutationObserver(syncDisabled);
  observer.observe(source, {
    attributeFilter: [
      "aria-describedby",
      "aria-invalid",
      "aria-label",
      "aria-labelledby",
      "disabled",
      "maxlength",
      "placeholder",
      "readonly",
      "required",
    ],
  });
  for (let fieldset = root.closest("fieldset"); fieldset;) {
    observer.observe(fieldset, { attributeFilter: ["disabled"] });
    fieldset = fieldset.parentElement?.closest("fieldset") ?? null;
  }
  syncDisabled();
  return controller;
}

/** Changes only the part of the document that differs, so that the cursor and the undo steps stay valid. */
function replaceDocument(state: EditorState, next: ProseMirrorNode): Transaction {
  const { doc, tr } = state;
  const start = doc.content.findDiffStart(next.content);
  if (start === null) return tr;
  const end = doc.content.findDiffEnd(next.content);
  if (end) {
    const overlap = Math.max(0, start - Math.min(end.a, end.b));
    try {
      tr.replace(start, end.a + overlap, next.slice(start, end.b + overlap));
      if (tr.doc.eq(next)) return tr;
    } catch {
      // The changed part does not fit alone. Replace the document.
    }
  }
  return state.tr.replaceWith(0, doc.content.size, next.content);
}
