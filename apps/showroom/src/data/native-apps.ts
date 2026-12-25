import type { ImageMetadata } from "astro";
import { nativeSetup, platformFolder } from "../native/setup";
import apps from "./native/apps.json";

interface NativeAppPlatform {
  title: string;
  /** The folder in the repository. */
  path: string;
  /** The stored pictures of the tests. */
  light?: ImageMetadata;
  dark?: ImageMetadata;
}

const readmes = Object.keys(import.meta.glob("../../../../examples/native/*/*/README.md"));
const pictures = Object.entries(
  import.meta.glob<ImageMetadata>(
    "../../../../examples/native/*/*/**/{pictures,screenshots,Baselines,Snapshots}/**/*.{png,webp}",
    { eager: true, import: "default" },
  ),
);

function readPlatform(app: string, setup: (typeof nativeSetup)[number]): NativeAppPlatform | undefined {
  const path = `examples/native/${platformFolder(setup)}/${app}`;
  if (!readmes.some((file) => file.endsWith(`/${path}/README.md`))) return undefined;
  const picture = (mode: string) =>
    pictures.find(([file]) => file.includes(`/${path}/`) && file.split("/").at(-1)?.includes(mode))?.[1];
  return { title: setup.title, path, light: picture("light"), dark: picture("dark") };
}

/** The example apps with the platforms that have them. A new folder in examples/native appears without a change here. */
export const nativeApps = apps
  .map((app) => ({ ...app, platforms: nativeSetup.flatMap((setup) => readPlatform(app.id, setup) ?? []) }))
  .filter(({ platforms }) => platforms.length > 0);
