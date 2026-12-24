import { getContext, setContext } from "svelte";

const key = Symbol("cf-form-errors");

type FormError = (name: string | null | undefined) => string | undefined;

const noError: FormError = () => undefined;

export function setFormError(formError: FormError): void {
  setContext(key, formError);
}

/** Hides the errors of the closest Form from the fields inside this component. */
export function clearFormErrors(): void {
  setContext(key, noError);
}

/** Returns a function that reads the error of a field name from the closest Form. Call it during setup. */
export function getFormError(): FormError {
  return getContext<FormError | undefined>(key) ?? noError;
}
