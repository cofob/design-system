import { createScope, type Scope } from "./scope";
import type { LiveError, LiveFramework, LiveHost } from "./types";

export interface Mount {
  /** Shows the example in the empty root. Everything to undo goes into the scope. */
  (root: HTMLElement, scope: Scope, onError: (error: unknown) => void): void;
  /** Addresses of the compiled code. */
  files?: string[];
  /** Finds the line of the example for a position in the compiled code. */
  sourceLine?(line: number, column: number): number | undefined;
}

interface Framework {
  prepare(code: string, wrapper?: unknown): Promise<Mount>;
}

const frameworks: Record<LiveFramework, () => Promise<Framework>> = {
  native: () => import("./html"),
  react: () => import("./react"),
  svelte: () => import("./svelte"),
};

/** Error handlers of the running examples by the address of their code in the stack. */
const running = new Map<string, (error: unknown) => void>();
const position = /(blob:[^\s()]*\/[\w-]+):(\d+)(?::(\d+))?/;
let listening = false;

function stackOf(error: unknown): string {
  const stack = (error as { stack?: unknown } | null | undefined)?.stack;
  return typeof stack === "string" ? stack : "";
}

function reportLater(error: unknown): void {
  const file = position.exec(stackOf(error))?.[1];
  if (file) running.get(file)?.(error);
}

function toLiveError(error: unknown, sourceLine: Mount["sourceLine"]): LiveError {
  const text = error instanceof Error || typeof error === "object" ? (error as Error | null)?.message : error;
  const message = String(text || "The code does not run")
    .split("\n")[0]!
    // Sucrase adds the file and the position to the message.
    .replace(/^Error transforming [^:]+: /, "")
    .replace(/ \(\d+:\d+\)$/, "")
    .replace(/\.$/, "");
  const { loc, start } = (error ?? {}) as { loc?: { line: number }; start?: { line: number } };
  let line = loc?.line ?? start?.line;
  if (line === undefined) {
    const match = position.exec(stackOf(error));
    if (match) {
      line = Number(match[2]);
      if (sourceLine) line = sourceLine(line, Number(match[3] ?? 1));
    }
  }
  return line === undefined ? { message } : { message, line };
}

/** `destroyStatic` ends the server-rendered preview, which the first run replaces. */
export function createRunner(
  framework: LiveFramework,
  root: HTMLElement,
  destroyStatic: () => void,
  loadWrapper?: () => Promise<unknown>,
): LiveHost {
  let destroy = destroyStatic;
  let latest = 0;
  if (!listening) {
    listening = true;
    window.addEventListener("error", (event) => reportLater(event.error));
    window.addEventListener("unhandledrejection", (event) => reportLater(event.reason));
  }

  const prepare = async (code: string) => {
    const [{ prepare: prepareCode }, wrapper] = await Promise.all([frameworks[framework](), loadWrapper?.()]);
    return prepareCode(code, wrapper);
  };

  return {
    async preload(code) {
      await prepare(code);
    },
    async run(code, onError) {
      const run = ++latest;
      let mount: Mount;
      try {
        mount = await prepare(code);
      } catch (error) {
        return run === latest ? toLiveError(error, undefined) : undefined;
      }
      if (run !== latest) return undefined;

      const scope = createScope();
      const fail = (error: unknown) => onError(toLiveError(error, mount.sourceLine));
      const focused = document.activeElement;
      // The old preview waits outside the document, so that IDs are unique and it can come back.
      const old = document.createDocumentFragment();
      old.append(...root.childNodes);
      try {
        mount(root, scope, fail);
      } catch (error) {
        scope.destroy();
        root.replaceChildren(old);
        return toLiveError(error, mount.sourceLine);
      }
      const files = mount.files ?? [];
      for (const file of files) running.set(file, fail);
      destroy();
      destroy = () => {
        for (const file of files) running.delete(file);
        scope.destroy();
      };
      // An autofocus in the example must not stop the typing.
      if (focused !== document.activeElement && focused instanceof HTMLElement && focused.isConnected)
        focused.focus({ preventScroll: true });
      return null;
    },
  };
}
