import { createId } from "../store/actions";
import { saveFile } from "../store/files";
import type { Content } from "../types";

/** A file in the composer. */
export interface Upload {
  id: string;
  file: File;
  thumbnail?: string;
}

/** Larger files would fill the storage of the browser. */
const MAX_SIZE = 25_000_000;

export function createUploads(files: readonly File[]): { uploads: Upload[]; tooLarge: number } {
  const accepted = files.filter(({ size }) => size <= MAX_SIZE);
  return {
    uploads: accepted.map((file) => ({
      id: createId(),
      file,
      ...(file.type.startsWith("image/") && { thumbnail: URL.createObjectURL(file) }),
    })),
    tooLarge: files.length - accepted.length,
  };
}

export const removeUpload = ({ thumbnail }: Upload) => thumbnail && URL.revokeObjectURL(thumbnail);

async function readPhoto(file: File) {
  const { width, height } = await createImageBitmap(file);
  return { src: saveFile(file), width, height, alt: file.name };
}

/** Photos become an album, one video a player, and the others a list of files. */
export async function toContent(uploads: readonly Upload[]): Promise<Content> {
  const photos: Awaited<ReturnType<typeof readPhoto>>[] = [];
  const files: File[] = [];
  for (const { file } of uploads) {
    // The browser cannot show each image format.
    const photo = file.type.startsWith("image/") ? await readPhoto(file).catch(() => null) : null;
    if (photo) photos.push(photo);
    else files.push(file);
  }
  const video = files.length === 1 && files[0]!.type.startsWith("video/") ? files.pop()! : undefined;
  return {
    ...(photos.length > 0 && { photos }),
    ...(video && { video: { src: saveFile(video), label: video.name, duration: 0 } }),
    ...(files.length > 0 && {
      files: files.map((file) => ({ id: createId(), name: file.name, size: file.size, src: saveFile(file) })),
    }),
  };
}
