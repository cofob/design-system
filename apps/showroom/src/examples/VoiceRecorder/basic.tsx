import { useState } from "react";
import { AudioPlayer, Button, VoiceRecorder, type VoiceRecording } from "@cofob/design-system-react";

export function VoiceRecorderBasicExample() {
  const [recording, setRecording] = useState(false);
  const [voice, setVoice] = useState<VoiceRecording & { src: string }>();
  if (recording)
    return (
      <VoiceRecorder
        onCancel={() => setRecording(false)}
        onSend={(result) => {
          setRecording(false);
          setVoice({ ...result, src: URL.createObjectURL(result.blob) });
        }}
      />
    );
  return (
    <>
      <Button onClick={() => setRecording(true)}>Record</Button>
      {voice ? <AudioPlayer src={voice.src} durationHint={voice.duration} waveform={voice.waveform} /> : null}
    </>
  );
}
