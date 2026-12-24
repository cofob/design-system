import { transform, type Transform } from "sucrase";
import { loadModules, type Wrap } from "./modules";
import type { Scope } from "./scope";

const parameters = [
  "exports",
  "require",
  "module",
  "setTimeout",
  "setInterval",
  "requestAnimationFrame",
] as const;

export interface CompiledModule {
  /** Address of the code in the stack of an error. */
  file: string;
  run(scope: Scope, wrap?: Wrap): Record<string, unknown>;
}

type Factory = (...args: unknown[]) => unknown;

/** Loads the code from an address of its own, because Safari shows no lines for the code of `eval`. */
async function load(code: string): Promise<{ file: string; factory: Factory }> {
  const file = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
  try {
    const module = (await import(/* @vite-ignore */ file)) as { default: Factory };
    return { factory: module.default, file };
  } finally {
    URL.revokeObjectURL(file);
  }
}

/**
 * Turns an ES module into a function. Line numbers stay the same. Only call it with code that the visitor
 * typed or that is in the repository.
 */
export async function compileModule(
  code: string,
  transforms: readonly Transform[] = [],
): Promise<CompiledModule> {
  const output = transform(code, {
    disableESTransforms: true,
    jsxRuntime: "automatic",
    production: true,
    transforms: [...transforms, "imports"],
  }).code;
  const names = [...output.matchAll(/require\(\s*(['"])(.+?)\1\s*\)/g)].map((match) => match[2]!);
  const createRequire = await loadModules(names);
  const body = `function(${parameters.join(",")}){${output}\n}`;
  const { factory, file } = await load(`export default ${body}`).catch((error: unknown) => {
    if (!/\bawait\b/.test(output)) throw error;
    return load(`export default async ${body}`);
  });
  return {
    file,
    run(scope, wrap) {
      const module = { exports: {} as Record<string, unknown> };
      const { setTimeout, setInterval, requestAnimationFrame } = scope.timers;
      factory(module.exports, createRequire(wrap), module, setTimeout, setInterval, requestAnimationFrame);
      return module.exports;
    },
  };
}
