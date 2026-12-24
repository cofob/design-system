import { createAsciinemaPlayerController } from "@cofob/design-system-asciinema-player";
import "@cofob/design-system-asciinema-player/styles.css";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

for (const figure of document.querySelectorAll<HTMLElement>("[data-recording]")) {
  const source = `${base}/recordings/${figure.dataset.recording}`;
  createAsciinemaPlayerController(figure, {
    source,
    fallbackHref: source,
    options: { poster: "npt:0:06", idleTimeLimit: 2 },
  });
}
