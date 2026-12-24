import { EmojiPicker, Link } from "@cofob/design-system-react";

const groups = [
  {
    id: "hearts",
    label: "Hearts",
    detail: <Link href="#sticker-source">Source</Link>,
    items: [
      {
        id: "heart",
        label: "Red heart",
        icon: (
          <img
            src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp"
            alt=""
            width={100}
            height={100}
          />
        ),
      },
    ],
  },
];

export function EmojiPickerStickersExample() {
  return (
    <EmojiPicker groups={groups} size="lg" searchLabel="Search stickers" emptyLabel="No stickers found" />
  );
}
