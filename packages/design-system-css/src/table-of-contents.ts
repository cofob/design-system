import {
  addListener,
  createAttributeStore,
  createCleanup,
  eventElement,
  ownerDocument,
  queryAll,
} from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface TableOfContentsControllerOptions {
  /** Set to false when a framework renders `aria-current` from `onActiveChange`. */
  reflectActive?: boolean;
  /** Receives the ID of the section being read, or null before the first section. */
  onActiveChange?: (id: string | null) => void;
}

export interface TableOfContentsController extends Controller {
  getActiveId(): string | null;
}

interface SectionRecord {
  id: string;
  link: HTMLAnchorElement;
  heading: HTMLElement;
}

// A heading becomes current once it passes 30% of the scrollport.
const ACTIVATION_LINE = 0.3;

function fragmentId(link: HTMLAnchorElement): string | null {
  const href = link.getAttribute("href") ?? "";
  if (!href.startsWith("#") || href.length === 1) return null;
  try {
    return decodeURIComponent(href.slice(1));
  } catch {
    return href.slice(1);
  }
}

function scrollContainer(element: HTMLElement): HTMLElement | null {
  const document = ownerDocument(element);
  const view = document.defaultView;
  for (
    let parent = element.parentElement;
    parent && parent !== document.body;
    parent = parent.parentElement
  ) {
    if (parent === document.documentElement) return null;
    const overflow = view?.getComputedStyle(parent).overflowY;
    if (overflow !== "auto" && overflow !== "scroll") continue;
    // Hidden containers have no size yet, so trust their overflow style.
    if (parent.clientHeight === 0 || parent.scrollHeight > parent.clientHeight) return parent;
  }
  return null;
}

