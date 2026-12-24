export const defaultLinkProtocols: readonly string[] = ["http", "https", "mailto", "tel"];
export const defaultImageProtocols: readonly string[] = ["http", "https"];

// Browsers ignore control characters and spaces around and inside a protocol, so `java\nscript:` runs.
// eslint-disable-next-line no-control-regex
const ignoredCharacters = /[\u0000-\u0020\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/gu;

/** Browsers read a backslash as a slash in the URLs of websites. */
function startsWithHost(compact: string): boolean {
  return /^[\\/]{2}/u.test(compact);
}

export function isAllowedUrl(url: string, protocols: readonly string[]): boolean {
  const allowed = protocols.map((protocol) => protocol.toLowerCase().replace(/:$/u, ""));
  const compact = url.replace(ignoredCharacters, "");
  if (startsWithHost(compact)) return allowed.includes("https") || allowed.includes("http");
  // Everything before a colon in the first path segment counts as a protocol, valid or not.
  const protocol = /^([^:/?#\\]*):/u.exec(compact)?.[1];
  return protocol === undefined || allowed.includes(protocol.toLowerCase());
}

export function isExternalUrl(url: string): boolean {
  const compact = url.replace(ignoredCharacters, "");
  return startsWithHost(compact) || /^https?:/iu.test(compact);
}
