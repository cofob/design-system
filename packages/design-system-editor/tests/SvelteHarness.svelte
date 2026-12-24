<script lang="ts">
  import { untrack } from "svelte";
  import type { RichTextEditorController, RichTextEditorToolbar, RichTextFormat } from "../src/index.js";
  import { RichTextEditor } from "../src/svelte/index.js";

  interface Props {
    initial?: string;
    /** Rejects every change that contains this text. */
    reject?: string;
    onValueChange?: (value: string) => void;
    onRun?: () => void;
  }

  let { initial = "", reject, onValueChange, onRun }: Props = $props();
  let value = $state(untrack(() => initial));
  let editor = $state.raw<RichTextEditorController>();
  let error = $state<string>();
  let formats = $state<RichTextFormat[]>();
  let renders = $state(0);

  const toolbar = $derived<RichTextEditorToolbar>([
    ["bold", "italic"],
    [{ id: "x", label: `X`, run: () => (renders >= 0 ? onRun?.() : undefined) }],
  ]);

  export const getEditor = () => editor;
  export const getValue = () => value;
  export const setValue = (next: string) => (value = next);
  export const setError = (next: string) => (error = next);
  export const setFormats = (next: RichTextFormat[]) => (formats = next);
  export const rerender = () => (renders += 1);
</script>

<RichTextEditor
  label="Text"
  class="own"
  data-own="a"
  {toolbar}
  {...error ? { error } : {}}
  {...formats ? { formats } : {}}
  onValueChange={(next) => onValueChange?.(next)}
  bind:editor
  bind:value={
    () => value,
    (next) => {
      if (!reject || !next.includes(reject)) value = next;
    }
  }
/>
