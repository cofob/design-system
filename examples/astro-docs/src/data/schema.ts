import api from "./openapi.json";

/** The part of JSON Schema that openapi.json uses. */
export interface Schema {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  enum?: string[];
  default?: unknown;
  examples?: unknown[];
  items?: Schema;
  properties?: Record<string, Schema>;
  required?: string[];
  "x-since"?: string;
}

export interface Operation {
  id: string;
  method: string;
  path: string;
  summary: string;
  description: string;
  since?: string;
  parameters: { name: string; in: string; required?: boolean; description: string; schema: Schema }[];
  body?: Schema;
  responses: { status: string; description: string; schema?: Schema }[];
}

interface OperationSource extends Omit<Operation, "id" | "method" | "path" | "since" | "body" | "responses"> {
  operationId: string;
  "x-since"?: string;
  requestBody?: { schema: Schema };
  responses: Record<string, { description: string; schema?: Schema }>;
}

const paths = api.paths as unknown as Record<string, Record<string, OperationSource>>;
export const schemas = api.components.schemas as unknown as Record<string, Schema>;
export const server = api.servers[0].url;

export const operations: Operation[] = Object.entries(paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, source]) => ({
    ...source,
    id: source.operationId.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
    method: method.toUpperCase(),
    path,
    since: source["x-since"],
    body: source.requestBody?.schema,
    responses: Object.entries(source.responses).map(([status, response]) => ({ status, ...response })),
  })),
);

/** `#/components/schemas/Webhook` is `Webhook`. */
export const refName = (schema: Schema) => schema.$ref?.split("/").at(-1);

export const resolveSchema = (schema: Schema): Schema => schemas[refName(schema) ?? ""] ?? schema;

export function typeName(schema: Schema): string {
  if (schema.items) return `array of ${typeName(schema.items)}`;
  return refName(schema) ?? schema.format ?? schema.type ?? "any";
}

/** Makes an example value from the `examples` of the properties. */
export function exampleOf(schema: Schema): unknown {
  const { type, properties, items, examples, enum: values } = resolveSchema(schema);
  if (examples) return examples[0];
  if (values) return values[0];
  if (type === "array" && items) return [exampleOf(items)];
  if (!properties) return undefined;
  return Object.fromEntries(
    Object.entries(properties).map(([name, property]) => [name, exampleOf(property)]),
  );
}

export function curlOf({ method, path, body }: Operation): string {
  const parts = [method === "GET" || method === "POST" ? "curl" : `curl -X ${method}`];
  if (body) parts.push(`--json '${JSON.stringify(exampleOf(body))}'`);
  return [...parts, `${server}${path.replace("{id}", "42")}`].join(" ");
}
