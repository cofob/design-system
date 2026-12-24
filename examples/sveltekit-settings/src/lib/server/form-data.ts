export type Errors = Record<string, string>;

export const readText = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

export const readList = (data: FormData, name: string) =>
  data.getAll(name).filter((value): value is string => typeof value === "string");

export const hasErrors = (errors: Errors) => Object.keys(errors).length > 0;
