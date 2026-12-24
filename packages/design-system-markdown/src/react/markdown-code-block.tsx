"use client";

import { createCopyAction, type CopyAction } from "@cofob/design-system-css";
import { useEffect, useRef, useState } from "react";

import { codeBlockView, type CodeBlockModel, type CopyState } from "../code-block.js";
import { ElementView } from "./render.js";

/** The only part that needs the client. A server component passes the finished tokens to it. */
export function MarkdownCodeBlock({ model }: { model: CodeBlockModel }) {
  const [state, setState] = useState<CopyState>("idle");
  const rootRef = useRef<HTMLElement>(null);
  const actionRef = useRef<CopyAction | null>(null);

  useEffect(() => {
    const action = createCopyAction({ onStateChange: setState });
    actionRef.current = action;
    return () => action.destroy();
  }, []);

  // Set after hydration only, so that initDesignSystem() can still serve markup that never hydrates.
  useEffect(() => {
    rootRef.current?.querySelector("[data-cf-copy-button]")?.setAttribute("data-cf-copy-managed", "true");
  }, [model.copyable]);

  return (
    <ElementView
      view={codeBlockView(model, state)}
      rootRef={rootRef}
      onCopy={() => void actionRef.current?.copy(model.code)}
    />
  );
}
