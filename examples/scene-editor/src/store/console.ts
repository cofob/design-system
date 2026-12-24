import { commands, findCommand, runCommand } from "../commands";
import { calculateNumber } from "@cofob/design-system-css";
import { placeObjects, valueAt } from "../scene/animation";
import { tidyVector, translationOf } from "../scene/math";
import { kindLabels } from "../scene/tree";
import { axes, lightKinds, meshKinds, type ObjectKind, type Property, type Vec3 } from "../scene/types";
import { addObject, assignMaterial, nudge, removeObjects, select, setTransform } from "./actions";
import { getState, print, setState } from "./store";

class InputError extends Error {}

interface ConsoleCommand {
  usage: string;
  description: string;
  run: (words: readonly string[]) => string | void;
}

const kinds: readonly ObjectKind[] = [...meshKinds, ...lightKinds, "group"];

function numbers(words: readonly string[], count: number): number[] {
  const values = words.map(calculateNumber);
  if (values.length !== count || values.includes(null))
    throw new InputError(`Expected ${count === 1 ? "a number" : `${count} numbers`}.`);
  return values as number[];
}

/** Objects by name. A star stands for any text. */
function findByName(pattern: string) {
  const source = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*");
  const expression = new RegExp(`^${source}$`, "i");
  const found = getState().scene.objects.filter(({ name }) => expression.test(name));
  if (found.length === 0) throw new InputError(`There is no object with the name ${pattern}.`);
  return found;
}

function needSelection(): readonly string[] {
  const { selection } = getState();
  if (selection.length === 0) throw new InputError("Select an object first.");
  return selection;
}

/** `set position 1 2 3` for all axes, `set position.x 1` for one. */
function setValue([channel = "", ...words]: readonly string[]): string {
  const [property, axis] = channel.split(".") as [Property, string | undefined];
  if (!["position", "rotation", "scale"].includes(property))
    throw new InputError("Expected position, rotation, or scale.");
  const ids = needSelection();
  const parts = axis === undefined ? axes : axes.filter((entry) => entry === axis);
  if (parts.length === 0) throw new InputError("The axis is x, y, or z.");
  const values = numbers(words, parts.length);
  const gesture = `drag:console${getState().log.at(-1)?.id}`;
  parts.forEach((part, index) => setTransform(ids, property, axes.indexOf(part), values[index]!, gesture));
  return `${channel} is ${values.join(" ")}`;
}

const consoleCommands: Record<string, ConsoleCommand> = {
  help: {
    usage: "help",
    description: "Shows this list",
    run: () => {
      const list = Object.values(consoleCommands);
      const width = Math.max(...list.map(({ usage }) => usage.length));
      return list.map(({ usage, description }) => `${usage.padEnd(width + 2)}${description}`).join("\n");
    },
  },
  list: {
    usage: "list [name]",
    description: "Lists objects with their position. * stands for any text",
    run: (words) => {
      const placed = placeObjects(getState().scene, getState().frame);
      return findByName(words.join(" ") || "*")
        .map(({ id, name, kind }) => {
          const position = tidyVector(translationOf(placed.get(id)!.world));
          return `${name} (${kindLabels[kind]}) ${position.map((part) => part.toFixed(2)).join(" ")}`;
        })
        .join("\n");
    },
  },
  select: {
    usage: "select <name>",
    description: "Selects objects, for example select Leg *",
    run: (words) => {
      const found = findByName(words.join(" ")).map(({ id }) => id);
      select(found);
      return `${found.length} selected`;
    },
  },
  add: {
    usage: "add <type> [x y z]",
    description: `Adds an object: ${kinds.join(", ")}`,
    run: ([kind, ...words]) => {
      if (!kinds.includes(kind as ObjectKind)) throw new InputError(`Expected ${kinds.join(", ")}.`);
      const position = words.length > 0 ? (numbers(words, 3) as unknown as Vec3) : undefined;
      const id = addObject(kind as ObjectKind, position);
      return `Added ${getState().scene.objects.find((object) => object.id === id)!.name}`;
    },
  },
  move: {
    usage: "move <x> <y> <z>",
    description: "Moves the selected objects",
    run: (words) => {
      needSelection();
      nudge(numbers(words, 3) as unknown as Vec3);
    },
  },
  set: {
    usage: "set <value> <numbers>",
    description: "For example set position 0 1 0, or set rotation.y 45",
    run: setValue,
  },
  get: {
    usage: "get",
    description: "Shows the values of the active object",
    run: () => {
      const { scene, frame } = getState();
      const object = scene.objects.find(({ id }) => id === needSelection().at(-1))!;
      return (["position", "rotation", "scale"] as const)
        .map((property) => `${property} ${tidyVector(valueAt(scene, object, property, frame)).join(" ")}`)
        .join("\n");
    },
  },
  material: {
    usage: "material <name>",
    description: "Assigns a material to the selected objects",
    run: (words) => {
      needSelection();
      const { materials } = getState().scene;
      const material = materials.find(({ name }) => name.toLowerCase() === words.join(" ").toLowerCase());
      if (!material) throw new InputError(`Expected ${materials.map(({ name }) => name).join(", ")}.`);
      assignMaterial(material.id);
    },
  },
  delete: {
    usage: "delete",
    description: "Deletes the selected objects",
    run: () => {
      needSelection();
      return `${removeObjects()} deleted`;
    },
  },
  frame: {
    usage: "frame <number>",
    description: "Goes to a frame",
    run: (words) => {
      const [frame] = numbers(words, 1);
      setState({ frame: Math.min(getState().scene.length, Math.max(0, Math.round(frame!))), playing: false });
    },
  },
  run: {
    usage: "run <command>",
    description: "Runs a command of the menus, for example run show-all",
    run: ([id = ""]) => {
      if (!commands.some((command) => command.id === id))
        throw new InputError(`Expected ${commands.map((command) => command.id).join(", ")}.`);
      runCommand(findCommand(id));
    },
  },
  clear: { usage: "clear", description: "Removes the text", run: () => setState({ log: [] }) },
};

export function runLine(line: string): void {
  const [name = "", ...words] = line.trim().split(/\s+/);
  if (!name) return;
  print(line.trim(), "input");
  const command = consoleCommands[name.toLowerCase()];
  try {
    if (!command) throw new InputError(`There is no command ${name}. Type help for the list.`);
    const answer = command.run(words);
    if (answer) print(answer);
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    print(error.message, "error");
  }
}
