// The page in the web view. The application sends the first message with a port. The port is only in this module.
import { create } from "asciinema-player";

const root = document.querySelector(".cf-asciinema-player");

addEventListener("message", ({ data, ports: [port] }) => start(JSON.parse(data), port), { once: true });

function start({ label, options, style }, port) {
  const send = (event, value) => port.postMessage(JSON.stringify({ event, value }));
  // The styles need Chrome 111.
  if (!CSS.supports("color", "color-mix(in srgb, red, blue)")) {
    send("error");
    return;
  }
  setStyle(style);
  root.ariaLabel = label;
  let player;
  try {
    player = create("recording", root, { ...options, theme: "cofob" });
  } catch {
    send("error");
    return;
  }
  player.addEventListener("playing", () => send("playing", true));
  player.addEventListener("pause", () => send("playing", false));
  player.addEventListener("ended", () => send("playing", false));
  port.onmessage = ({ data }) => {
    const { command, value } = JSON.parse(data);
    if (command === "play") player.play();
    if (command === "pause") player.pause();
    if (command === "seek") player.seek(value);
    if (command === "style") setStyle(value);
  };
  new ResizeObserver(() => send("height", root.getBoundingClientRect().height)).observe(root);
  send("ready");
}

/** The theme and the density. */
function setStyle(style) {
  Object.assign(document.documentElement.dataset, style);
}
