/** Values of the form that writes relay.json. */
export interface ConfigValues {
  target: string;
  port: string;
  inContainer: boolean;
  retries: number;
  delay: number;
  days: string;
  routes: Route[];
  signed: boolean;
  signatureHeader: string;
  logFormat: string;
}

interface Route {
  id: number;
  path: string;
  target: string;
}

export const initialValues: ConfigValues = {
  target: "http://localhost:3000",
  port: "8080",
  inContainer: false,
  retries: 3,
  delay: 1,
  days: "30",
  routes: [],
  signed: false,
  signatureHeader: "X-Signature-256",
  logFormat: "text",
};

function urlError(value: string) {
  if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol))
    return "Write an address that starts with http:// or https://.";
}

function numberError(value: string, min: number, max: number) {
  const number = Number(value);
  if (value.trim() === "" || !Number.isInteger(number) || number < min || number > max)
    return `Write a number from ${min} to ${max}.`;
}

/** Messages by field name. */
export function validate(values: ConfigValues): Record<string, string | undefined> {
  return {
    target: urlError(values.target),
    port: numberError(values.port, 1, 65535),
    days: numberError(values.days, 0, 3650),
    signatureHeader:
      values.signed && !/^[\w-]+$/.test(values.signatureHeader)
        ? "Use letters, numbers, and hyphens."
        : undefined,
    ...Object.fromEntries(
      values.routes.flatMap(({ id, path, target }) => [
        [`path-${id}`, path.startsWith("/") ? undefined : "Start with a slash."],
        [`target-${id}`, urlError(target)],
      ]),
    ),
  };
}

/** relay.json without the options that have their default value. */
export function toConfig(values: ConfigValues) {
  const changed = <Value>(value: Value, initial: Value) => (value === initial ? undefined : value);
  const group = (options: Record<string, unknown>) =>
    Object.values(options).some((value) => value !== undefined) ? options : undefined;

  return {
    target: values.target,
    host: values.inContainer ? "0.0.0.0" : undefined,
    port: changed(Number(values.port), 8080),
    retries: group({ count: changed(values.retries, 3), delay: changed(values.delay, 1) }),
    routes:
      values.routes.length > 0 ? values.routes.map(({ path, target }) => ({ path, target })) : undefined,
    signature: values.signed ? { header: values.signatureHeader, secretEnv: "HOOK_SECRET" } : undefined,
    store: group({ days: changed(Number(values.days), 30) }),
    log: group({ format: changed(values.logFormat, "text") }),
  };
}

export function toFiles(values: ConfigValues) {
  const files = [{ name: "relay.json", code: JSON.stringify(toConfig(values), null, 2) }];
  if (values.signed) files.push({ name: ".env", code: "HOOK_SECRET=replace-with-your-secret" });
  if (values.inContainer)
    files.push({
      name: "compose.yaml",
      code: `services:
  relay:
    image: node:24-alpine
    command: npx relay start
    working_dir: /data
    ports: ["${values.port}:${values.port}"]
    volumes: ["./relay:/data"]${values.signed ? '\n    env_file: ".env"' : ""}
    restart: unless-stopped`,
    });
  return files;
}
