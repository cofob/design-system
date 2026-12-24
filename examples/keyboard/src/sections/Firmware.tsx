import {
  Alert,
  CodeBlock,
  Prose,
  Section,
  Stack,
  Tabs,
  TerminalCodeBlock,
  Timeline,
} from "@cofob/design-system-react";
import type { Configuration } from "../config/options";
import { createKeymap } from "../layout/keymap";

const versions = [
  {
    id: "2.4.0",
    title: "2.4.0",
    dateTime: "2026-11-20",
    time: "20 November 2026",
    body: "The knob can have a different action on each layer. The battery status is sent to the computer for both halves.",
  },
  {
    id: "2.3.1",
    title: "2.3.1",
    dateTime: "2026-08-07",
    time: "7 August 2026",
    body: "The right half no longer repeats a key after the cable between the halves was removed.",
  },
  {
    id: "2.3.0",
    title: "2.3.0",
    dateTime: "2026-06-12",
    time: "12 June 2026",
    body: "The debounce time is a setting. The default changed from 8 ms to 5 ms.",
  },
  {
    id: "2.2.0",
    title: "2.2.0",
    dateTime: "2026-02-27",
    time: "27 February 2026",
    body: "Two keys can make a third one, for example J and K for Escape.",
  },
];

export function Firmware({ config }: { config: Configuration }) {
  return (
    <Section id="firmware" title="Firmware" layout="side-by-side" spacing="lg">
      <Tabs
        label="Firmware"
        items={[
          {
            id: "keymap",
            label: "Keymap",
            content: (
              <Stack>
                <Prose readableText>
                  <p>
                    Hold Fn and Esc for three seconds. The keyboard then shows itself as a USB drive with this
                    file. Save the file, and the new keymap works immediately. The file below is for the
                    selected layout and letters.
                  </p>
                </Prose>
                <CodeBlock files={[{ name: "keymap.toml", code: createKeymap(config) }]} />
              </Stack>
            ),
          },
          {
            id: "update",
            label: "Update",
            content: (
              <Stack>
                <Prose readableText>
                  <p>
                    The update tool runs on Linux, macOS, and Windows. Connect the left half. It updates the
                    right half through the cable or the radio.
                  </p>
                </Prose>
                <TerminalCodeBlock
                  label="Firmware update"
                  entries={[
                    {
                      command: "skerry update",
                      output: `Skerry ${config.layout}, left and right, firmware 2.3.1\nNew version 2.4.0, 148 kB\nleft   written and checked in 3.1 s\nright  written and checked in 6.8 s\nYour keymap did not change.`,
                    },
                    {
                      command: "skerry test --keys",
                      output: `Press each key one time. ${config.layout} of ${config.layout} keys work.`,
                    },
                  ]}
                />
                <Alert tone="info">
                  If the power fails during an update, the keyboard starts with the old version.
                </Alert>
              </Stack>
            ),
          },
          { id: "versions", label: "Versions", content: <Timeline items={versions} /> },
        ]}
      />
    </Section>
  );
}
