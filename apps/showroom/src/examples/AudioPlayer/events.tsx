import { useState } from "react";
import { AudioPlayer, Stack, Text } from "@cofob/design-system-react";

export function AudioPlayerEventsExample() {
  const [status, setStatus] = useState("Not started");

  return (
    <Stack gap="sm">
      <AudioPlayer
        src="/audio/buzzer.wav"
        audioProps={{ onPlay: () => setStatus("Playing"), onEnded: () => setStatus("Finished") }}
      />
      <Text>{status}</Text>
    </Stack>
  );
}
