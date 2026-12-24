import { addListener, createAttributeStore, createCleanup } from "./internal/dom.js";
import type { Controller } from "./types.js";

/**
 * Receives files that a person pastes in a message form, or drops on it or on the Panel around it. The form has
 * `data-dragging="true"` while files are over that area.
 */
export function createFileDropController(form: HTMLElement, onFiles: (files: File[]) => void): Controller {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const area = form.closest<HTMLElement>(".cf-panel") ?? form;
  const setDragging = (dragging: boolean) => attributes.set(form, "data-dragging", dragging ? "true" : null);
  const hasFiles = (event: Event) => (event as DragEvent).dataTransfer?.types.includes("Files") ?? false;

  for (const type of ["dragenter", "dragover"]) {
    cleanup.add(
      addListener(area, type, (event) => {
        if (event.defaultPrevented || !hasFiles(event)) return;
        event.preventDefault();
        (event as DragEvent).dataTransfer!.dropEffect = "copy";
        setDragging(true);
      }),
    );
  }
  cleanup.add(
    addListener(area, "dragleave", (event) => {
      const next = (event as DragEvent).relatedTarget as Node | null;
      if (!next || !area.contains(next)) setDragging(false);
    }),
  );
  cleanup.add(
    addListener(area, "drop", (event) => {
      setDragging(false);
      if (event.defaultPrevented || !hasFiles(event)) return;
      event.preventDefault();
      const files = Array.from((event as DragEvent).dataTransfer!.files);
      if (files.length > 0) onFiles(files);
    }),
  );
  cleanup.add(
    addListener(form, "paste", (event) => {
      const files = Array.from((event as ClipboardEvent).clipboardData?.files ?? []);
      // Office applications add a picture of the copied text.
      if (files.length === 0 || (event as ClipboardEvent).clipboardData?.types.includes("text/plain")) return;
      event.preventDefault();
      onFiles(files);
    }),
  );
  return {
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
