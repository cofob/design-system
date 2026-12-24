import { toast } from "@cofob/design-system-react";
import { errorMessage } from "../api";

/** Runs an action that has no place for its error, and shows the error in a message. */
export function runSafely(failure: string, action: () => Promise<unknown>) {
  action().catch((error: unknown) =>
    toast({ title: failure, description: errorMessage(error), tone: "danger" }),
  );
}
