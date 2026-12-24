import type { Star } from "../sky/catalog";
import { toEquatorialVector } from "./rotation";

const colors: [number, string][] = [
  [-0.1, "#b4c8ff"],
  [0.15, "#dbe5ff"],
  [0.45, "#ffffff"],
  [0.8, "#fff0da"],
  [1.2, "#ffd7a6"],
  [Infinity, "#ffb27a"],
];

export const getStarColor = (color: number) => colors.find(([limit]) => color <= limit)![1];

export const prepareStars = <Item extends Star>(stars: Item[]) =>
  stars.map((star) => ({ star, vector: toEquatorialVector(star), fill: getStarColor(star.color) }));

/** Radius in pixels on a picture that is 700 pixels high. */
export const getStarRadius = (magnitude: number) => 0.62 + 0.46 * Math.max(0, 4.8 - magnitude) ** 1.12;
