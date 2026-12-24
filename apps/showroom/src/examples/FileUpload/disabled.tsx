import { FileUpload } from "@cofob/design-system-react";

export function FileUploadDisabledExample() {
  return <FileUpload label="Backup" name="backup" hint="Uploads are off during maintenance." disabled />;
}
