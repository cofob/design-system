import { FileUpload } from "@cofob/design-system-react";

const contract = new File(["Contract"], "contract.txt", { type: "text/plain" });

export function FileUploadDefaultFilesExample() {
  return (
    <FileUpload
      label="Contract"
      name="contract"
      defaultFiles={[contract]}
      labels={{ remove: "Delete" }}
      removeLabel={(file) => `Delete ${file.name}`}
    />
  );
}
