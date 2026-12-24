"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { ForwardedRef, FormHTMLAttributes, ReactNode, Ref, TextareaHTMLAttributes } from "react";
import {
  createFileDropController,
  createSuggestionsController,
  handleFormattingKey,
  isSendKey,
  suggestionResultsLabel,
} from "@cofob/design-system-css";
import type { SuggestionsController, SuggestionsState } from "@cofob/design-system-css";
import { useControllableState, useMergedRef } from "./client-utils.js";
import { cx } from "./utils.js";
import type { DensityProps, MessageSuggestion, MessageSuggestions } from "./types.js";

export interface MessageComposerProps
  extends Omit<FormHTMLAttributes<HTMLFormElement>, "children" | "defaultValue">, DensityProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * Receives the message without spaces around it. The field is cleared after that. Return a promise to show
   * the pending state until it settles. The text stays if the result is false or the promise rejects.
   */
  onSend?: (message: string) => boolean | void | Promise<boolean | void>;
  /** Also sends a message without text, for example one that has only attachments. */
  allowEmpty?: boolean;
  pending?: boolean;
  disabled?: boolean;
  label?: string;
  sendLabel?: string;
  placeholder?: string;
  name?: string;
  error?: ReactNode;
  /** Buttons before the send button. */
  actions?: ReactNode;
  /** Content above the text, such as a MessageQuote or an AttachmentList. */
  header?: ReactNode;
  /** Receives files that the person pastes, or drops on the composer or on the Panel around it. */
  onFiles?: (files: File[]) => void;
  /** Shortcuts for bold, italic, strikethrough, and code add Markdown marks to the text. */
  formatting?: boolean;
  /** Lists that open while the person types a word that starts with a sign, such as @ for people. */
  suggestions?: readonly MessageSuggestions[];
  /** Announces the number of suggestions. */
  resultsLabel?: (count: number) => string;
  /** Ref to the textarea. */
  inputRef?: Ref<HTMLTextAreaElement>;
  inputProps?: Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    "value" | "defaultValue" | "disabled" | "name" | "placeholder"
  >;
}

