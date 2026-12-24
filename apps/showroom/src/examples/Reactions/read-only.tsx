import { Reactions } from "@cofob/design-system-react";

export function ReactionsReadOnlyExample() {
  return (
    <Reactions
      label="Reactions to the photo"
      items={[
        {
          id: "heart",
          label: "Heart",
          icon: (
            <img
              src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp"
              alt=""
              width={18}
              height={18}
            />
          ),
          count: 12,
        },
      ]}
    />
  );
}
