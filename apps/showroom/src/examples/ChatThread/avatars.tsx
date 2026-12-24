import { ChatThread } from "@cofob/design-system-react";

const avatar = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "",
  width: 192,
  height: 192,
};
const messages = [{ id: "1", author: "Fox", text: "I am at the gate.", avatar }];

export function ChatThreadAvatarsExample() {
  return <ChatThread label="Garden chat" messages={messages} />;
}
