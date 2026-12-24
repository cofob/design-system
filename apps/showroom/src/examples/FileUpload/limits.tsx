import { FileUpload } from "@cofob/design-system-react";

export function FileUploadLimitsExample() {
  return (
    <FileUpload
      label="Photos"
      name="photos"
      accept="image/*,.pdf"
      multiple
      maxFiles={3}
      maxSize={5 * 1024 * 1024}
      hint="Up to 3 images or PDF files, 5 MB each."
    />
  );
}
