import { useState } from "react";
import type { Player } from "@cofob/design-system-asciinema-player";
import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/react";
import "@cofob/design-system-asciinema-player/styles.css";
import { Button, Inline, Stack } from "@cofob/design-system-react";

export function AsciinemaPlayerControlExample() {
  const [player, setPlayer] = useState<Player>();

  return (
    <Stack gap="sm">
      <AsciinemaPlayer
        source="/asciinema/design-system-demo.cast"
        options={{ controls: false, poster: "npt:0.5" }}
        label="Controlled checks"
        onPlayerReady={setPlayer}
      />
      <Inline gap="sm">
        <Button size="sm" onClick={() => player?.play()}>
          Play
        </Button>
        <Button size="sm" variant="secondary" onClick={() => player?.pause()}>
          Pause
        </Button>
        <Button size="sm" variant="secondary" onClick={() => player?.seek("100%")}>
          Skip to the end
        </Button>
      </Inline>
    </Stack>
  );
}
