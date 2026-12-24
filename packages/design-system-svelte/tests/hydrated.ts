import type { Component } from "svelte";
import { Disclosure, MessageComposer, NumberField, Select } from "../src/lib/index.js";

const options = [
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

/** Components with the props of their markup in `server-markup`. */
export const hydrated = {
  Disclosure: [Disclosure, { heading: "Details" }],
  MessageComposer: [MessageComposer, {}],
  NumberField: [NumberField, { label: "Guests", defaultValue: 2, max: 5 }],
  Select: [Select, { label: "Role", placeholder: "Select a role", options, defaultValue: "editor" }],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} satisfies Record<string, [Component<any, any, any>, Record<string, unknown>]>;
