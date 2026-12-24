import { createMaterial, createObject, defaultMaterial } from "./create";
import { buildPrefab, prefabMaterials, prefabs, type Prefab } from "./prefabs";
import type { Channel, Easing, Material, ObjectKind, Scene, SceneObject, Track, Vec3 } from "./types";

/** Collects objects and materials for a scene. */
function builder() {
  const objects: SceneObject[] = [];
  const materials: Material[] = [defaultMaterial];
  const tracks: Track[] = [];
  const material = (name: string): string => {
    const known = materials.find((entry) => entry.name === name);
    if (known) return known.id;
    const { color, ...values } = prefabMaterials[name]!;
    const created = createMaterial(name, color, values);
    materials.push(created);
    return created.id;
  };
  return {
    material,
    define(name: string, color: string, values?: Partial<Material>) {
      const created = createMaterial(name, color, values);
      materials.push(created);
      return created.id;
    },
    add(kind: ObjectKind, name: string, values: Partial<SceneObject> = {}) {
      const object = createObject(kind, { name, ...values });
      objects.push(object);
      return object.id;
    },
    addPrefab(prefab: Prefab, values: Partial<SceneObject>, replace: Record<string, string> = {}) {
      const created = buildPrefab(prefab, (name) => replace[name] ?? material(name), values);
      objects.push(...created);
      return created[0]!.id;
    },
    animate(
      object: string,
      channel: Channel,
      keys: readonly (readonly [number, number])[],
      easing: Easing = "smooth",
    ) {
      tracks.push({ object, channel, keys: keys.map(([frame, value]) => ({ frame, value, easing })) });
    },
    build: (name: string, values: Partial<Scene> = {}): Scene => ({
      name,
      objects,
      materials,
      tracks,
      ambient: { color: "#c9d6e6", intensity: 0.6 },
      fps: 24,
      length: 120,
      ...values,
    }),
  };
}

