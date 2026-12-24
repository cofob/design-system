import { useState } from "react";
import { AttachmentList, type Attachment } from "@cofob/design-system-react";

export function AttachmentListUploadExample() {
  const [items, setItems] = useState<Attachment[]>([
    { id: "1", name: "Plan.zip", progress: 40 },
    { id: "2", name: "Minutes.docx", error: "There is no connection." },
  ]);
  return (
    <AttachmentList
      label="Files to send"
      items={items}
      onRemove={(id) => setItems(items.filter((item) => item.id !== id))}
      onRetry={(id) =>
        setItems(items.map((item) => (item.id === id ? { id, name: item.name, progress: 0 } : item)))
      }
      labels={{ remove: (name) => `Do not send ${name}`, retry: (name) => `Upload ${name} again` }}
    />
  );
}
