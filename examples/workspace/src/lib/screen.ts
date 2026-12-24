import { MediaQuery } from "svelte/reactivity";

/** One pane at a time. The sidebar is a drawer from the same width. */
export const phone = new MediaQuery("width < 48rem");
/** Space for the panel of a channel. */
export const medium = new MediaQuery("width >= 80rem");
/** Space for the details of a task, a file, or a note. */
export const wide = new MediaQuery("width >= 100rem");
