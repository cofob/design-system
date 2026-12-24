import type { LayoutId } from "../layout/layout";
import type { LettersId } from "../layout/legends";

export type MaterialId = "aluminum" | "wood" | "nylon";
export type ProfileId = "sculpted" | "uniform" | "flat";
export type LegendsId = "center" | "corner" | "front" | "none";
export type CableId = "straight" | "coiled" | "wireless";

export interface Configuration {
  layout: LayoutId;
  material: MaterialId;
  /** ID in `caseColors[material]`. */
  color: string;
  tent: number;
  knob: boolean;
  profile: ProfileId;
  keycaps: string;
  legends: LegendsId;
  letters: LettersId;
  switch: string;
  cable: CableId;
  cableColor: string;
  engraving: string;
}

export const defaultConfiguration: Configuration = {
  layout: "42",
  material: "aluminum",
  color: "silver",
  tent: 8,
  knob: true,
  profile: "sculpted",
  keycaps: "grey",
  legends: "center",
  letters: "qwerty",
  switch: "tactile-55",
  cable: "coiled",
  cableColor: "blue",
  engraving: "",
};

export const MAX_ENGRAVING = 20;

export const layouts = [
  { id: "36", label: "36 keys", price: 0, description: "5 columns, 3 rows, 3 thumb keys on each half" },
  { id: "42", label: "42 keys", price: 12, description: "6 columns, 3 rows, 3 thumb keys on each half" },
  { id: "56", label: "56 keys", price: 38, description: "6 columns, 4 rows, 4 thumb keys on each half" },
] as const satisfies readonly { id: LayoutId; label: string; price: number; description: string }[];

export const materials = [
  {
    id: "aluminum",
    label: "Aluminum",
    description: "Milled from 6061, bead-blasted, anodized",
    price: 96,
    weight: 640,
    weeks: 3,
  },
  {
    id: "wood",
    label: "Wood",
    description: "Milled from one board, hard wax oil",
    price: 118,
    weight: 390,
    weeks: 4,
  },
  {
    id: "nylon",
    label: "Nylon",
    description: "Laser-sintered PA12, dyed",
    price: 34,
    weight: 280,
    weeks: 1,
  },
] as const satisfies readonly {
  id: MaterialId;
  label: string;
  description: string;
  price: number;
  weight: number;
  weeks: number;
}[];

export interface Swatch {
  id: string;
  label: string;
  hex: string;
}

export const caseColors: Record<MaterialId, readonly Swatch[]> = {
  aluminum: [
    { id: "silver", label: "Silver", hex: "#c9ccd1" },
    { id: "black", label: "Black", hex: "#2a2b2f" },
    { id: "blue", label: "Blue", hex: "#36618c" },
    { id: "copper", label: "Copper", hex: "#b0694a" },
  ],
  wood: [
    { id: "walnut", label: "Walnut", hex: "#6b452e" },
    { id: "ash", label: "Ash", hex: "#cfae83" },
    { id: "cherry", label: "Cherry", hex: "#a5623d" },
  ],
  nylon: [
    { id: "white", label: "White", hex: "#e4e3df" },
    { id: "graphite", label: "Graphite", hex: "#3a3b3e" },
    { id: "green", label: "Green", hex: "#4d6b57" },
    { id: "orange", label: "Orange", hex: "#d2662c" },
  ],
};

export interface KeycapSet {
  id: string;
  label: string;
  letter: string;
  modifier: string;
  accent: string;
  legend: string;
  modifierLegend: string;
  accentLegend: string;
}

export const keycapSets: readonly KeycapSet[] = [
  {
    id: "grey",
    label: "Grey and blue",
    letter: "#e3e2dc",
    modifier: "#8d929a",
    accent: "#1673b1",
    legend: "#33363c",
    modifierLegend: "#17181b",
    accentLegend: "#ffffff",
  },
  {
    id: "charcoal",
    label: "Charcoal",
    letter: "#35363b",
    modifier: "#222327",
    accent: "#c9742f",
    legend: "#e9e6df",
    modifierLegend: "#c5c3bd",
    accentLegend: "#1c1510",
  },
  {
    id: "cream",
    label: "Cream and green",
    letter: "#efe6d0",
    modifier: "#4f7059",
    accent: "#c8a13c",
    legend: "#3d4b3f",
    modifierLegend: "#f1ead8",
    accentLegend: "#2c2712",
  },
  {
    id: "white",
    label: "White and red",
    letter: "#f3f3f1",
    modifier: "#d3d4d6",
    accent: "#c03a2f",
    legend: "#2a2a2c",
    modifierLegend: "#2a2a2c",
    accentLegend: "#ffffff",
  },
];

export const profiles = [
  { id: "sculpted", label: "Sculpted", description: "A different height and angle for each row", price: 54 },
  { id: "uniform", label: "Uniform", description: "The same round keycap in all rows", price: 48 },
  { id: "flat", label: "Flat", description: "Low keycaps, 3 mm less height", price: 40 },
] as const satisfies readonly { id: ProfileId; label: string; description: string; price: number }[];

export const legendPositions = [
  { id: "center", label: "Center" },
  { id: "corner", label: "Corner" },
  { id: "front", label: "Front" },
  { id: "none", label: "None" },
] as const satisfies readonly { id: LegendsId; label: string }[];

export const letterLayouts = [
  { id: "qwerty", label: "QWERTY" },
  { id: "colemak", label: "Colemak" },
  { id: "dvorak", label: "Dvorak" },
] as const satisfies readonly { id: LettersId; label: string }[];

export const cables = [
  { id: "straight", label: "Straight", description: "Fabric, 1.5 m, USB-C to USB-A or USB-C", price: 14 },
  { id: "coiled", label: "Coiled", description: "Fabric, 15 cm coil, 1.2 m", price: 32 },
  { id: "wireless", label: "Wireless", description: "Bluetooth 5.2 and a battery in each half", price: 46 },
] as const satisfies readonly { id: CableId; label: string; description: string; price: number }[];

export const cableColors: readonly Swatch[] = [
  { id: "blue", label: "Blue", hex: "#2f6ea3" },
  { id: "grey", label: "Grey", hex: "#83878d" },
  { id: "black", label: "Black", hex: "#26272a" },
  { id: "orange", label: "Orange", hex: "#c9682f" },
];

export function find<Item extends { id: string }>(items: readonly Item[], id: string): Item {
  return items.find((item) => item.id === id) ?? items[0];
}
