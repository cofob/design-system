export type ExampleFramework = "native" | "react" | "svelte";

export interface ExampleMeta {
  /** File name without the extension. */
  id: string;
  title: string;
  /** Set to false for an example that needs a page of its own, such as a head script. */
  live?: boolean;
}

export interface ComponentExample {
  /** `<Component>/<id>`, which selects the module to render. */
  key: string;
  title: string;
  live: boolean;
  code: Record<ExampleFramework, string>;
}

export const exampleExtensions: Record<ExampleFramework, string> = {
  native: "html",
  react: "tsx",
  svelte: "svelte",
};
const lists = import.meta.glob<ExampleMeta[]>("../examples/*/examples.json", {
  eager: true,
  import: "default",
});
const sources = import.meta.glob<string>("../examples/*/*.{tsx,svelte,html}", {
  eager: true,
  import: "default",
  query: "?raw",
});

function readExample(key: string, framework: ExampleFramework): string {
  const source = sources[`../examples/${key}.${exampleExtensions[framework]}`];
  if (!source) throw new Error(`src/examples/${key}.${exampleExtensions[framework]} is missing`);
  return source.trimEnd();
}

/** Returns the examples in the order of examples.json. The page shows and renders the same files. */
export function getComponentExamples(component: string): ComponentExample[] {
  const list = lists[`../examples/${component}/examples.json`];
  if (!list) throw new Error(`src/examples/${component}/examples.json is missing`);
  return list.map(({ id, title, live = true }) => {
    const key = `${component}/${id}`;
    return {
      key,
      title,
      live,
      code: {
        native: readExample(key, "native"),
        react: readExample(key, "react"),
        svelte: readExample(key, "svelte"),
      },
    };
  });
}
