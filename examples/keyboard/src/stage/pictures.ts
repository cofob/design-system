import type { Configuration } from "../config/options";
import { KeyboardView, type Pose } from "./view";

const WIDTH = 1620;
const HEIGHT = 1080;
const inset: Pose["inset"] = { left: 0.03, right: 0.03, top: 0.03, bottom: 0.03 };

export const pictures: { id: string; caption: string; pose: Pose }[] = [
  {
    id: "above",
    caption: "From above",
    pose: { yaw: 0, pitch: 88, zoom: 0.95, target: [0, 0, -8], explode: 0, inset },
  },
  {
    id: "thumbs",
    caption: "Thumb keys of the left half",
    pose: { yaw: -8, pitch: 40, zoom: 2.9, target: "thumbs", explode: 0, inset },
  },
  {
    id: "back",
    caption: "From behind",
    pose: { yaw: 158, pitch: 24, zoom: 1, target: [0, 8, 0], explode: 0, inset },
  },
  {
    id: "engraving",
    caption: "Left plate",
    pose: { yaw: -24, pitch: 40, zoom: 2.8, target: "engraving", explode: 0, inset },
  },
];

/** Draws all pictures with a second canvas and returns their URLs. */
export async function drawPictures(config: Configuration, dark: boolean): Promise<string[]> {
  const canvas = new OffscreenCanvas(WIDTH, HEIGHT);
  const view = new KeyboardView(canvas);
  try {
    view.setDark(dark);
    view.configure(config);
    const urls: string[] = [];
    for (const { pose } of pictures) {
      view.drawPicture(pose);
      const picture = await createImageBitmap(canvas);
      urls.push(await addBackground(picture, dark));
      picture.close();
    }
    return urls;
  } finally {
    view.destroy();
    view.loseContext();
  }
}

/** The canvas of the keyboard is transparent, but a saved picture needs the color of the page. */
async function addBackground(picture: ImageBitmap, dark: boolean) {
  const canvas = new OffscreenCanvas(WIDTH, HEIGHT);
  const context = canvas.getContext("2d")!;
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--cf-color-canvas");
  if (dark) context.fillStyle = "#111113";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.drawImage(picture, 0, 0);
  return URL.createObjectURL(await canvas.convertToBlob({ type: "image/jpeg", quality: 0.9 }));
}