/** Marks the link of the section being read. The links stay plain anchors without it. */
export function createTableOfContentsController(
  root: HTMLElement,
  options: TableOfContentsControllerOptions = {},
): TableOfContentsController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const document = ownerDocument(root);
  const view = document.defaultView;
  const reflectActive = options.reflectActive ?? true;

  const readSections = () =>
    queryAll<HTMLAnchorElement>(root, "a[href^='#']").flatMap((link): SectionRecord[] => {
      const id = fragmentId(link);
      const heading = id === null ? null : document.getElementById(id);
      return id !== null && heading ? [{ id, link, heading }] : [];
    });
  const pageScroller = document.scrollingElement ?? document.documentElement;
  let sections = readSections();
  let container: HTMLElement | null = null;
  let scroller: Element = pageScroller;
  const passed = new Set<Element>();
  let requested = -1;
  let wasAtEnd = false;
  let activeId: string | null = null;
  let activeLink: HTMLAnchorElement | null = null;

  const revealLink = (link: HTMLElement) => {
    // The links can scroll by themselves or in a side column, but must not scroll the sections.
    const area = root.scrollHeight > root.clientHeight ? root : scrollContainer(root);
    if (!area || sections.some(({ heading }) => area.contains(heading))) return;
    const bounds = area.getBoundingClientRect();
    const linkBounds = link.getBoundingClientRect();
    if (linkBounds.top < bounds.top) area.scrollTop -= bounds.top - linkBounds.top;
    else if (linkBounds.bottom > bounds.bottom) area.scrollTop += linkBounds.bottom - bounds.bottom;
  };
  const activate = (section: SectionRecord | undefined) => {
    const nextId = section?.id ?? null;
    const nextLink = section?.link ?? null;
    if (nextId === activeId && nextLink === activeLink) return;
    const changed = nextId !== activeId;
    activeId = nextId;
    activeLink = nextLink;
    if (reflectActive) {
      for (const candidate of sections) {
        attributes.set(candidate.link, "aria-current", candidate === section ? "location" : null);
      }
    }
    if (!changed) return;
    if (section) revealLink(section.link);
    options.onActiveChange?.(activeId);
  };
  const isAtEnd = () => scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
  const update = () => {
    let index = -1;
    sections.forEach((section, position) => {
      if (passed.has(section.heading)) index = position;
    });
    const atEnd = isAtEnd();
    if (wasAtEnd && !atEnd) requested = -1;
    wasAtEnd = atEnd;
    // Short final sections cannot reach the activation line, so at the end of the page the link that
    // was followed decides, and otherwise the last section.
    if (atEnd) {
      const scrolled = scroller.scrollTop > 0;
      if (requested >= (scrolled ? Math.max(index, 0) : 0)) index = requested;
      else if (scrolled) index = sections.length - 1;
    }
    activate(sections[index]);
  };
  const request = (id: string | null) => {
    const index = sections.findIndex((section) => section.id === id);
    if (index < 0) return;
    requested = index;
    update();
  };

  if (view && typeof view.IntersectionObserver === "function") {
    // A followed link stops its heading below the scroll offset, which can be lower than the line.
    const bottomMargin = () => {
      const height = scroller.clientHeight;
      const padding = view.getComputedStyle(scroller).scrollPaddingTop;
      const offset = (parseFloat(padding) || 0) * (padding.endsWith("%") ? height / 100 : 1);
      const margins = sections.map(
        ({ heading }) => parseFloat(view.getComputedStyle(heading).scrollMarginTop) || 0,
      );
      const landing = Math.ceil(offset + Math.max(...margins)) + 1;
      return landing > height * ACTIVATION_LINE && landing < height
        ? `-${height - landing}px`
        : `-${100 - ACTIVATION_LINE * 100}%`;
    };
    let observer: IntersectionObserver | undefined;
    let observedMargin = "";
    const observe = () => {
      if (sections.length === 0) return;
      const margin = bottomMargin();
      if (margin === observedMargin) return;
      observedMargin = margin;
      observer?.disconnect();
      observer = new view.IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) passed.add(entry.target);
            else passed.delete(entry.target);
          }
          update();
        },
        // The large top margin keeps every heading above the line intersecting, however far it has been
        // scrolled away.
        { root: container, rootMargin: `1000000px 0px ${margin} 0px` },
      );
      for (const { heading } of sections) observer.observe(heading);
    };
    cleanup.add(addListener(view, "resize", observe));

    let frame = 0;
    const handleScroll = () => {
      if (frame) return;
      frame = view.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    cleanup.add(() => view.cancelAnimationFrame(frame));
    const handleScrollEnd = () => {
      if (!isAtEnd()) requested = -1;
    };
    let disconnect = () => {};
    const connect = () => {
      disconnect();
      container = sections[0] ? scrollContainer(sections[0].heading) : null;
      scroller = container ?? pageScroller;
      passed.clear();
      observedMargin = "";
      observe();
      const target = container ?? document;
      const removeScroll = addListener(target, "scroll", handleScroll, { passive: true });
      const removeScrollEnd = addListener(target, "scrollend", handleScrollEnd);
      disconnect = () => {
        observer?.disconnect();
        removeScroll();
        removeScrollEnd();
      };
    };
    connect();
    cleanup.add(() => disconnect());

    // The page can add, replace, or remove headings later.
    let refreshFrame = 0;
    const refresh = () => {
      refreshFrame = 0;
      const next = readSections();
      if (
        next.length === sections.length &&
        next.every(
          ({ link, heading }, index) =>
            link === sections[index]?.link && heading === sections[index]?.heading,
        )
      )
        return;
      const requestedId = sections[requested]?.id;
      if (reflectActive)
        for (const { link } of sections)
          if (!next.some((section) => section.link === link)) attributes.set(link, "aria-current", null);
      sections = next;
      requested = sections.findIndex(({ id }) => id === requestedId);
      connect();
      if (sections.length === 0) activate(undefined);
    };
    const mutationObserver = new view.MutationObserver(() => {
      refreshFrame ||= view.requestAnimationFrame(refresh);
    });
    mutationObserver.observe(document.documentElement, {
      attributeFilter: ["id", "href"],
      childList: true,
      subtree: true,
    });
    cleanup.add(() => {
      mutationObserver.disconnect();
      view.cancelAnimationFrame(refreshFrame);
    });
    cleanup.add(
      addListener(root, "click", (event) => {
        const link = eventElement(event)?.closest<HTMLAnchorElement>("a[href^='#']");
        if (link) request(fragmentId(link));
      }),
    );
    cleanup.add(
      addListener(view, "hashchange", () => {
        const hash = view.location.hash;
        request(sections.find(({ link }) => link.hash === hash)?.id ?? null);
      }),
    );
    requested = sections.findIndex(({ link }) => link.hash !== "" && link.hash === view.location.hash);
  }

  return {
    getActiveId: () => activeId,
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