export const MessageComposer = forwardRef<HTMLFormElement, MessageComposerProps>(function MessageComposer(
  {
    value: controlledValue,
    defaultValue = "",
    onValueChange,
    onSend,
    allowEmpty = false,
    pending = false,
    disabled = false,
    label = "Message",
    sendLabel = "Send",
    placeholder = label,
    name = "message",
    error,
    actions,
    header,
    onFiles,
    formatting = false,
    suggestions,
    resultsLabel = suggestionResultsLabel,
    inputRef: forwardedInputRef = null,
    inputProps = {},
    density,
    className,
    onSubmit,
    onReset,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [initialValue] = useState(value);
  const [sending, setSending] = useState(false);
  const [inputRef, setInput] = useMergedRef(forwardedInputRef as ForwardedRef<HTMLTextAreaElement>);
  const generatedId = useId();
  const errorId = error ? `cf-message-composer-${generatedId}-error` : undefined;
  // React keeps a text that a person wrote before the hydration, but does not report it.
  useEffect(() => {
    const written = inputRef.current?.value;
    if (written && written !== initialValue) setValue(written);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once
  }, []);
  const popupRef = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<SuggestionsState<MessageSuggestion> | null>(null);
  const suggestionsRef = useRef(suggestions);
  const controllerRef = useRef<SuggestionsController>(null);
  const listId = `cf-message-composer-${generatedId}-suggestions`;
  const hasSuggestions = suggestions !== undefined;
  useEffect(() => {
    suggestionsRef.current = suggestions;
  });
  useEffect(() => {
    if (!hasSuggestions || !inputRef.current || !popupRef.current) return;
    const controller = createSuggestionsController<MessageSuggestion>(inputRef.current, popupRef.current, {
      getSuggestions: () => suggestionsRef.current ?? [],
      onChange: setFound,
    });
    controllerRef.current = controller;
    return () => {
      controller.destroy();
      setFound(null);
    };
  }, [hasSuggestions, inputRef]);
  useEffect(() => controllerRef.current?.update(), [found]);
  const [formRef, setForm] = useMergedRef(forwardedRef);
  const filesRef = useRef(onFiles);
  const takesFiles = onFiles !== undefined && !disabled;
  useEffect(() => {
    filesRef.current = onFiles;
  });
  useEffect(() => {
    if (!takesFiles || !formRef.current) return;
    const controller = createFileDropController(formRef.current, (files) => filesRef.current?.(files));
    return () => controller.destroy();
  }, [takesFiles, formRef]);
  const busy = pending || sending;
  const canSend = !busy && !disabled && (allowEmpty || value.trim() !== "");

  const send = async (event: Parameters<NonNullable<typeof onSubmit>>[0]) => {
    if (!canSend) {
      event.preventDefault();
      return;
    }
    onSubmit?.(event);
    if (event.defaultPrevented || !onSend) return;
    event.preventDefault();
    const form = event.currentTarget;
    let result = onSend(value.trim());
    if (result instanceof Promise) {
      setSending(true);
      try {
        result = await result;
      } finally {
        setSending(false);
      }
    }
    if (result === false) return;
    setValue("");
    if (form.contains(document.activeElement)) inputRef.current?.focus();
  };

  return (
    <form
      {...props}
      ref={setForm}
      className={cx("cf-message-composer", className)}
      data-density={density}
      aria-busy={busy || undefined}
      onSubmit={send}
      onReset={(event) => {
        onReset?.(event);
        const { nativeEvent } = event;
        // The browser restores its own default after this event.
        setTimeout(() => {
          if (nativeEvent.defaultPrevented) return;
          if (inputRef.current) inputRef.current.value = initialValue;
          setValue(initialValue);
        });
      }}
    >
      <div className="cf-message-composer__control">
        {header ? <div className="cf-message-composer__header">{header}</div> : null}
        <textarea
          rows={1}
          required={!allowEmpty}
          aria-label={label}
          aria-invalid={Boolean(error) || undefined}
          aria-autocomplete={hasSuggestions ? "list" : undefined}
          aria-controls={found ? listId : undefined}
          aria-activedescendant={found ? `${listId}-${found.active}` : undefined}
          {...inputProps}
          ref={setInput}
          className={cx("cf-message-composer__input", inputProps.className)}
          name={name}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={busy || inputProps.readOnly}
          value={value}
          aria-describedby={[inputProps["aria-describedby"], errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            inputProps.onChange?.(event);
            if (!event.defaultPrevented) setValue(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            inputProps.onKeyDown?.(event);
            if (event.defaultPrevented) return;
            if (formatting && handleFormattingKey(event.nativeEvent)) return;
            if (!isSendKey(event.nativeEvent)) return;
            event.preventDefault();
            if (canSend) event.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="cf-message-composer__actions">
          {actions}
          <button
            type="submit"
            className="cf-icon-button"
            data-variant="primary"
            aria-label={sendLabel}
            title={sendLabel}
            aria-disabled={!canSend || undefined}
            disabled={disabled}
            data-cf-message-send
            onClick={(event) => {
              if (canSend) return;
              // Without this, the browser shows its own message about the required field.
              event.preventDefault();
              inputRef.current?.focus();
            }}
          >
            <span className="cf-message-composer__send-icon" aria-hidden="true" />
          </button>
        </div>
      </div>
      {hasSuggestions ? (
        <>
          <div
            ref={popupRef}
            className="cf-menu cf-message-composer__suggestions"
            popover="manual"
            data-placement="top"
          >
            {found ? (
              <ul id={listId} className="cf-listbox" role="listbox" aria-label={found.label}>
                {found.items.map((item, index) => (
                  <li
                    key={item.id}
                    id={`${listId}-${index}`}
                    role="option"
                    className="cf-listbox__option"
                    data-index={index}
                    aria-selected={index === found.active}
                  >
                    {item.leading ? <span className="cf-listbox__leading">{item.leading}</span> : null}
                    <span className="cf-listbox__content">
                      <span className="cf-listbox__label">{item.label}</span>
                      {item.description ? (
                        <span className="cf-listbox__description"> {item.description}</span>
                      ) : null}
                    </span>
                    {item.trailing ? <span className="cf-listbox__trailing"> {item.trailing}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <span className="cf-visually-hidden" aria-live="polite">
            {found ? resultsLabel(found.items.length) : ""}
          </span>
        </>
      ) : null}
      {error ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
    </form>
  );
});
