import { Meter, Stack } from "@cofob/design-system-react";

const disks = [
  { name: "Backups", used: 120 },
  { name: "Media", used: 390 },
  { name: "Database", used: 470 },
];

export function MeterThresholdsExample() {
  return (
    <Stack>
      {disks.map((disk) => (
        <Meter
          key={disk.name}
          label={disk.name}
          value={disk.used}
          max={500}
          low={350}
          high={450}
          optimum={0}
          valueLabel={`${disk.used} of 500 GB`}
        />
      ))}
    </Stack>
  );
}
