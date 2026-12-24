type Cleanup = () => void;
type Callable = (...args: unknown[]) => unknown;

/** What the code of an example can start. `destroy()` ends all of it. */
export interface Scope {
  /** Wraps an import of a script. Controllers and subscriptions that it creates end with the scope. */
  track<T>(name: string, value: T): T;
  /** Runs a script and records its listeners on the document and the window. */
  capture(run: Cleanup): void;
  add(cleanup: Cleanup): void;
  timers: {
    setTimeout: typeof globalThis.setTimeout;
    setInterval: typeof globalThis.setInterval;
    requestAnimationFrame: typeof globalThis.requestAnimationFrame;
  };
  destroy(): void;
}

const hasDestroy = (value: unknown): value is { destroy: Cleanup } =>
  typeof (value as { destroy?: unknown } | null | undefined)?.destroy === "function";

export function createScope(): Scope {
  const cleanups: Cleanup[] = [];
  let destroyed = false;
  // Packages remove their own listeners, and some share one listener between all components.
  let inPackage = 0;

  const add = (cleanup: Cleanup) => {
    if (destroyed) cleanup();
    else cleanups.push(cleanup);
  };

  const later =
    (start: Callable, stop: (id: never) => void) =>
    (...args: unknown[]) => {
      const id = start(...args) as never;
      add(() => stop(id));
      return id;
    };

  return {
    add,
    track<T>(name: string, value: T): T {
      if (typeof value !== "function") return value;
      return new Proxy(value, {
        apply(target, thisArgument, args) {
          inPackage += 1;
          try {
            const result: unknown = Reflect.apply(target, thisArgument, args);
            if (/^(?:create|init)[A-Z]/.test(name) && hasDestroy(result)) add(() => result.destroy());
            if (/^subscribe/.test(name) && typeof result === "function") add(result as Cleanup);
            return result;
          } finally {
            inPackage -= 1;
          }
        },
      });
    },
    capture(run) {
      const targets = [document, window];
      for (const target of targets) {
        const listen = target.addEventListener;
        target.addEventListener = (...args: Parameters<EventTarget["addEventListener"]>) => {
          listen.apply(target, args as never);
          if (inPackage === 0) add(() => target.removeEventListener(...(args as [never, never])));
        };
      }
      try {
        run();
      } finally {
        for (const target of targets) Reflect.deleteProperty(target, "addEventListener");
      }
    },
    timers: {
      setTimeout: later(setTimeout as Callable, clearTimeout) as never,
      setInterval: later(setInterval as Callable, clearInterval) as never,
      requestAnimationFrame: later(requestAnimationFrame as Callable, cancelAnimationFrame) as never,
    },
    destroy() {
      destroyed = true;
      for (const cleanup of cleanups.splice(0).reverse()) cleanup();
    },
  };
}
