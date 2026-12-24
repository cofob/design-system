import { FileUpload } from "@cofob/design-system-react";

export function FileUploadCameraExample() {
  return (
    <FileUpload
      label="Receipt"
      name="receipt"
      accept="image/*"
      prompt="Take or choose a photo"
      inputProps={{ capture: "environment" }}
    />
  );
}
