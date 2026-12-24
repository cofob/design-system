import { useState } from "react";
import { AttachmentList, MessageComposer } from "@cofob/design-system-react";

export function MessageComposerFilesExample() {
  const [files, setFiles] = useState([{ id: "1", name: "Route.pdf", size: 48_200 }]);
  return (
    <MessageComposer
      label="Message with files"
      allowEmpty={files.length > 0}
      header={
        files.length > 0 ? (
          <AttachmentList items={files} onRemove={(id) => setFiles(files.filter((file) => file.id !== id))} />
        ) : null
      }
      onFiles={(added) =>
        setFiles([...files, ...added.map(({ name, size }) => ({ id: crypto.randomUUID(), name, size }))])
      }
      onSend={() => setFiles([])}
    />
  );
}
