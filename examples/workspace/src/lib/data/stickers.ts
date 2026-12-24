import {
  PhSilver001,
  PhSilver011,
  PhSilver016,
  PhSilver021,
  PhSilver034,
  PhSilver040,
} from "@cofob/design-system-stickers/svelte/ph-silver";

/** The images load from sticks.cfb.wtf. */
export const stickers: { id: string; alt: string; component: typeof PhSilver001 }[] = [
  { id: "034", alt: "Fox that winks", component: PhSilver034 },
  { id: "016", alt: "Fox that laughs", component: PhSilver016 },
  { id: "001", alt: "Fox with an open mouth", component: PhSilver001 },
  { id: "011", alt: "White fox that licks its nose", component: PhSilver011 },
  { id: "040", alt: "Fox that looks at you", component: PhSilver040 },
  { id: "021", alt: "Fox that sleeps", component: PhSilver021 },
];

/** The authors of the pack ask for this link next to the stickers. */
export const stickerSource = "https://t.me/addstickers/PhSilver";
