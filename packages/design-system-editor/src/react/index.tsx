"use client";

import {
  createElement,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
  type Ref,
} from "react";
import type { Size } from "@cofob/design-system-css";

import {
  createRichTextEditorController,
  resolveRichTextEditorLabels,
  resolveRichTextEditorToolbar,
  type RichTextEditorController,
  type RichTextEditorIcon,
  type RichTextEditorLabels,
  type RichTextEditorToolbar,
  type RichTextFormat,
  type RichTextHeadingLevel,
  type RichTextImageUpload,
} from "../index.js";
import { cx, structureOf, withLatestCallbacks } from "../internal.js";
import { fillLabel } from "../labels.js";
import { chevronIcon } from "../toolbar.js";
import type { RichTextEditorOptions } from "../types.js";
import type { DensityProps } from "@cofob/design-system-css";

function setRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as MutableRefObject<T | null>).current = value;
}

// React 18 warns about layout effects on the server.
const useClientLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

function Icon({ icon }: { icon: RichTextEditorIcon }) {
  return (
    <span className="cf-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon.map(([name, attributes], index) => createElement(name, { ...attributes, key: index }))}
      </svg>
    </span>
  );
}

export interface RichTextEditorProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "placeholder">, DensityProps {
  /** Markdown. */
  value?: string;
  /** Initial Markdown if the component keeps its own state. A form reset returns to it. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  size?: Size;
  /** ID of the text field. */
  id?: string;
  /** Name of the form field. The form submits the Markdown. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  /** Maximum length of the Markdown. It shows a counter. */
  maxLength?: number;
  minHeight?: string;
  maxHeight?: string;
  formats?: readonly RichTextFormat[];
  headingLevels?: readonly RichTextHeadingLevel[];
  linkProtocols?: readonly string[];
  toolbar?: RichTextEditorToolbar | false;
  labels?: Partial<RichTextEditorLabels>;
  pasteMarkdown?: boolean;
  onImageUpload?: RichTextImageUpload;
  /** Called with the controller when the editor is on the page. */
  onReady?: (editor: RichTextEditorController) => void;
}

/** Markdown editor with formatted text. The server renders a textarea that works without JavaScript. */
export const RichTextEditor = forwardRef<HTMLDivElement, RichTextEditorProps>(function RichTextEditor(
  {
    value,
    defaultValue = "",
    onValueChange,
    label,
    hint,
    error,
    size = "md",
    id,
    name,
    required,
    disabled,
    readOnly,
    placeholder,
    maxLength,
    minHeight,
    maxHeight,
    formats,
    headingLevels,
    linkProtocols,
    toolbar,
    labels,
    pasteMarkdown = true,
    onImageUpload,
    onReady,
    density,
    className,
    style,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const options: RichTextEditorOptions = {
    pasteMarkdown,
    ...(formats ? { formats } : {}),
    ...(headingLevels ? { headingLevels } : {}),
    ...(linkProtocols ? { linkProtocols } : {}),
    ...(toolbar === undefined ? {} : { toolbar }),
    ...(labels ? { labels } : {}),
    ...(onImageUpload ? { onImageUpload } : {}),
  };
  const structure = structureOf(options);
  const [config, setConfig] = useState({ structure, options });
  if (config.structure !== structure) setConfig({ structure, options });

  const generatedId = useId();
  const controlId = id ?? name ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const [initialValue] = useState(value ?? defaultValue);
  const [changes, setChanges] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<RichTextEditorController | null>(null);
  const latestRef = useRef({ value, options, onValueChange, onReady });
  useClientLayoutEffect(() => {
    latestRef.current = { value, options, onValueChange, onReady };
  });

  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      setRef(forwardedRef, node);
    },
    [forwardedRef],
  );

  useEffect(() => {
    if (!rootRef.current) return;
    const editor = createRichTextEditorController(rootRef.current, {
      ...withLatestCallbacks(config.options, () => latestRef.current.options),
      onValueChange: (next) => {
        latestRef.current.onValueChange?.(next);
        // The parent can keep its value. The next render then puts it back.
        setChanges((count) => count + 1);
      },
    });
    editorRef.current = editor;
    if (latestRef.current.value !== undefined) editor.setValue(latestRef.current.value);
    latestRef.current.onReady?.(editor);
    return () => {
      editorRef.current = null;
      editor.destroy();
    };
  }, [config]);

  useClientLayoutEffect(() => {
    if (value !== undefined) editorRef.current?.setValue(value);
  }, [value, changes]);

  // The state of custom buttons can depend on the parent.
  useEffect(() => {
    if (toolbar) editorRef.current?.refresh();
  }, [toolbar]);

  const texts = resolveRichTextEditorLabels(config.options.labels);
  const groups = resolveRichTextEditorToolbar(config.options);
  const rootStyle = {
    ...(minHeight ? { "--cf-rich-text-editor-min-height": minHeight } : {}),
    ...(maxHeight ? { "--cf-rich-text-editor-max-height": maxHeight } : {}),
    ...style,
  } as CSSProperties;

  return (
    <div
      {...props}
      ref={setRoot}
      className={cx("cf-field", "cf-rich-text-editor", className)}
      data-density={density}
      style={rootStyle}
      data-size={size}
      data-invalid={Boolean(error) || undefined}
      data-cf-rich-text-editor
    >
      {label ? (
        <label className="cf-field__label" id={`${controlId}-label`} htmlFor={controlId}>
          {label}
          {required ? (
            <span className="cf-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div className="cf-rich-text-editor__control">
        {groups.length > 0 ? (
          <div
            key={config.structure}
            className="cf-rich-text-editor__toolbar"
            role="toolbar"
            aria-label={texts.toolbar}
            data-cf-rich-text-editor-toolbar
          >
            {groups.map((group, index) => (
              <div className="cf-rich-text-editor__group" key={index}>
                {group.map(({ id: item, label: itemLabel, icon, text, kind }) => (
                  <button
                    key={item}
                    type="button"
                    className={text === undefined ? "cf-icon-button" : "cf-button"}
                    data-variant="ghost"
                    data-size="sm"
                    data-cf-rich-text-editor-item={item}
                    aria-label={itemLabel}
                    aria-pressed={kind === "toggle" ? false : undefined}
                    aria-haspopup={kind === "menu" ? "menu" : undefined}
                    title={itemLabel}
                    disabled
                  >
                    {icon ? <Icon icon={icon} /> : null}
                    {text === undefined ? null : <span>{text}</span>}
                    {kind === "menu" ? <Icon icon={chevronIcon} /> : null}
                  </button>
                ))}
              </div>
            ))}
          </div>
        ) : null}
        <textarea
          className="cf-rich-text-editor__source"
          id={controlId}
          name={name}
          defaultValue={initialValue}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          maxLength={maxLength}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
          data-cf-rich-text-editor-source
        />
      </div>
      {error ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {error}
        </div>
      ) : hint ? (
        <div className="cf-field__hint" id={hintId}>
          {hint}
        </div>
      ) : null}
      {maxLength === undefined ? null : (
        <span
          className="cf-rich-text-editor__counter"
          id={`${controlId}-counter`}
          data-cf-rich-text-editor-counter
        >
          {fillLabel(texts.counter, { count: initialValue.length, max: maxLength })}
        </span>
      )}
    </div>
  );
});
