import { useState } from "react";
import { Button, VoiceRecorder } from "@cofob/design-system-react";

const labels = {
  recorder: "Sprachnachricht",
  waiting: "Warten auf das Mikrofon",
  cancel: "Abbrechen",
  send: "Senden",
  unavailable: "Das Mikrofon ist nicht verfügbar.",
};

export function VoiceRecorderLabelsExample() {
  const [recording, setRecording] = useState(false);
  return recording ? (
    <VoiceRecorder lang="de" labels={labels} onCancel={() => setRecording(false)} />
  ) : (
    <Button lang="de" onClick={() => setRecording(true)}>
      Aufnehmen
    </Button>
  );
}
