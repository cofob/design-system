import { Button, Inline, Link, NumberField, Stack, Text } from "@cofob/design-system-react";
import { describe } from "../config/describe";
import type { Configuration } from "../config/options";
import { LinesTable } from "./LinesTable";
import { spareParts } from "./spareParts";
import type { Basket } from "./useBasket";

/** The workshop does not make larger orders for one person. */
const MAX_KEYBOARDS = 5;

interface BasketStepProps {
  config: Configuration;
  basket: Basket;
  onNext: () => void;
}

export function BasketStep({ config, basket, onNext }: BasketStepProps) {
  return (
    <Stack>
      <Text>
        {describe(config)}. <Link href="#configure">Change the configuration</Link>
      </Text>
      <LinesTable
        lines={basket.lines}
        renderQuantity={({ id, label, quantity }) => (
          <NumberField
            aria-label={`Quantity of ${label}`}
            size="sm"
            containerClassName="quantity"
            min={id === "keyboard" ? 1 : 0}
            max={id === "keyboard" ? MAX_KEYBOARDS : spareParts.find((part) => part.id === id)!.stock}
            value={quantity}
            onValueChange={(value) => {
              if (value === null) return;
              if (id === "keyboard") basket.setKeyboards(value);
              else basket.setPart(id, value);
            }}
          />
        )}
      />
      <Text size="sm" tone="muted">
        You can add spare parts from <Link href="#repair">the list below</Link>. The shipping price is on the
        last step.
      </Text>
      <Inline>
        <Button onClick={onNext}>Continue to the address</Button>
      </Inline>
    </Stack>
  );
}
