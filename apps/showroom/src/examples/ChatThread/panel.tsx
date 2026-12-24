import { useState } from "react";
import { ChatThread, MessageComposer, Panel, type ChatMessage } from "@cofob/design-system-react";

const firstMessages: ChatMessage[] = [
  { id: "1", author: "Mira", text: "The tests run." },
  { id: "2", author: "Mira", text: "Two tests fail." },
  { id: "3", author: "Jonas", text: "The port is in use.", own: true },
  { id: "4", author: "Mira", text: "All tests pass." },
];

export function ChatThreadPanelExample() {
  const [messages, setMessages] = useState(firstMessages);

  function send(text: string) {
    setMessages([...messages, { id: String(messages.length + 1), author: "Jonas", text, own: true }]);
  }

  return (
    <div style={{ blockSize: "20rem" }}>
      <Panel
        title="Tests"
        padding="none"
        scrollable={false}
        footer={<MessageComposer label="Message to tests" onSend={send} />}
      >
        <ChatThread label="Messages in tests" messages={messages} fullHeight />
      </Panel>
    </div>
  );
}
