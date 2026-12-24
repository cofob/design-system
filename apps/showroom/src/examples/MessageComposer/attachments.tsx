import { Paperclip } from "lucide-react";
import { useRef, useState } from "react";
import { IconButton, Inline, MessageComposer, Stack, Tag } from "@cofob/design-system-react";

export function MessageComposerAttachmentsExample() {
  const [files, setFiles] = useState<string[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  function attach() {
    setFiles([...files, `photo-${files.length + 1}.jpg`]);
    inputRef.current?.focus();
  }

  return (
    <Stack gap="sm">
      <Inline gap="sm">
        {files.map((file) => (
          <Tag key={file}>{file}</Tag>
        ))}
      </Inline>
      <MessageComposer
        label="Message with files"
        allowEmpty={files.length > 0}
        inputRef={inputRef}
        onSend={() => setFiles([])}
        actions={<IconButton label="Attach a photo" icon={Paperclip} variant="ghost" onClick={attach} />}
      />
    </Stack>
  );
}
