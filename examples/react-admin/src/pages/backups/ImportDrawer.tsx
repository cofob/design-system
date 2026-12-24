import {
  Button,
  Combobox,
  Drawer,
  FileUpload,
  Stack,
  type FileUploadState,
} from "@cofob/design-system-react";
import { useState } from "react";
import { errorMessage } from "../../api";
import { importBackup } from "../../store/backups";
import { useResource } from "../../store/store";

interface ImportDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportDrawer({ open, onOpenChange }: ImportDrawerProps) {
  const services = useResource("services").data ?? [];
  const [serviceId, setServiceId] = useState("");
  const [files, setFiles] = useState<readonly File[]>([]);
  const [states, setStates] = useState<ReadonlyMap<File, FileUploadState>>(new Map());
  const waiting = files.filter((file) => !states.has(file));
  const uploading = files.some((file) => {
    const state = states.get(file);
    return state && !state.error && state.progress !== 100;
  });

  const setState = (file: File, state: FileUploadState) =>
    setStates((previous) => new Map(previous).set(file, state));

  async function upload(file: File) {
    setState(file, { progress: 0 });
    try {
      await importBackup(serviceId, file, (progress) => setState(file, { progress }));
    } catch (error) {
      setState(file, { error: errorMessage(error) });
    }
  }

  function changeOpen(next: boolean) {
    // Failed files stay, so that the person can try again later.
    if (!next) setFiles(files.filter((file) => states.get(file)?.progress !== 100));
    onOpenChange(next);
  }

  return (
    <Drawer open={open} onOpenChange={changeOpen} side="right" title="Import backup">
      {open && (
        <Stack>
          <Combobox
            label="Service"
            required
            value={serviceId}
            onValueChange={setServiceId}
            disabled={files.some((file) => states.has(file))}
            options={services
              .map(({ id }) => ({ value: id, label: id }))
              .sort((a, b) => a.label.localeCompare(b.label))}
          />
          <FileUpload
            label="Files"
            multiple
            maxFiles={5}
            maxSize={2_000_000_000}
            accept=".zst,.zip,.sql"
            hint="Up to 5 files with the ending zst, zip, or sql. 2 GB each."
            files={files}
            onFilesChange={setFiles}
            getFileState={(file) => states.get(file)}
            onRetry={(file) => void upload(file)}
          />
          <Button
            disabled={!serviceId || waiting.length === 0}
            loading={uploading}
            onClick={() => waiting.forEach((file) => void upload(file))}
          >
            Upload
          </Button>
        </Stack>
      )}
    </Drawer>
  );
}
