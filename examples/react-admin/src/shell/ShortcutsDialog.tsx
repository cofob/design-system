import { DescriptionList, Dialog, Heading, Kbd, Stack } from "@cofob/design-system-react";
import { shortcutGroups } from "./shortcuts";

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Keyboard shortcuts">
      <Stack gap="lg">
        {shortcutGroups.map(({ title, shortcuts }) => (
          <Stack key={title} gap="sm">
            <Heading level={3} size="sm">
              {title}
            </Heading>
            <DescriptionList
              layout="side-by-side"
              divided
              termWidth="8rem"
              items={shortcuts.map(({ shortcut, label }) => ({
                id: shortcut,
                term: <Kbd shortcut={shortcut} />,
                description: label,
              }))}
            />
          </Stack>
        ))}
      </Stack>
    </Dialog>
  );
}
