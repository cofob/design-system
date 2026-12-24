/** Links to places in this page, to other pages of the site, to other sites, and to files work. */
function isExampleAddress(link: HTMLAnchorElement): boolean {
  if (link.getAttribute("href")!.startsWith("#") || link.hasAttribute("download")) return false;
  if (!link.protocol.startsWith("http") || link.host !== location.host) return false;
  if (link.pathname === location.pathname) return link.search !== location.search;
  return ![...document.links].some(
    (other) =>
      !other.closest("[data-live-preview]") && (other as HTMLAnchorElement).pathname === link.pathname,
  );
}

/** Many addresses in the examples do not exist on this site. They must not replace the page. */
export function keepPage(): void {
  // The handlers of the examples run first.
  addEventListener("click", (event) => {
    const link =
      event.target instanceof Element &&
      event.target.closest<HTMLAnchorElement>("[data-live-preview] a[href]:not(svg *)");
    if (link && isExampleAddress(link)) event.preventDefault();
  });
  addEventListener("submit", (event) => {
    const form = event.target as HTMLFormElement;
    if (!form.closest("[data-live-preview]")) return;
    const method = event.submitter?.getAttribute("formmethod") ?? form.getAttribute("method");
    if (method?.toLowerCase() !== "dialog") event.preventDefault();
  });
}
