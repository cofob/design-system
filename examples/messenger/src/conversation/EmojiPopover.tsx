import { EmojiPicker, IconButton, Popover, Tabs } from "@cofob/design-system-react";
import { Smile } from "lucide-react";
import { useState } from "react";
import { emojiGroups } from "../data/emoji";
import { stickerGroups } from "../data/stickers";
import { StickerPicture } from "./StickerPicture";

export function EmojiPopover({
  onEmoji,
  onSticker,
}: {
  onEmoji: (emoji: string) => void;
  onSticker: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      placement="top"
      trigger={<IconButton icon={Smile} label="Emoji and stickers" variant="ghost" />}
    >
      {open && (
        <Tabs
          label="Emoji and stickers"
          items={[
            {
              id: "emoji",
              label: "Emoji",
              content: <EmojiPicker groups={emojiGroups} onSelect={({ id }) => onEmoji(id)} />,
            },
            {
              id: "stickers",
              label: "Stickers",
              content: (
                <EmojiPicker
                  size="lg"
                  searchLabel="Search stickers"
                  groups={stickerGroups.map((group) => ({
                    ...group,
                    items: group.items.map(({ id, label }) => ({
                      id,
                      label,
                      icon: <StickerPicture id={id} playback="static" />,
                    })),
                  }))}
                  onSelect={({ id }) => {
                    setOpen(false);
                    onSticker(id);
                  }}
                />
              ),
            },
          ]}
        />
      )}
    </Popover>
  );
}
