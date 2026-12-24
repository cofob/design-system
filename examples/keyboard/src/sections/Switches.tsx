import {
  Badge,
  Button,
  Heading,
  IconButton,
  Inline,
  Section,
  Slider,
  Split,
  Stack,
  Swatch,
  Table,
  TableSortHeader,
  Text,
  type TableSort,
} from "@cofob/design-system-react";
import { Volume2 } from "lucide-react";
import { useState } from "react";
import type { Change } from "../config/useConfiguration";
import { playPress } from "../sound/click";
import { ForceCurve, MAX_FORCE, MAX_TRAVEL } from "../switches/ForceCurve";
import { getForce, getSwitch, switches, type KeySwitch } from "../switches/switches";

const columns = [
  { id: "force", label: "Force", format: (item: KeySwitch) => `${item.force} gf` },
  { id: "actuation", label: "Registers at", format: (item: KeySwitch) => `${item.actuation.toFixed(1)} mm` },
  { id: "travel", label: "Travel", format: (item: KeySwitch) => `${item.travel.toFixed(1)} mm` },
  { id: "loudness", label: "Loudness", format: (item: KeySwitch) => `${item.loudness} dB` },
  { id: "pricePerKey", label: "Per key", format: (item: KeySwitch) => `€${item.pricePerKey.toFixed(2)}` },
] as const;

export function Switches({ value, change }: { value: string; change: Change }) {
  const [sort, setSort] = useState<TableSort | null>(null);
  const [travel, setTravel] = useState(1.5);
  const selected = getSwitch(value);
  const depth = Math.min(travel, selected.travel);
  const registers = depth >= selected.actuation;

  const column = columns.find(({ id }) => id === sort?.column);
  const sorted = column
    ? switches.toSorted((a, b) => (a[column.id] - b[column.id]) * (sort!.direction === "descending" ? -1 : 1))
    : switches;

  const measurement = (
    <Stack>
      <Slider
        label="Travel"
        min={0}
        max={MAX_TRAVEL}
        step={0.1}
        value={travel}
        formatValue={(current) => `${current.toFixed(1)} mm`}
        onValueChange={setTravel}
      />
      <Inline justify="between">
        <Text aria-live="polite">
          {Math.min(MAX_FORCE, Math.round(getForce(selected, depth)))} gf at {depth.toFixed(1)} mm
        </Text>
        <Badge tone={registers ? "success" : "neutral"}>{registers ? "Pressed" : "Not pressed"}</Badge>
      </Inline>
      <Text size="sm" tone="muted">
        We measured each switch on a test stand with 50 steps for each millimeter, on the way down. The gray
        lines are the other switches.
      </Text>
    </Stack>
  );

  return (
    <Section id="switches" title="Switches" spacing="lg">
      <Stack gap="lg">
        <Split sidePosition="end" sideWidth="40%" style={{ alignItems: "center" }} side={measurement}>
          <Stack>
            <Heading level={3} size="md">
              {selected.name}
            </Heading>
            <ForceCurve selected={selected} travel={travel} onTravelChange={setTravel} />
          </Stack>
        </Split>
        <Table
          verticalAlign="middle"
          label="Comparison of the switches"
          minWidth="52rem"
          sort={sort}
          onSortChange={setSort}
        >
          <thead>
            <tr>
              <th scope="col">Switch</th>
              <th scope="col">Type</th>
              {columns.map(({ id, label }) => (
                <TableSortHeader key={id} column={id} data-numeric>
                  {label}
                </TableSortHeader>
              ))}
              <th scope="col">Sound</th>
              <th scope="col">Selection</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((item) => (
              <tr key={item.id}>
                <th scope="row">
                  <Swatch colors={[item.color]}>{item.name}</Swatch>
                </th>
                <td>{item.type}</td>
                {columns.map(({ id, format }) => (
                  <td key={id} data-numeric>
                    {format(item)}
                  </td>
                ))}
                <td>
                  <IconButton
                    label={`Play ${item.name}`}
                    variant="ghost"
                    size="sm"
                    icon={Volume2}
                    onClick={() => playPress(item)}
                  />
                </td>
                <td>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`Select ${item.name}`}
                    aria-pressed={item === selected}
                    disabled={item === selected}
                    onClick={() => change({ switch: item.id })}
                  >
                    {item === selected ? "Selected" : "Select"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Stack>
    </Section>
  );
}
