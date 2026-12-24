/** The modules that an example can import. They are the ones of the page, so React and Svelte exist once. */
const modules: Record<string, () => Promise<object>> = {
  "@cofob/design-system-asciinema-player": () => import("@cofob/design-system-asciinema-player"),
  "@cofob/design-system-asciinema-player/react": () => import("@cofob/design-system-asciinema-player/react"),
  "@cofob/design-system-asciinema-player/svelte": () =>
    import("@cofob/design-system-asciinema-player/svelte"),
  "@cofob/design-system-css": () => import("@cofob/design-system-css"),
  "@cofob/design-system-editor": () => import("@cofob/design-system-editor"),
  "@cofob/design-system-editor/react": () => import("@cofob/design-system-editor/react"),
  "@cofob/design-system-editor/svelte": () => import("@cofob/design-system-editor/svelte"),
  "@cofob/design-system-markdown": () => import("@cofob/design-system-markdown"),
  "@cofob/design-system-markdown/react": () => import("@cofob/design-system-markdown/react"),
  "@cofob/design-system-markdown/svelte": () => import("@cofob/design-system-markdown/svelte"),
  "@cofob/design-system-react": () => import("@cofob/design-system-react"),
  "@cofob/design-system-svelte": () => import("@cofob/design-system-svelte"),
  // The page would load every icon if these were the modules that its examples import.
  "@lucide/svelte": () => import("@lucide/svelte/icons/index"),
  "lucide-react": () => import("lucide-react/dist/esm/icons/index.js"),
  react: () => import("react"),
  "react-dom": () => import("react-dom"),
  "react/jsx-runtime": () => import("react/jsx-runtime"),
  svelte: () => import("svelte"),
  "svelte/animate": () => import("svelte/animate"),
  "svelte/attachments": () => import("svelte/attachments"),
  "svelte/easing": () => import("svelte/easing"),
  "svelte/events": () => import("svelte/events"),
  "svelte/internal/client": () => import("svelte/internal/client"),
  "svelte/internal/disclose-version": async () => ({}),
  "svelte/internal/flags/async": () => import("svelte/internal/flags/async"),
  "svelte/internal/flags/legacy": () => import("svelte/internal/flags/legacy"),
  "svelte/motion": () => import("svelte/motion"),
  "svelte/reactivity": () => import("svelte/reactivity"),
  "svelte/store": () => import("svelte/store"),
  "svelte/transition": () => import("svelte/transition"),
};

/** Replaces a function that the code imports. */
export type Wrap = (name: string, value: unknown) => unknown;

/** Loads modules and returns a `require` for them. Unknown modules and names throw at the import or use. */
export async function loadModules(
  names: Iterable<string>,
): Promise<(wrap?: Wrap) => (name: string) => object> {
  const loaded = new Map<string, object>();
  await Promise.all(
    [...new Set(names)].map(async (name) => {
      const load = Object.hasOwn(modules, name) ? modules[name] : undefined;
      // The page has the stylesheets of all packages.
      if (/^@cofob\/.+\.css$/.test(name)) loaded.set(name, {});
      else if (load) loaded.set(name, await load());
    }),
  );
  return (wrap = (_name, value) => value) => {
    const wrapped = new Map<string, object>();
    return (name) => {
      const module = loaded.get(name);
      if (!module) throw new Error(`"${name}" is not available here`);
      let result = wrapped.get(name);
      if (!result) {
        const values = new Map<string, unknown>();
        result = new Proxy(
          {},
          {
            get(_target, key) {
              if (key === "__esModule") return true;
              if (typeof key !== "string") return undefined;
              if (!(key in module)) {
                if (key === "default") return module;
                throw new Error(`"${name}" has no export "${key}"`);
              }
              const value = (module as Record<string, unknown>)[key];
              if (typeof value !== "function") return value;
              if (!values.has(key)) values.set(key, wrap(key, value));
              return values.get(key);
            },
          },
        );
        wrapped.set(name, result);
      }
      return result;
    };
  };
}
