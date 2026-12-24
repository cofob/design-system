import type { ToastInput } from "./types.js";

/** New values for a toast. The values that are not listed stay. */
export type ToastChanges<Input extends ToastBase = ToastInput> = {
  [Key in Exclude<keyof Input, "id">]?: Input[Key] | undefined;
};

/** A title, or a toast without the values that the promise controls. */
export type ToastMessage<Input extends ToastBase = ToastInput> = string | Omit<Input, "id" | "pending">;

export interface ToastPromiseMessages<Value, Input extends ToastBase = ToastInput> {
  pending: ToastMessage<Input>;
  success: ToastMessage<Input> | ((value: Value) => ToastMessage<Input>);
  error: ToastMessage<Input> | ((error: unknown) => ToastMessage<Input>);
}

export interface ToastFunction<Input extends ToastBase = ToastInput> {
  (input: Input): string;
  /** Changes a toast in place and starts its timer again. Returns false if the toast is no longer shown. */
  update(id: string, changes: ToastChanges<Input>): boolean;
  /** Shows one toast that follows the promise. Returns the same promise, so the caller still gets a rejection. */
  promise<Value>(promise: Promise<Value>, messages: ToastPromiseMessages<Value, Input>): Promise<Value>;
}

/** The fields that all adapters share. An adapter can use its own type for the description. */
export interface ToastBase extends Omit<ToastInput, "description"> {
  description?: unknown;
}

/** Adds `update` and `promise` to the two operations of an adapter. */
export function createToastFunction<Input extends ToastBase = ToastInput>(
  add: (input: Input) => string,
  update: (id: string, changes: ToastChanges<Input>) => boolean,
): ToastFunction<Input> {
  const normalize = (message: ToastMessage<Input>) =>
    typeof message === "string" ? { title: message } : message;

  const promise = <Value>(
    task: Promise<Value>,
    messages: ToastPromiseMessages<Value, Input>,
  ): Promise<Value> => {
    const id = add({ ...normalize(messages.pending), pending: true } as Input);
    const settle = (message: ToastMessage<Input>, tone: "success" | "danger") => {
      const result = { tone, ...normalize(message) };
      const changes = {
        description: undefined,
        action: undefined,
        duration: undefined,
        ...result,
        pending: false,
      };
      // The user can close the pending toast. The result is still news.
      if (!update(id, changes as ToastChanges<Input>)) add({ ...result, id } as Input);
    };
    void task.then(
      (value) =>
        settle(
          typeof messages.success === "function" ? messages.success(value) : messages.success,
          "success",
        ),
      (error: unknown) =>
        settle(typeof messages.error === "function" ? messages.error(error) : messages.error, "danger"),
    );
    return task;
  };

  return Object.assign((input: Input) => add(input), { update, promise });
}
