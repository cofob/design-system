export interface Instrument {
  id: string;
  name: string;
  /** Diameter of the lens or mirror, and focal length, in millimeters. */
  aperture: number;
  focalLength: number;
  type: string;
  use: string;
}

export const instruments: Instrument[] = [
  {
    id: "refractor",
    name: "Refractor in the dome",
    aperture: 180,
    focalLength: 1620,
    type: "Lens telescope",
    use: "Moon, planets, double stars",
  },
  {
    id: "newton",
    name: "Large Newtonian",
    aperture: 406,
    focalLength: 1830,
    type: "Mirror telescope",
    use: "Galaxies, nebulae, globular clusters",
  },
  {
    id: "cassegrain",
    name: "Cassegrain on the terrace",
    aperture: 235,
    focalLength: 2350,
    type: "Mirror telescope",
    use: "Planets, for wheelchair users with an eyepiece at 1.1 m",
  },
  {
    id: "binoculars",
    name: "Binoculars on a stand",
    aperture: 100,
    focalLength: 550,
    type: "Lenses for two eyes",
    use: "Open clusters, Milky Way",
  },
];

/** Focal lengths in millimeters. All eyepieces show 68 degrees. */
export const eyepieces = [40, 24, 13, 8];
const APPARENT_FIELD = 68;

export function getView({ aperture, focalLength }: Instrument, eyepiece: number) {
  const magnification = focalLength / eyepiece;
  return {
    magnification,
    /** Width of the visible part of the sky in degrees. */
    field: APPARENT_FIELD / magnification,
    /** Width of the light beam that goes into the eye, in millimeters. */
    exitPupil: aperture / magnification,
  };
}
