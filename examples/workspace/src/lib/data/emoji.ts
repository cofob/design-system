import type { ImageSource } from "@cofob/design-system-svelte";

const cloud = '<path fill="#94a3b8" d="M9 20a5 5 0 0 1 .6-10A7 7 0 0 1 23 11.5a4.3 4.3 0 0 1 0 8.5z"/>';

const shapes: Record<string, string> = {
  sun: '<circle cx="16" cy="16" r="7" fill="#f59e0b"/><path stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round" d="M16 3v3m0 20v3M3 16h3m20 0h3M7 7l2 2m14 14 2 2m0-18-2 2M9 23l-2 2"/>',
  rain: `${cloud}<path stroke="#0284c7" stroke-width="2.5" stroke-linecap="round" d="m11 23-1.5 4m7-4L15 27m7-4-1.5 4"/>`,
  storm: `${cloud}<path fill="#f59e0b" d="m17 18-5 7h3.5L14 30l6-7.5h-3.5L19 18z"/>`,
  snow: `${cloud}<path stroke="#38bdf8" stroke-width="3" stroke-linecap="round" d="M10 25h.01M16 27h.01M22 25h.01"/>`,
  wind: '<path fill="none" stroke="#0284c7" stroke-width="2.5" stroke-linecap="round" d="M4 12h15a4 4 0 1 0-4-4M4 17h21a4 4 0 1 1-4 4M4 22h9"/>',
};

export const emojiNames = Object.keys(shapes);

/** Own emoji of the team. In a message, `:sun:` shows one. */
export function emojiImage(name: string): ImageSource {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${shapes[name]}</svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt: name, width: 32, height: 32 };
}
