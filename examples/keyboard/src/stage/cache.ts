export type Cache = <Value>(slot: string, key: string, create: () => Value) => Value;

/** Keeps the last value of each slot, so that a change of the case color does not create new keycaps. */
export function createCache(): Cache {
  const slots = new Map<string, { key: string; value: unknown }>();
  return <Value>(slot: string, key: string, create: () => Value) => {
    const current = slots.get(slot);
    if (current?.key === key) return current.value as Value;
    const value = create();
    slots.set(slot, { key, value });
    return value;
  };
}
