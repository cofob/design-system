"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

type MessageKind = "error" | "hint" | undefined;

const FieldMessageContext = createContext<MessageKind>(undefined);

/** Tells the controls in a Field which message the Field shows. */
export function FieldMessageProvider({ shown, children }: { shown: MessageKind; children: ReactNode }) {
  return <FieldMessageContext.Provider value={shown}>{children}</FieldMessageContext.Provider>;
}

/** The message of a control without a label. A Field around the control can show the same message. */
export function FieldMessage({
  kind,
  id,
  children,
}: {
  kind: "error" | "hint";
  id: string | undefined;
  children: ReactNode;
}) {
  if (useContext(FieldMessageContext) === kind) return null;
  return (
    <div className={`cf-field__${kind}`} id={id} role={kind === "error" ? "alert" : undefined}>
      {children}
    </div>
  );
}
