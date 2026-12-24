import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/react";
import "@cofob/design-system-asciinema-player/styles.css";

const source = {
  data: [
    { version: 2, width: 60, height: 4 },
    [0.2, "o", "$ npm test\r\n"],
    [1.2, "o", "214 tests passed\r\n"],
  ],
};

export function AsciinemaPlayerDataExample() {
  return <AsciinemaPlayer source={source} options={{ poster: "npt:2" }} label="Tests" />;
}
