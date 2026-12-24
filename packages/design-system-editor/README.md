# @cofob/design-system-editor

Rich text editor for HTML, React, and Svelte 5.20 or later. It is a form field: it reads Markdown, shows formatted text, and submits
Markdown. It uses the components of the cofob design system.

## Install

```sh
npm install @cofob/design-system-css @cofob/design-system-editor
```

Import the styles in this order:

```js
import "@cofob/design-system-css/index.css";
import "@cofob/design-system-editor/styles.css";
```

## HTML

The textarea is the form field. It works without JavaScript, and its attributes set the state of the editor: `name`,
`required`, `disabled`, `readonly`, `placeholder`, `maxlength`, and the `aria-*` attributes.

```html
<div class="cf-field cf-rich-text-editor" data-cf-rich-text-editor>
  <label class="cf-field__label" for="note">Note</label>
  <div class="cf-rich-text-editor__control">
    <textarea
      class="cf-rich-text-editor__source"
      id="note"
      name="note"
      data-cf-rich-text-editor-source
    ></textarea>
  </div>
</div>

<script type="module">
  import { createRichTextEditorController } from "@cofob/design-system-editor";

  const editor = createRichTextEditorController(document.querySelector("[data-cf-rich-text-editor]"), {
    onValueChange: (markdown) => console.log(markdown),
  });
</script>
```

`data-size` on the root is `sm`, `md`, or `lg`. `--cf-rich-text-editor-min-height` and
`--cf-rich-text-editor-max-height` set the height.

## React

```tsx
import { useState } from "react";
import { RichTextEditor } from "@cofob/design-system-editor/react";

export function Note() {
  const [value, setValue] = useState("");
  return <RichTextEditor label="Note" name="note" value={value} onValueChange={setValue} />;
}
```

## Svelte

```svelte
<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";

  let value = $state("");
</script>

<RichTextEditor label="Note" name="note" bind:value />
```

## Options

The options have the same names everywhere. All are optional.

| Option          | Default                  | Effect                                                                  |
| --------------- | ------------------------ | ----------------------------------------------------------------------- |
| `formats`       | all                      | Allowed formats in the toolbar, shortcuts, values, and pasted content.  |
| `headingLevels` | `[1, 2, 3]`              | Allowed heading levels. Other levels change to the nearest one.         |
| `linkProtocols` | http, https, mailto, tel | Allowed protocols of links.                                             |
| `toolbar`       | all formats              | Items in order. A nested array is a group. `false` removes the toolbar. |
| `labels`        | English                  | Texts for translation.                                                  |
| `pasteMarkdown` | `true`                   | Converts pasted plain text from Markdown.                               |
| `onValueChange` |                          | Gets the Markdown after each change by the user or by a command.        |
| `onImageUpload` | images need a URL        | Uploads a pasted, dropped, or selected image file and returns its URL.  |

Formats: `heading`, `bold`, `italic`, `strikethrough`, `code`, `link`, `bullet-list`, `ordered-list`, `task-list`,
`quote`, `code-block`, `table`, `image`, and `separator`.

React and Svelte also have `label`, `error`, `size`, `minHeight`, `maxHeight`, `onReady`, and the attributes of the
field. The help text is `hint` in React and `description` in Svelte. Svelte can bind the controller with `bind:editor`.

A change of `formats`, `headingLevels`, `toolbar`, or `labels` creates a new editor. It keeps the text, but not the undo
steps. Define custom buttons outside of the component.

### Custom button

```js
const insertDate = {
  id: "insert-date",
  label: "Insert date",
  shortcut: "mod+shift+d",
  run: (editor) => editor.insert(new Date().toISOString().slice(0, 10)),
};

createRichTextEditorController(root, { toolbar: [["bold", "italic"], [insertDate]] });
```

`icon` accepts an icon of the `lucide` package. `isActive` makes the button a toggle, and `isEnabled` turns it off.

### Image upload

```js
async function onImageUpload(file, { signal }) {
  const response = await fetch("/images", { method: "POST", body: file, signal });
  if (!response.ok) throw new Error("Upload failed");
  return { src: await response.text(), alt: "" };
}
```

The editor shows the upload, and an error if the promise rejects. The signal stops when the editor is removed.

## Controller

| Method                                     | Effect                                                        |
| ------------------------------------------ | ------------------------------------------------------------- |
| `getValue()`, `getHTML()`                  | Return the Markdown or safe HTML.                             |
| `setValue(markdown)`                       | Replaces the text. It is not an undo step.                    |
| `insert(markdown)`                         | Inserts at the selection.                                     |
| `focus(position?)`                         | Moves focus to the text, to its `"start"`, or to its `"end"`. |
| `execute(command, options?)`               | Runs a command, such as `execute("heading", { level: 2 })`.   |
| `canExecute(command)`, `isActive(command)` | Return the state of a command at the selection.               |
| `refresh()`                                | Reads the attributes of the field again.                      |
| `destroy()`                                | Removes the editor and shows the textarea.                    |
| `view`                                     | The ProseMirror view.                                         |

Commands are the formats, `paragraph`, `undo`, `redo`, and the table commands, such as `add-row-after`.

## Keyboard

`Mod` is Command on Apple devices and Ctrl on others.

| Key                             | Effect                                            |
| ------------------------------- | ------------------------------------------------- |
| `Mod+B`, `Mod+I`, `Mod+E`       | Bold, italic, code                                |
| `Mod+Shift+X`                   | Strikethrough                                     |
| `Mod+K`                         | Link                                              |
| `Mod+Alt+0`, `Mod+Alt+1` to `6` | Text, heading                                     |
| `Mod+Shift+7`, `8`, `9`         | Numbered, bulleted, task list                     |
| `Mod+Shift+B`, `Mod+Alt+C`      | Quote, code block                                 |
| `Mod+Enter`                     | Checks a task (not on Android)                    |
| `Mod+Z`, `Mod+Shift+Z`          | Undo, redo                                        |
| `Tab`, `Shift+Tab`              | Indents a list item, or moves between table cells |
| `Escape`, then `Tab`            | Leaves the editor from a list or a table          |
| `Alt+F10`                       | Moves focus to the toolbar. `Escape` returns.     |

Markdown syntax also works while typing, such as `## `, `- `, `[ ] `, `> `, and `**bold**`.

## Markdown

It supports CommonMark and the GitHub extensions for strikethrough, task lists, and tables.

- A text that the user did not edit keeps its source. After an edit, the whole text gets one style: `-` for lists, `**`
  for bold, and `#` for headings.
- Footnotes, comments such as `[//]: # (text)`, and link definitions that no link uses stay in the text. The editor shows
  their source. The user can delete them, but not edit them. `formats` and `linkProtocols` do not apply to them.
- Empty paragraphs are not kept, because Markdown does not have them.
- Markdown cannot write all bold, italic, and strikethrough text. If the format ends after a punctuation mark and a letter
  follows directly, the Markdown gets a space there. Formats that overlap inside a word can become asterisks.
- HTML in the source is text.
- Links allow `http`, `https`, `mailto`, `tel`, and relative URLs. Images allow `http`, `https`, `blob`, image `data`,
  and relative URLs.
- `maxLength` counts the characters of the Markdown.

## License

See [LICENSE](LICENSE).
