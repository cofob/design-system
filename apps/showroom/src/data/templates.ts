import list from "../templates/templates.json";
import { exampleExtensions, type ExampleFramework } from "./component-examples";

export interface Template {
  id: string;
  title: string;
  description: string;
  code: Record<ExampleFramework, string>;
}

const sources = import.meta.glob<string>("../templates/*.{tsx,svelte,html}", {
  eager: true,
  import: "default",
  query: "?raw",
});

function readTemplate(id: string, framework: ExampleFramework): string {
  const source = sources[`../templates/${id}.${exampleExtensions[framework]}`];
  if (!source) throw new Error(`src/templates/${id}.${exampleExtensions[framework]} is missing`);
  return source.trimEnd();
}

/** The pages in src/templates, in the order of templates.json. The llms.txt files show the same code. */
export const templates: Template[] = list.templates.map((template) => ({
  ...template,
  code: {
    native: readTemplate(template.id, "native"),
    react: readTemplate(template.id, "react"),
    svelte: readTemplate(template.id, "svelte"),
  },
}));

/** Where the code goes. Text in backticks is code. */
export const templateNotes: Record<ExampleFramework, string> = {
  native: list.notes.html,
  react: list.notes.react,
  svelte: list.notes.svelte,
};

/** The page alone, without the header of the showroom. */
export const templatePagePath = (id: string, framework: ExampleFramework) =>
  `/templates/${id}/${framework === "native" ? "html" : framework}/`;
