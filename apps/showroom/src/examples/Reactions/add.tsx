import { SmilePlus } from "lucide-react";
import { useState } from "react";
import {
  EmojiPicker,
  IconButton,
  Popover,
  Reactions,
  type EmojiPickerItem,
} from "@cofob/design-system-react";

const emoji = [
  { id: "thumbs-up", label: "Thumbs up", icon: "👍" },
  { id: "eyes", label: "Eyes", icon: "👀" },
  { id: "party", label: "Party", icon: "🎉" },
];

export function ReactionsAddExample() {
  const [chosen, setChosen] = useState<EmojiPickerItem[]>([]);
  const [open, setOpen] = useState(false);
  return (
    <Reactions
      label="Reactions to the plan"
      items={chosen.map((item) => ({ ...item, count: 1, selected: true }))}
      onToggle={(id) => setChosen(chosen.filter((item) => item.id !== id))}
    >
      <Popover
        open={open}
        onOpenChange={setOpen}
        aria-label="Add a reaction"
        trigger={
          <IconButton label="Add a reaction" variant="ghost" size="xs">
            <SmilePlus />
          </IconButton>
        }
      >
        <EmojiPicker
          groups={[{ id: "emoji", label: "Emoji", items: emoji }]}
          onSelect={(item) => {
            setOpen(false);
            if (!chosen.some(({ id }) => id === item.id)) setChosen([...chosen, item]);
          }}
        />
      </Popover>
    </Reactions>
  );
}
