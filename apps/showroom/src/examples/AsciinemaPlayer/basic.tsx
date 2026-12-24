import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/react";
import "@cofob/design-system-asciinema-player/styles.css";

export function AsciinemaPlayerExample() {
  return (
    <AsciinemaPlayer
      source="/asciinema/design-system-demo.cast"
      label="Checks"
      options={{ poster: "npt:2" }}
    />
  );
}