/** Repeats the same numbers for the same seed, so each visitor gets the same scene. */
function randomNumbers(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function robotArm(): Scene {
  const { add, animate, build, define, material } = builder();
  const orange = define("Orange paint", "#e0702a", { roughness: 0.35, metalness: 0.1 });
  const dark = define("Dark plastic", "#2b2d33", { roughness: 0.5 });
  const floor = define("Floor", "#8f9398", { roughness: 0.85 });
  const belt = define("Belt", "#1f2023", { roughness: 0.95 });
  const card = define("Cardboard", "#b98a57", { roughness: 0.9 });
  const yellow = define("Marking", "#e2b93b", { roughness: 0.7 });
  const steel = material("Steel");

  add("plane", "Floor", { scale: [14, 1, 14], material: floor, locked: true });
  const lights = add("group", "Lights");
  add("directional", "Main light", { parent: lights, position: [4, 7, 5], rotation: [-52, 38, 0] });
  add("point", "Warm light", {
    parent: lights,
    position: [-3.5, 3, 2.5],
    light: { color: "#ffb067", intensity: 14, range: 9 },
  });
  add("point", "Cold light", {
    parent: lights,
    position: [3.4, 2.4, -3.2],
    light: { color: "#7db7ff", intensity: 12, range: 9 },
  });

  const robot = add("group", "Robot");
  add("cylinder", "Foot", { parent: robot, position: [0, 0.1, 0], scale: [1.5, 0.2, 1.5], material: dark });
  const turn = add("group", "Turntable", { parent: robot, position: [0, 0.2, 0] });
  add("cylinder", "Turntable body", {
    parent: turn,
    position: [0, 0.25, 0],
    scale: [1.1, 0.5, 1.1],
    material: orange,
  });
  add("box", "Shoulder left", {
    parent: turn,
    position: [0, 0.75, 0.32],
    scale: [0.5, 0.8, 0.14],
    material: orange,
  });
  add("box", "Shoulder right", {
    parent: turn,
    position: [0, 0.75, -0.32],
    scale: [0.5, 0.8, 0.14],
    material: orange,
  });
  const shoulder = add("group", "Shoulder joint", { parent: turn, position: [0, 0.95, 0] });
  add("cylinder", "Shoulder axle", {
    parent: shoulder,
    rotation: [90, 0, 0],
    scale: [0.42, 0.86, 0.42],
    material: steel,
  });
  add("box", "Upper arm", {
    parent: shoulder,
    position: [0, 0.9, 0],
    scale: [0.34, 1.8, 0.4],
    material: orange,
  });
  const elbow = add("group", "Elbow joint", { parent: shoulder, position: [0, 1.8, 0] });
  add("cylinder", "Elbow axle", {
    parent: elbow,
    rotation: [90, 0, 0],
    scale: [0.5, 0.56, 0.5],
    material: dark,
  });
  add("cylinder", "Forearm", {
    parent: elbow,
    position: [0, 0.75, 0],
    scale: [0.26, 1.5, 0.26],
    material: orange,
  });
  add("torus", "Cable ring", {
    parent: elbow,
    position: [0, 0.9, 0],
    scale: [0.3, 0.3, 0.3],
    material: dark,
  });
  const wrist = add("group", "Wrist joint", { parent: elbow, position: [0, 1.5, 0] });
  add("sphere", "Wrist ball", { parent: wrist, scale: [0.36, 0.36, 0.36], material: steel });
  add("cylinder", "Flange", {
    parent: wrist,
    position: [0, 0.22, 0],
    scale: [0.3, 0.12, 0.3],
    material: dark,
  });
  add("box", "Gripper plate", {
    parent: wrist,
    position: [0, 0.32, 0],
    scale: [0.2, 0.08, 0.6],
    material: steel,
  });
  const left = add("box", "Finger left", {
    parent: wrist,
    position: [0, 0.5, 0.24],
    scale: [0.14, 0.32, 0.06],
    material: steel,
  });
  const right = add("box", "Finger right", {
    parent: wrist,
    position: [0, 0.5, -0.24],
    scale: [0.14, 0.32, 0.06],
    material: steel,
  });

  const conveyor = add("group", "Conveyor", { position: [2.6, 0, 0] });
  add("box", "Belt", { parent: conveyor, position: [0, 0.6, 0], scale: [0.9, 0.08, 6], material: belt });
  add("box", "Rail left", {
    parent: conveyor,
    position: [-0.5, 0.62, 0],
    scale: [0.08, 0.16, 6],
    material: steel,
  });
  add("box", "Rail right", {
    parent: conveyor,
    position: [0.5, 0.62, 0],
    scale: [0.08, 0.16, 6],
    material: steel,
  });
  for (let index = 0; index < 6; index += 1)
    add("box", `Leg ${index + 1}`, {
      parent: conveyor,
      position: [index % 2 ? 0.42 : -0.42, 0.28, -2.6 + Math.floor(index / 2) * 2.6],
      scale: [0.08, 0.56, 0.08],
      material: dark,
    });
  const parcels = add("group", "Parcels", { parent: conveyor, position: [0, 0.64, 0] });
  for (let index = 0; index < 4; index += 1)
    add("box", `Parcel ${index + 1}`, {
      parent: parcels,
      position: [0, 0.2, -2.4 + index * 1.4],
      rotation: [0, index * 7 - 8, 0],
      scale: [0.5, 0.4, 0.5],
      material: card,
    });
  animate(parcels, "position.z", [
    [0, 0],
    [30, 0],
    [60, 1.4],
    [120, 1.4],
  ]);

  const pallet = add("group", "Pallet", { position: [-2.6, 0, 0.4] });
  for (let index = 0; index < 5; index += 1)
    add("box", `Board ${index + 1}`, {
      parent: pallet,
      position: [0, 0.14, -0.64 + index * 0.32],
      scale: [1.5, 0.06, 0.24],
      material: material("Wood"),
    });
  for (let index = 0; index < 3; index += 1)
    add("box", `Beam ${index + 1}`, {
      parent: pallet,
      position: [-0.66 + index * 0.66, 0.055, 0],
      scale: [0.12, 0.11, 1.5],
      material: material("Wood"),
    });
  for (let index = 0; index < 3; index += 1)
    add("box", `Stored parcel ${index + 1}`, {
      parent: pallet,
      position: [index === 2 ? 0 : -0.35 + index * 0.7, index === 2 ? 0.57 : 0.37, -0.3],
      scale: [0.5, 0.4, 0.5],
      material: card,
    });
  const marking = add("group", "Safety marking");
  (
    [
      [0, 3.6, 8, 0.1],
      [0, -3.6, 8, 0.1],
      [4, 0, 0.1, 7.3],
      [-4, 0, 0.1, 7.3],
    ] as const
  ).forEach(([x, z, width, depth], index) =>
    add("box", `Line ${index + 1}`, {
      parent: marking,
      position: [x, 0.005, z],
      scale: [width, 0.01, depth],
      material: yellow,
    }),
  );

  animate(turn, "rotation.y", [
    [0, 0],
    [30, 0],
    [70, 180],
    [90, 180],
    [120, 360],
  ]);
  animate(shoulder, "rotation.z", [
    [0, -35],
    [20, -52],
    [35, -30],
    [75, -52],
    [90, -30],
    [120, -35],
  ]);
  animate(elbow, "rotation.z", [
    [0, -80],
    [20, -92],
    [35, -70],
    [75, -92],
    [90, -70],
    [120, -80],
  ]);
  animate(wrist, "rotation.z", [
    [0, -65],
    [20, -36],
    [35, -80],
    [75, -36],
    [90, -80],
    [120, -65],
  ]);
  animate(left, "position.z", [
    [0, 0.24],
    [18, 0.24],
    [22, 0.18],
    [74, 0.18],
    [78, 0.24],
    [120, 0.24],
  ]);
  animate(right, "position.z", [
    [0, -0.24],
    [18, -0.24],
    [22, -0.18],
    [74, -0.18],
    [78, -0.24],
    [120, -0.24],
  ]);
  return build("Robot arm");
}

const prefab = (id: string) => prefabs.find((entry) => entry.id === id)!;

function street(): Scene {
  const { add, addPrefab, animate, build, define, material } = builder();
  const random = randomNumbers(7);
  const asphalt = define("Asphalt", "#4a4c52", { roughness: 0.95 });
  const grass = define("Grass", "#5f7f52", { roughness: 1 });
  const line = define("Road paint", "#e8e6df", { roughness: 0.8 });
  const roof = define("Roof", "#5b5550", { roughness: 0.9 });
  const walls = ["#c9b79c", "#b7694f", "#d6d2c8", "#8c9aa6", "#a88f6a", "#d9c07c"].map((color, index) =>
    define(`Wall ${index + 1}`, color, { roughness: 0.85 }),
  );
  const cars = ["#c2452d", "#2f5d8c", "#e0e0dd", "#33363b"].map((color, index) =>
    define(`Car paint ${index + 1}`, color, { roughness: 0.25, metalness: 0.2 }),
  );

  add("plane", "Ground", { scale: [64, 1, 34], material: grass, locked: true });
  add("directional", "Sun", {
    position: [10, 16, 12],
    rotation: [-42, 35, 0],
    light: { color: "#fff1d6", intensity: 3, range: 10 },
  });
  const road = add("group", "Road");
  add("box", "Roadway", { parent: road, position: [0, 0.01, 0], scale: [64, 0.02, 6], material: asphalt });
  for (const side of [-1, 1])
    add("box", side < 0 ? "North sidewalk" : "South sidewalk", {
      parent: road,
      position: [0, 0.06, side * 3.8],
      scale: [64, 0.12, 1.6],
      material: material("Concrete"),
    });
  for (let index = 0; index < 20; index += 1)
    add("box", `Center line ${index + 1}`, {
      parent: road,
      position: [-30 + index * 3.15, 0.025, 0],
      scale: [1.4, 0.01, 0.12],
      material: line,
    });

  const buildings = add("group", "Buildings");
  for (let index = 0; index < 18; index += 1) {
    const side = index % 2 ? 1 : -1;
    const height = 3 + Math.floor(random() * 5) * 1.2;
    const width = 4 + random() * 1.6;
    const house = add("group", `House ${index + 1}`, {
      parent: buildings,
      position: [-27 + Math.floor(index / 2) * 6.8, 0, side * 8.4],
    });
    add("box", "Walls", {
      parent: house,
      position: [0, height / 2, 0],
      scale: [width, height, 5],
      material: walls[Math.floor(random() * walls.length)]!,
    });
    add("box", "Roof", {
      parent: house,
      position: [0, height + 0.1, 0],
      scale: [width + 0.3, 0.2, 5.3],
      material: roof,
    });
    add("box", "Door", {
      parent: house,
      position: [width / 4, 0.95, -side * 2.52],
      scale: [0.9, 1.9, 0.08],
      material: material("Wood"),
    });
    add("box", "Shop window", {
      parent: house,
      position: [-width / 6, 1.1, -side * 2.52],
      scale: [width / 2.4, 1.3, 0.06],
      material: material("Glass"),
    });
  }
  const lamps = add("group", "Lamps");
  for (let index = 0; index < 10; index += 1) {
    const side = index % 2 ? 1 : -1;
    addPrefab(prefab("lamp"), {
      name: `Lamp ${index + 1}`,
      parent: lamps,
      position: [-24 + index * 5.4, 0.12, side * 3.3],
      rotation: [0, side * 90, 0],
    });
  }
  const trees = add("group", "Trees");
  for (let index = 0; index < 14; index += 1) {
    const size = 0.8 + random() * 0.5;
    addPrefab(prefab("tree"), {
      name: `Tree ${index + 1}`,
      parent: trees,
      position: [-26 + index * 4 + random(), 0, (index % 2 ? 1 : -1) * (13.2 + random() * 2)],
      scale: [size, size, size],
    });
  }
  const traffic = add("group", "Traffic");
  for (let index = 0; index < 7; index += 1) {
    const side = index % 2 ? 1 : -1;
    const start = -24 + index * 7.4;
    const car = addPrefab(
      prefab("car"),
      {
        name: `Car ${index + 1}`,
        parent: traffic,
        position: [start, 0.02, side * 1.45],
        rotation: [0, side < 0 ? 180 : 0, 0],
      },
      { Paint: cars[index % cars.length]! },
    );
    animate(
      car,
      "position.x",
      [
        [0, start],
        [240, start + side * 16],
      ],
      "linear",
    );
  }
  return build("Street", { length: 240, ambient: { color: "#bcd3ee", intensity: 0.8 } });
}

function materialSamples(): Scene {
  const { add, build, define } = builder();
  const stand = define("Stand", "#3a3c42", { roughness: 0.7 });
  add("plane", "Floor", { scale: [16, 1, 12], material: stand, locked: true });
  add("directional", "Main light", { position: [3, 6, 5], rotation: [-48, 32, 0] });
  (
    [
      ["Red light", "#ff8a70", [-5, 3, 2]],
      ["Blue light", "#7aa8ff", [5, 3, 1]],
      ["White light", "#ffffff", [0, 4, -4]],
    ] as const
  ).forEach(([name, color, position]) =>
    add("point", name, { position, light: { color, intensity: 16, range: 12 } }),
  );
  const colors = ["#d9a441", "#c7cbd1", "#b4532a", "#2f7d6b"];
  colors.forEach((color, row) => {
    const group = add("group", `Row ${row + 1}`, { position: [0, 0, -2.4 + row * 1.5] });
    for (let column = 0; column < 7; column += 1) {
      const roughness = Math.round((0.05 + column * 0.15) * 100) / 100;
      add("sphere", `Roughness ${roughness.toFixed(2)}`, {
        parent: group,
        position: [-4.2 + column * 1.4, 0.55, 0],
        scale: [1.1, 1.1, 1.1] as Vec3,
        segments: 48,
        material: define(`Sample ${row + 1}.${column + 1}`, color, { roughness, metalness: row < 3 ? 1 : 0 }),
      });
    }
  });
  return build("Material samples");
}

export function emptyScene(): Scene {
  const { add, build } = builder();
  add("directional", "Main light", { position: [3, 6, 4], rotation: [-52, 36, 0] });
  return build("Untitled");
}

export const examples: readonly { id: string; name: string; description: string; build: () => Scene }[] = [
  {
    id: "robot",
    name: "Robot arm",
    description: "Nested joints with 13 animated channels, 120 frames",
    build: robotArm,
  },
  {
    id: "street",
    name: "Street",
    description: "Houses, trees, lamps, and moving cars, 240 frames",
    build: street,
  },
  {
    id: "materials",
    name: "Material samples",
    description: "28 spheres with different roughness and metalness",
    build: materialSamples,
  },
  { id: "empty", name: "Empty scene", description: "One directional light", build: emptyScene },
];
