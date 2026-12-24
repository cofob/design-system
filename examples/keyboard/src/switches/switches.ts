export type SwitchType = "Linear" | "Tactile" | "Clicky";

export interface KeySwitch {
  id: string;
  name: string;
  type: SwitchType;
  description: string;
  color: string;
  /** Millimeters. */
  actuation: number;
  travel: number;
  /** Gram-force at the actuation point and at the end of the travel. */
  force: number;
  bottomForce: number;
  /** Height of the tactile bump in gram-force. */
  bump: number;
  /** Measured at 30 cm. */
  loudness: number;
  pricePerKey: number;
  sound: { body: number; click: number; damping: number };
}

export const switches: KeySwitch[] = [
  {
    id: "linear-45",
    name: "Linear 45",
    type: "Linear",
    description: "Even force, no bump",
    color: "#b4483c",
    actuation: 1.9,
    travel: 4,
    force: 45,
    bottomForce: 60,
    bump: 0,
    loudness: 48,
    pricePerKey: 0.42,
    sound: { body: 210, click: 0, damping: 0.05 },
  },
  {
    id: "linear-60",
    name: "Linear 60",
    type: "Linear",
    description: "Even force, heavier spring",
    color: "#3b3b40",
    actuation: 2,
    travel: 4,
    force: 60,
    bottomForce: 80,
    bump: 0,
    loudness: 50,
    pricePerKey: 0.42,
    sound: { body: 175, click: 0, damping: 0.06 },
  },
  {
    id: "silent-50",
    name: "Silent 50",
    type: "Linear",
    description: "Rubber stops at both ends",
    color: "#c9b8c4",
    actuation: 1.8,
    travel: 3.6,
    force: 50,
    bottomForce: 64,
    bump: 0,
    loudness: 34,
    pricePerKey: 0.58,
    sound: { body: 120, click: 0, damping: 0.02 },
  },
  {
    id: "tactile-55",
    name: "Tactile 55",
    type: "Tactile",
    description: "Small bump at the actuation point",
    color: "#7a5a3c",
    actuation: 2,
    travel: 4,
    force: 55,
    bottomForce: 62,
    bump: 12,
    loudness: 51,
    pricePerKey: 0.45,
    sound: { body: 230, click: 0.12, damping: 0.05 },
  },
  {
    id: "tactile-67",
    name: "Tactile 67",
    type: "Tactile",
    description: "Large bump at the start of the travel",
    color: "#7fa6c4",
    actuation: 1.6,
    travel: 3.5,
    force: 67,
    bottomForce: 70,
    bump: 26,
    loudness: 54,
    pricePerKey: 0.62,
    sound: { body: 190, click: 0.2, damping: 0.07 },
  },
  {
    id: "clicky-60",
    name: "Clicky 60",
    type: "Clicky",
    description: "Bump with a click on the way down and up",
    color: "#2f6fa8",
    actuation: 2.2,
    travel: 4,
    force: 60,
    bottomForce: 66,
    bump: 20,
    loudness: 64,
    pricePerKey: 0.45,
    sound: { body: 260, click: 1, damping: 0.04 },
  },
];

export function getSwitch(id: string) {
  return switches.find((item) => item.id === id) ?? switches[0];
}

/** Force in gram-force at a travel in millimeters, from the values of the data sheet. */
export function getForce(item: KeySwitch, travel: number) {
  const { actuation, force, bottomForce, bump } = item;
  const end = item.travel - 0.12;
  const rate = (bottomForce - (force - bump / 2)) / (end - actuation);
  const spring = force - bump / 2 + rate * (travel - actuation);
  // The bump rises slowly and falls quickly. A click has the sharpest fall.
  const peak = actuation - 0.35;
  const width = travel < peak ? 0.42 : item.type === "Clicky" ? 0.12 : 0.24;
  const contact = Math.min(1, travel / 0.12);
  const bottom = Math.max(0, travel - end) * 420;
  return contact * (spring + bump * Math.exp(-(((travel - peak) / width) ** 2)) + bottom);
}
