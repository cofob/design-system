import {
  Combobox,
  Grid,
  SegmentedControl,
  Select,
  Stack,
  Text,
  useTheme,
  type ThemePreference,
} from "@cofob/design-system-react";
import { useMemo, useState } from "react";
import { useFormat } from "../../components/format";
import { densities, locales, type Density, type Locale } from "../../store/settings";
import { updateSettings, useSettings } from "../../store/store";

const capitalize = (text: string) => text[0]!.toUpperCase() + text.slice(1);
const toOption = (value: string) => ({ value, label: capitalize(value) });

export function Appearance() {
  const { preference, setPreference } = useTheme();
  const { locale, timeZone, density } = useSettings();
  const format = useFormat();
  const [now] = useState(() => Date.now());
  const timeZones = useMemo(
    () =>
      ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")].map((zone) => ({
        value: zone,
        label: zone.replaceAll("_", " "),
      })),
    [],
  );

  return (
    <Stack>
      <SegmentedControl
        label="Theme"
        options={["light", "dark", "system"].map(toOption)}
        value={preference}
        onValueChange={(theme) => setPreference(theme as ThemePreference)}
      />
      <SegmentedControl
        label="Density"
        options={densities.map(toOption)}
        value={density}
        onValueChange={(value) => updateSettings({ density: value as Density })}
      />
      <Grid columns={2} minColumnWidth="16rem" gap="md">
        <Select
          label="Numbers and dates"
          value={locale}
          onChange={(event) => updateSettings({ locale: event.target.value as Locale })}
          options={Object.entries(locales).map(([value, label]) => ({ value, label }))}
        />
        <Combobox
          label="Time zone"
          options={timeZones}
          value={timeZone}
          onValueChange={(zone) => zone && updateSettings({ timeZone: zone })}
        />
      </Grid>
      <Text size="sm" tone="muted" lang={locale}>
        {format.dateTime(now)}, {format.number(1_234_567.89)}, {format.bytes(1_530_000_000)}
      </Text>
    </Stack>
  );
}
