import { AttachmentList } from "@cofob/design-system-react";

export function AttachmentListBasicExample() {
  return (
    <AttachmentList
      items={[
        { id: "1", name: "Route.pdf", size: 48_200, href: "data:text/plain,Route" },
        {
          id: "2",
          name: "Heart.webp",
          size: 2_100,
          thumbnail: "https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp",
          href: "https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp",
        },
      ]}
    />
  );
}
