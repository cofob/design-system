import { Button, CopyButton, DescriptionList, Inline, Stack } from "@cofob/design-system-react";
import type { Configuration } from "../config/options";
import {
  formatDay,
  formatPrice,
  getPriceLines,
  getProductionWeeks,
  getShippingDate,
  getWeight,
  sum,
} from "../config/price";
import { toQuery } from "../config/url";
import { useToday } from "../config/useToday";

export function Summary({ config, onReset }: { config: Configuration; onReset: () => void }) {
  const today = useToday();
  const lines = getPriceLines(config);
  const query = toQuery(config);
  const link = today ? `${location.origin}${location.pathname}${query && `?${query}`}#configure` : "";
  return (
    <Stack>
      <DescriptionList
        layout="side-by-side"
        align="end"
        divided
        items={[
          ...lines.map(({ id, label, detail, amount }) => ({
            id,
            term: label,
            detail,
            description: formatPrice(amount),
          })),
          { id: "total", term: "Total with 25% VAT", description: formatPrice(sum(lines)), total: true },
        ]}
      />
      <DescriptionList
        layout="side-by-side"
        termWidth="6rem"
        items={[
          {
            term: "Ships on",
            description: today
              ? formatDay(getShippingDate(config, today))
              : `${getProductionWeeks(config)} weeks after the order`,
          },
          { term: "Weight", description: `${getWeight(config)} g without the cable` },
        ]}
      />
      <Inline gap="sm">
        <Button href="#order">Order</Button>
        <CopyButton value={link} copyLabel="Copy link" variant="secondary" />
        <Button variant="ghost" onClick={onReset}>
          Reset
        </Button>
      </Inline>
    </Stack>
  );
}
