import { useState } from "react";
import { FileUpload, type FileUploadState } from "@cofob/design-system-react";

const files = ["interview.mp3", "notes.txt", "video.mp4"].map((name) => new File(["Content"], name));
const initialStates: FileUploadState[] = [
  { progress: 60 },
  { progress: 100 },
  { error: "The connection was lost." },
];

export function FileUploadStatesExample() {
  const [states, setStates] = useState(new Map(files.map((file, index) => [file, initialStates[index]])));

  return (
    <FileUpload
      label="Recordings"
      name="recordings"
      multiple
      defaultFiles={files}
      getFileState={(file) => states.get(file)}
      onRetry={(file) => setStates(new Map(states).set(file, { progress: 10 }))}
    />
  );
}
