import { useMemo, useState } from "react";
import { getPriceLines, sum } from "../config/price";
import type { Configuration } from "../config/options";
import { spareParts } from "./spareParts";

export interface BasketLine {
  id: string;
  label: string;
  quantity: number;
  amount: number;
}

/** The keyboards and spare parts of one order. */
export function useBasket(config: Configuration) {
  const [keyboards, setKeyboards] = useState(1);
  const [parts, setParts] = useState<Record<string, number>>({});

  return useMemo(() => {
    const setPart = (id: string, quantity: number) => setParts((current) => ({ ...current, [id]: quantity }));
    const partLines = spareParts
      .filter(({ id }) => parts[id])
      .map(({ id, name, fits, price }) => ({
        id,
        label: `${name} (${fits.toLowerCase()})`,
        quantity: parts[id],
        amount: parts[id] * price,
      }));
    const keyboard = {
      id: "keyboard",
      label: `Skerry with ${config.layout} keys`,
      quantity: keyboards,
      amount: keyboards * sum(getPriceLines(config)),
    };
    const lines: BasketLine[] = [keyboard, ...partLines];
    return {
      keyboards,
      setKeyboards,
      parts,
      setPart,
      lines,
      total: sum(lines),
      clear() {
        setKeyboards(1);
        setParts({});
      },
    };
  }, [config, keyboards, parts]);
}
export type Basket = ReturnType<typeof useBasket>;
