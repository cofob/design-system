import { ApiError, errorMessage } from "../api";

/** Result of a failed submit: messages for the fields, or one message for the form. */
export interface FormProblem {
  fields?: Record<string, string>;
  message?: string;
}

export const toProblem = (error: unknown): FormProblem =>
  error instanceof ApiError && error.fields ? { fields: error.fields } : { message: errorMessage(error) };
