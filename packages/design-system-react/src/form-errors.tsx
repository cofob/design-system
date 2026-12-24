"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

/** Visible errors of the closest Form by field name. */
export const FormErrorsContext = createContext<ReadonlyMap<string, string> | null>(null);

/** Returns the error of a field: its own one, or the one that the closest Form has for its name. */
export function useFormError(name: string | undefined, error?: ReactNode): ReactNode {
  const errors = useContext(FormErrorsContext);
  return error || (name ? errors?.get(name) : undefined);
}
