import { useState } from "react";
import { FileUpload, Stack, Text } from "@cofob/design-system-react";

export function FileUploadControlledExample() {
  const [files, setFiles] = useState<readonly File[]>([]);

  return (
    <Stack gap="sm">
      <FileUpload label="Logs" name="logs" multiple files={files} onFilesChange={setFiles} />
      <Text>Files: {files.length}</Text>
    </Stack>
  );
}
