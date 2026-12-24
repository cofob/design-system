import {
  Alert,
  Button,
  CodeBlock,
  Dialog,
  FileUpload,
  FormatBytes,
  Text,
  useToast,
} from "@cofob/design-system-react";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { parseScene, serializeScene } from "../scene/file";
import type { Scene } from "../scene/types";
import { openScene } from "../store/actions";
import { setState, undo, useEditor } from "../store/store";

const PREVIEW_LINES = 40;

export function ExportDialog() {
  const open = useEditor((state) => state.dialog === "export");
  const scene = useEditor((state) => state.scene);
  const { toast } = useToast();
  const text = useMemo(() => (open ? serializeScene(scene) : ""), [open, scene]);
  const lines = text.split("\n");
  const fileName = `${scene.name.toLowerCase().replace(/[^\p{L}\d]+/gu, "-")}.json`;

  function download() {
    const address = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: address, download: fileName }).click();
    setTimeout(() => URL.revokeObjectURL(address), 60_000);
    setState({ dialog: null });
    toast({ title: "Scene exported", description: fileName, tone: "success" });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => setState({ dialog: next ? "export" : null })}
      title="Export scene"
      size="lg"
      footer={
        <Button startIcon={Download} onClick={download}>
          Download
        </Button>
      }
    >
      <div className="form-column">
        <Text size="sm" tone="muted">
          {fileName}, <FormatBytes value={new Blob([text]).size} />, {lines.length} lines
          {lines.length > PREVIEW_LINES && `. The first ${PREVIEW_LINES} lines:`}
        </Text>
        <CodeBlock language="json" code={lines.slice(0, PREVIEW_LINES).join("\n")} />
      </div>
    </Dialog>
  );
}

export function ImportDialog() {
  const open = useEditor((state) => state.dialog === "import");
  const { toast } = useToast();
  const [files, setFiles] = useState<readonly File[]>([]);
  const [result, setResult] = useState<{ scene: Scene } | { error: string } | null>(null);

  async function read(next: readonly File[]) {
    setFiles(next);
    setResult(next[0] ? parseScene(await next[0].text()) : null);
  }

  function close() {
    setState({ dialog: null });
    void read([]);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? setState({ dialog: "import" }) : close())}
      title="Import scene"
      footer={
        <Button
          disabled={!result || "error" in result}
          onClick={() => {
            if (!result || "error" in result) return;
            openScene(result.scene);
            close();
            toast({
              title: "Scene imported",
              description: `${result.scene.objects.length} objects`,
              tone: "success",
              action: { label: "Undo", onClick: undo },
            });
          }}
        >
          Import
        </Button>
      }
    >
      <div className="form-column">
        <FileUpload
          label="Scene file"
          hint="A JSON file that this editor exported"
          accept=".json,application/json"
          files={files}
          onFilesChange={(next) => void read(next)}
        />
        {result &&
          ("error" in result ? (
            <Alert tone="danger" title="The file is not a scene">
              {result.error}
            </Alert>
          ) : (
            <Alert tone="success" title={result.scene.name}>
              {result.scene.objects.length} objects, {result.scene.materials.length} materials,{" "}
              {result.scene.tracks.length} animated channels
            </Alert>
          ))}
      </div>
    </Dialog>
  );
}
