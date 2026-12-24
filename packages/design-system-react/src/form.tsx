"use client";

import { forwardRef, startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { FormHTMLAttributes, ReactNode } from "react";
import { focusFormField, onFormFieldChange } from "@cofob/design-system-css";
import type { FormErrors } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { FormErrorsContext } from "./form-errors.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface FormProps extends FormHTMLAttributes<HTMLFormElement>, DensityProps {
  /** Messages by field name. Pass a new object for each failed submit. */
  errors?: FormErrors;
  /** Title of the error summary. Without it, the form has no summary. */
  summary?: ReactNode;
  /** Blocks another submit. */
  pending?: boolean;
}

interface Dismissed {
  errors: FormErrors | undefined;
  names: readonly string[];
}

/** A native form that shows errors at its fields. The values stay in the native controls. */
export const Form = forwardRef<HTMLFormElement, FormProps>(function Form(
  { errors, summary, pending = false, density, className, children, onSubmit, ...props },
  forwardedRef,
) {
  const [formRef, setForm] = useMergedRef(forwardedRef);
  const submittedRef = useRef(false);
  const errorsRef = useRef(errors);
  const [dismissed, setDismissed] = useState<Dismissed>({ errors, names: [] });
  const visible = useMemo(() => {
    const names = dismissed.errors === errors ? dismissed.names : [];
    return new Map(
      Object.entries(errors ?? {}).filter(
        (entry): entry is [string, string] => Boolean(entry[1]) && !names.includes(entry[0]),
      ),
    );
  }, [dismissed, errors]);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    // Only the errors that are on the page can disappear. A reset by a React action comes before new errors.
    const dismiss = (names: readonly string[]) => {
      const current = errorsRef.current;
      // This listener runs before the event handlers of React. An urgent render between them would put the old
      // value back into a controlled field, and the field would lose the change.
      startTransition(() =>
        setDismissed((previous) => {
          const known = previous.errors === current ? previous.names : [];
          const next = names.filter((name) => current?.[name] && !known.includes(name));
          return next.length > 0 ? { errors: current, names: [...known, ...next] } : previous;
        }),
      );
    };
    const stopWatching = onFormFieldChange(form, (name) => dismiss([name]));
    const handleReset = (event: Event) => {
      if (event.target === form && !event.defaultPrevented) dismiss(Object.keys(errorsRef.current ?? {}));
    };
    form.addEventListener("reset", handleReset);
    return () => {
      stopWatching();
      form.removeEventListener("reset", handleReset);
    };
  }, [formRef]);

  useEffect(() => {
    errorsRef.current = errors;
    const names = Object.entries(errors ?? {}).flatMap(([name, message]) => (message ? [name] : []));
    if (!submittedRef.current || names.length === 0 || !formRef.current) return;
    submittedRef.current = false;
    focusFormField(formRef.current, names);
  }, [errors, formRef]);

  return (
    <form
      ref={setForm}
      className={cx("cf-form", className)}
      data-density={density}
      data-pending={pending || undefined}
      aria-busy={pending || undefined}
      {...props}
      onSubmit={(event) => {
        // React also bubbles submits of forms in portals.
        if (event.target === event.currentTarget) {
          if (pending) {
            event.preventDefault();
            return;
          }
          submittedRef.current = true;
        }
        onSubmit?.(event);
      }}
    >
      {summary && visible.size > 0 ? (
        <div className="cf-alert" data-tone="danger">
          <div className="cf-alert__content">
            <p className="cf-alert__title">{summary}</p>
            <ul className="cf-form__errors">
              {Array.from(visible, ([name, message]) => (
                <li key={name}>
                  <a
                    href={`#${name}`}
                    onClick={(event) => {
                      if (formRef.current && focusFormField(formRef.current, name)) event.preventDefault();
                    }}
                  >
                    {message}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
      <FormErrorsContext.Provider value={visible}>{children}</FormErrorsContext.Provider>
    </form>
  );
});
