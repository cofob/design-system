"use client";

import { CONFIRM_ERROR_MESSAGE } from "@cofob/design-system-css";
import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { DialogHTMLAttributes, ReactNode } from "react";
import { useControllableState } from "./client-utils.js";
import { Trigger, useModalDialog } from "./modal-dialog.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface ConfirmDialogProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "title" | "role">, DensityProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  triggerLabel?: string;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "neutral" | "danger";
  onConfirm?: () => unknown;
  formatError?: (error: unknown) => ReactNode;
}

/** Asks for a decision. While the promise of `onConfirm` is pending, the dialog cannot be closed by the user. */
export const ConfirmDialog = forwardRef<HTMLDialogElement, ConfirmDialogProps>(function ConfirmDialog(
  {
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    trigger,
    triggerLabel,
    title,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    tone = "neutral",
    onConfirm,
    formatError = () => CONFIRM_ERROR_MESSAGE,
    id: providedId,
    density,
    className,
    children,
    onCancel,
    onClose,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ReactNode>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    setPending(false);
    setError(null);
  }
  /** Identifies the running action. A result that arrives after the dialog closes is ignored. */
  const runRef = useRef<symbol | null>(null);
  useEffect(() => {
    if (!open) runRef.current = null;
    return () => {
      runRef.current = null;
    };
  }, [open]);

  const close = () => {
    if (!runRef.current) setOpen(false);
  };
  const { setDialog, setTriggerElement, handleCancel, handleClose } = useModalDialog(
    open,
    close,
    forwardedRef,
  );
  const confirm = async () => {
    if (runRef.current) return;
    const run = Symbol("confirm");
    runRef.current = run;
    setError(null);
    try {
      const result = onConfirm?.();
      if (typeof (result as PromiseLike<unknown> | undefined)?.then === "function") {
        setPending(true);
        await result;
      }
      if (runRef.current !== run) return;
      runRef.current = null;
      setPending(false);
      setOpen(false);
    } catch (reason) {
      if (runRef.current !== run) return;
      runRef.current = null;
      setPending(false);
      setError(formatError(reason));
    }
  };

  const generatedId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const dialogId = providedId ?? generatedId;
  const danger = tone === "danger";

  return (
    <>
      {trigger ? (
        <Trigger
          trigger={trigger}
          className="cf-dialog__trigger"
          label={triggerLabel}
          defaultLabel="Open dialog"
          controls={dialogId}
          expanded={open}
          hasPopup="dialog"
          setTriggerElement={setTriggerElement}
          onPress={() => setOpen(true)}
        />
      ) : null}
      <dialog
        ref={setDialog}
        id={dialogId}
        role="alertdialog"
        className={cx("cf-dialog", "cf-confirm-dialog", className)}
        data-density={density}
        data-state={open ? "open" : "closed"}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={(event) => {
          onCancel?.(event);
          handleCancel(event);
        }}
        onClose={(event) => {
          onClose?.(event);
          handleClose(event);
        }}
        {...props}
      >
        <div className="cf-dialog__surface">
          <header className="cf-dialog__header">
            <div>
              <h2 className="cf-dialog__title" id={titleId}>
                {title}
              </h2>
              {description ? (
                <p className="cf-dialog__description" id={descriptionId}>
                  {description}
                </p>
              ) : null}
            </div>
          </header>
          {children ? <div className="cf-dialog__body">{children}</div> : null}
          {error ? (
            <p className="cf-confirm-dialog__error" role="alert">
              {error}
            </p>
          ) : null}
          <footer className="cf-dialog__footer">
            <button
              type="button"
              className="cf-button"
              data-variant="secondary"
              data-cf-autofocus={danger ? "" : undefined}
              aria-disabled={pending || undefined}
              onClick={close}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              className="cf-button"
              data-variant={danger ? "danger" : "primary"}
              data-cf-autofocus={danger ? undefined : ""}
              data-loading={pending || undefined}
              aria-disabled={pending || undefined}
              aria-busy={pending || undefined}
              onClick={() => void confirm()}
            >
              {pending ? <span className="cf-button__spinner" aria-hidden="true" /> : null}
              <span className="cf-button__label">{confirmLabel}</span>
            </button>
          </footer>
        </div>
      </dialog>
    </>
  );
});
