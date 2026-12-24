import { useState } from "react";
import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/react";
import "@cofob/design-system-asciinema-player/styles.css";
import { Stack, Text } from "@cofob/design-system-react";

const labels = {
  loadingTitle: "Loading the recording",
  errorTitle: "Recording unavailable",
  fallbackLink: "Download the recording",
};

export function AsciinemaPlayerLoadingExample() {
  const [status, setStatus] = useState("Loading");

  return (
    <Stack gap="sm">
      <AsciinemaPlayer
        source="/asciinema/design-system-demo.cast"
        label="Checks with a fallback"
        options={{ poster: "npt:1" }}
        fallbackHref="/asciinema/design-system-demo.cast"
        labels={labels}
        onPlayerReady={() => setStatus("Ready")}
        onPlayerLoadError={() => setStatus("Failed")}
      />
      <Text>Player: {status}</Text>
    </Stack>
  );
}
