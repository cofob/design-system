/** Error of a request. `fields` has the messages for the fields of a form. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "The request failed.";
