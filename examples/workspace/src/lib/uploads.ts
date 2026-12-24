import { workspace } from "./store.svelte";
import type { FileKind, StoredFile } from "./types";

/** Larger files stay in the memory of the page. localStorage has space for about 5 MB. */
const SAVE_LIMIT = 400_000;

export const readDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("The file cannot be read"));
    reader.readAsDataURL(blob);
  });

function kindOf(file: File): FileKind {
  const type = file.type.split("/")[0];
  if (type === "image" || type === "video" || type === "audio") return type;
  return file.name.endsWith(".cast") ? "recording" : "text";
}

/** Adds a file from the computer and returns its ID. */
export async function storeFile(file: File) {
  const kind = kindOf(file);
  const temporary = file.size > SAVE_LIMIT;
  const content: Pick<StoredFile, "src" | "text"> =
    kind === "text"
      ? { text: await file.text() }
      : { src: temporary ? URL.createObjectURL(file) : await readDataUrl(file) };
  return workspace.addFile({ name: file.name, kind, size: file.size, temporary, ...content });
}

export function download({ name, src, text = "" }: StoredFile) {
  const address = src ?? URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  link.click();
  if (!src) URL.revokeObjectURL(address);
}
