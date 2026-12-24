const defaultLinkProtocols: readonly string[] = ["http", "https", "mailto", "tel"];
const imageSchemes = new Set(["http", "https", "blob"]);
const imageData = /^data:image\/(?:avif|gif|jpeg|png|webp)[;,]/iu;

/** The scheme that a browser reads, which ignores spaces and control characters. */
function schemeOf(url: string): string | undefined {
  // eslint-disable-next-line no-control-regex
  const compact = url.replaceAll(/[\u0000-\u0020\u007f-\u00a0]/gu, "");
  return /^([a-z][a-z0-9+.-]*):/iu.exec(compact)?.[1]?.toLowerCase();
}

export function isSafeLinkUrl(url: string, protocols = defaultLinkProtocols): boolean {
  const scheme = schemeOf(url);
  return (
    scheme === undefined || protocols.some((protocol) => protocol.toLowerCase().replace(/:$/u, "") === scheme)
  );
}

export function isSafeImageUrl(url: string): boolean {
  if (!url.trim()) return false;
  const scheme = schemeOf(url);
  return scheme === undefined || imageSchemes.has(scheme) || imageData.test(url.trim());
}

/** Encodes the characters that end a URL in Markdown. */
export function encodeUrl(url: string): string {
  return url.trim().replaceAll(/[\s<>"\\]/gu, (character) => encodeURIComponent(character));
}

/** Completes a typed link: `example.com` and `name@example.com` are usually meant as absolute URLs. */
export function completeLinkUrl(input: string, protocols?: readonly string[]): string | null {
  let url = input.trim();
  if (!url) return null;
  if (/^[^\s/:@]+@[^\s/:@]+\.[^\s/:@]+$/u.test(url)) url = `mailto:${url}`;
  else if (isSafeLinkUrl(url, protocols) && /^(?:[\w-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]|$)/iu.test(url))
    url = `https://${url}`;
  return isSafeLinkUrl(url, protocols) ? encodeUrl(url) : null;
}
