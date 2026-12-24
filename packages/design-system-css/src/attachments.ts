import type { AttachmentLabels } from "./types.js";

/** English texts of an attachment list. */
export const attachmentLabels: AttachmentLabels = {
  remove: (name) => `Remove ${name}`,
  retry: (name) => `Retry ${name}`,
};

/** Up to four letters of the file extension, or an empty text. */
export function getFileExtension(name: string): string {
  const extension = /\.([a-z\d]{1,4})$/iu.exec(name)?.[1] ?? "";
  return extension.toUpperCase();
}
