/**
 * Files, photos, and voice messages of the user. They are in IndexedDB, because localStorage is too small. If the
 * browser does not permit that, they stay in memory until the page closes.
 */
import { useEffect, useState } from "react";
import { createVoiceFile } from "../data/voice";
import type { Voice } from "../types";

const PREFIX = "file:";
const memory = new Map<string, Blob>();
const urls = new Map<string, string>();
let database: Promise<IDBDatabase> | undefined;

const open = () =>
  (database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("messenger", 2);
    request.onupgradeneeded = () => {
      // Version 1 had another format.
      if (request.result.objectStoreNames.contains("files")) request.result.deleteObjectStore("files");
      request.result.createObjectStore("files");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));

async function run<Result>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result | undefined> {
  try {
    const transaction = (await open()).transaction("files", mode);
    const request = action(transaction.objectStore("files"));
    return await new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } catch {
    return undefined;
  }
}

/** A private window of Safari saves no Blob, but it saves the bytes. */
interface SavedFile {
  type: string;
  data: ArrayBuffer;
}

/** Saves a file and returns its source for a message. */
export function saveFile(file: Blob): string {
  const source = PREFIX + crypto.randomUUID();
  memory.set(source, file);
  void file
    .arrayBuffer()
    .then((data) => run("readwrite", (store) => store.put({ type: file.type, data }, source)));
  return source;
}

export async function clearFiles(): Promise<void> {
  memory.clear();
  await run("readwrite", (store) => store.clear());
}

async function load(source: string): Promise<string> {
  const saved = memory.has(source)
    ? undefined
    : await run<SavedFile>("readonly", (store) => store.get(source));
  const file = saved ? new Blob([saved.data], { type: saved.type }) : memory.get(source);
  const url = file ? URL.createObjectURL(file) : "";
  urls.set(source, url);
  return url;
}

/** URL of a source that is available now. The files of the data are part of the site. */
export function getUrl(source: string): string | undefined {
  return source.startsWith(PREFIX) ? urls.get(source) : import.meta.env.BASE_URL + source;
}

/** URLs of the sources. A file of the user has an empty URL until it is loaded. */
export function useUrls(sources: readonly string[]): string[] {
  const [, update] = useState(0);
  const key = sources.join(" ");
  useEffect(() => {
    let active = true;
    const missing = key.split(" ").filter((source) => source && getUrl(source) === undefined);
    if (missing.length > 0)
      void Promise.all(missing.map(load)).then(() => active && update((count) => count + 1));
    return () => {
      active = false;
    };
  }, [key]);
  return sources.map((source) => getUrl(source) ?? "");
}

export function useVoiceUrl(voice: Voice): string {
  const [url = ""] = useUrls([voice.src]);
  if (!voice.src.startsWith("voice:")) return url;
  const known = urls.get(voice.src) ?? URL.createObjectURL(createVoiceFile(voice));
  urls.set(voice.src, known);
  return known;
}

/** Size of the saved files in bytes. */
export async function measureFiles(): Promise<number> {
  const files = await run<SavedFile[]>("readonly", (store) => store.getAll());
  const sizes = files?.map(({ data }) => data.byteLength) ?? Array.from(memory.values(), ({ size }) => size);
  return sizes.reduce((sum, size) => sum + size, 0);
}
