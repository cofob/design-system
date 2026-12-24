import { AnimatedSticker } from "@cofob/design-system-react";
import { resolveAnimatedSticker, resolveStickerAsset } from "@cofob/design-system-stickers";
import { Suspense, use } from "react";
import type { files as stickerFiles } from "../data/sticker-files";
import { findSticker } from "../data/stickers";

interface StickerProps {
  id: string;
  playback?: "static";
}

type Files = typeof stickerFiles;
let files: Promise<Files> | undefined;
/** The files of all stickers load with the first one. Without a connection, the name replaces the picture. */
const loadStickers = () =>
  (files ??= import("../data/sticker-files").then(
    (module) => module.files,
    () => new Map() as Files,
  ));

function StickerFile({ id, playback }: StickerProps) {
  const file = use(loadStickers()).get(id);
  const label = findSticker(id)?.label ?? "Sticker";
  if (!file) return label;
  return file.kind === "animated" ? (
    <AnimatedSticker sticker={resolveAnimatedSticker(file)} alt={label} playback={playback} />
  ) : (
    <img src={resolveStickerAsset(file)} alt={label} width={file.width} height={file.height} loading="lazy" />
  );
}

export const StickerPicture = (props: StickerProps) => (
  <Suspense>
    <StickerFile {...props} />
  </Suspense>
);
