import {
  ActionBar,
  Button,
  Drawer,
  Heading,
  RadioGroup,
  SegmentedControl,
  Slider,
  Stack,
  Swatch,
  Switch,
  Text,
  TextField,
  useMediaQuery,
} from "@cofob/design-system-react";
import type { ReactNode } from "react";
import {
  cableColors,
  cables,
  caseColors,
  find,
  keycapSets,
  layouts,
  legendPositions,
  letterLayouts,
  materials,
  MAX_ENGRAVING,
  profiles,
  type Configuration,
} from "../config/options";
import { formatPrice, getPriceLines, sum } from "../config/price";
import type { Change } from "../config/useConfiguration";
import type { FocusId } from "../stage/poses";
import { SwitchPicker } from "../switches/SwitchPicker";
import { Summary } from "./Summary";

interface ConfiguratorProps {
  config: Configuration;
  change: Change;
  onFocusChange: (focus: FocusId) => void;
  onReset: () => void;
}

const toOptions = (items: readonly { id: string; label: string }[]) =>
  items.map(({ id, label }) => ({ value: id, label }));

export function Configurator({ config, change, onFocusChange, onReset }: ConfiguratorProps) {
  const layout = find(layouts, config.layout);
  const profile = find(profiles, config.profile);
  const cable = find(cables, config.cable);
  /** The summary is in the panel. Only on a narrow screen it is far below the first controls. */
  const wide = useMediaQuery("(width >= 64rem)");

  /** The camera shows the part while its controls have the focus. Safari does not focus a radio button on a click. */
  function show(focus: FocusId, children: ReactNode) {
    return (
      <div onFocusCapture={() => onFocusChange(focus)} onChangeCapture={() => onFocusChange(focus)}>
        <Stack>{children}</Stack>
      </div>
    );
  }

  return (
    <section id="configure" className="chapter" aria-labelledby="configure-title">
      <div className="chapter__panel" data-tour-panel>
        <Stack gap="xl">
          <Heading level={2} size="xl" id="configure-title">
            Configure
          </Heading>

          <Group title="Layout">
            {show(
              "layout",
              <SegmentedControl
                label="Keys"
                labelHidden
                fullWidth
                size="sm"
                options={toOptions(layouts)}
                value={config.layout}
                onValueChange={(value) => change({ layout: value as Configuration["layout"] })}
              />,
            )}
            <Text size="sm" tone="muted">
              {layout.description}
            </Text>
          </Group>

          <Group title="Case">
            {show(
              "case",
              <>
                <RadioGroup
                  name="material"
                  label="Material"
                  options={materials.map(({ id, label, description, price }) => ({
                    value: id,
                    label,
                    description: `${description}, ${formatPrice(price)}`,
                  }))}
                  value={config.material}
                  onValueChange={(value) => change({ material: value as Configuration["material"] })}
                />
                <RadioGroup
                  name="color"
                  label="Color"
                  orientation="horizontal"
                  options={caseColors[config.material].map(({ id, label, hex }) => ({
                    value: id,
                    label: <Swatch colors={[hex]}>{label}</Swatch>,
                  }))}
                  value={config.color}
                  onValueChange={(value) => change({ color: value })}
                />
              </>,
            )}
            {show(
              "tent",
              <Slider
                label="Tent angle"
                hint="The inner feet are screwed in or out. You can change the angle later."
                min={0}
                max={15}
                value={config.tent}
                formatValue={(value) => `${value}°`}
                onValueChange={(tent) => change({ tent })}
              />,
            )}
            {show(
              "knob",
              <Switch
                label="Knob on the right half"
                description="Volume by default, €18"
                checked={config.knob}
                onCheckedChange={(knob) => change({ knob })}
              />,
            )}
          </Group>

          <Group title="Keycaps">
            {show(
              "keycaps",
              <>
                <RadioGroup
                  name="keycaps"
                  label="Colors"
                  options={keycapSets.map(({ id, label, letter, modifier, accent }) => ({
                    value: id,
                    label: <Swatch colors={[letter, modifier, accent]}>{label}</Swatch>,
                  }))}
                  value={config.keycaps}
                  onValueChange={(keycaps) => change({ keycaps })}
                />
                <SegmentedControl
                  label="Shape"
                  fullWidth
                  size="sm"
                  options={toOptions(profiles)}
                  value={config.profile}
                  onValueChange={(value) => change({ profile: value as Configuration["profile"] })}
                />
                <Text size="sm" tone="muted">
                  {profile.description}, {formatPrice(profile.price)}
                </Text>
                <RadioGroup
                  name="legends"
                  label="Legends"
                  orientation="horizontal"
                  options={toOptions(legendPositions)}
                  value={config.legends}
                  onValueChange={(value) => change({ legends: value as Configuration["legends"] })}
                />
                <SegmentedControl
                  label="Letters"
                  fullWidth
                  size="sm"
                  options={toOptions(letterLayouts)}
                  value={config.letters}
                  onValueChange={(value) => change({ letters: value as Configuration["letters"] })}
                />
              </>,
            )}
          </Group>

          <Group title="Switches">
            {show("switches", <SwitchPicker value={config.switch} change={change} />)}
          </Group>

          <Group title="Cable">
            {show(
              "cable",
              <>
                <SegmentedControl
                  label="Connection"
                  labelHidden
                  fullWidth
                  size="sm"
                  options={toOptions(cables)}
                  value={config.cable}
                  onValueChange={(value) => change({ cable: value as Configuration["cable"] })}
                />
                <Text size="sm" tone="muted">
                  {cable.description}, {formatPrice(cable.price)}
                </Text>
                {config.cable !== "wireless" && (
                  <RadioGroup
                    name="cable-color"
                    label="Color"
                    orientation="horizontal"
                    options={cableColors.map(({ id, label, hex }) => ({
                      value: id,
                      label: <Swatch colors={[hex]}>{label}</Swatch>,
                    }))}
                    value={config.cableColor}
                    onValueChange={(cableColor) => change({ cableColor })}
                  />
                )}
              </>,
            )}
          </Group>

          <Group title="Engraving">
            {show(
              "engraving",
              <TextField
                label="Text on the left plate"
                hint="Laser, 5.4 mm high, €15 and one more week"
                maxLength={MAX_ENGRAVING}
                showCount
                autoComplete="off"
                value={config.engraving}
                onChange={(event) => change({ engraving: event.target.value })}
              />,
            )}
          </Group>

          <div onFocusCapture={() => onFocusChange(undefined)}>
            <Group title="Summary">
              <Summary config={config} onReset={onReset} />
            </Group>
          </div>
        </Stack>
      </div>
      <ActionBar
        className="chapter__bar"
        hidden={wide}
        actions={
          <Drawer title="Summary" side="bottom" trigger={<Button variant="secondary">Summary</Button>}>
            <Summary config={config} onReset={onReset} />
          </Drawer>
        }
      >
        {formatPrice(sum(getPriceLines(config)))}
      </ActionBar>
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack>
      <Heading level={3} size="md">
        {title}
      </Heading>
      {children}
    </Stack>
  );
}
