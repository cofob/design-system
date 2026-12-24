import { Button, Heading, Text } from "@cofob/design-system-react";
import type { Configuration } from "../config/options";
import {
  formatDay,
  formatPrice,
  getPriceLines,
  getProductionWeeks,
  getShippingDate,
  sum,
} from "../config/price";
import { useToday } from "../config/useToday";

export function Intro({ config }: { config: Configuration }) {
  const today = useToday();
  const shipping = today
    ? `ships on ${formatDay(getShippingDate(config, today))}`
    : `ships ${getProductionWeeks(config)} weeks after the order`;
  return (
    <section className="intro">
      <div className="intro__text">
        <Heading level={1}>Skerry</Heading>
        <Text size="lg">
          A split mechanical keyboard with 36, 42, or 56 keys. Four people make it in a workshop in Bergen.
        </Text>
      </div>
      <div className="intro__order">
        <Text as="span" tone="muted">
          <strong>{formatPrice(sum(getPriceLines(config)))}</strong>, {shipping}
        </Text>
        <Button href="#configure">Configure</Button>
      </div>
      <Text className="intro__hint cf-screen-only" size="sm" tone="muted">
        Type to press the keys. Drag to turn the keyboard.
      </Text>
    </section>
  );
}
