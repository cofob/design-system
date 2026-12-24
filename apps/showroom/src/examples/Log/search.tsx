import { Log } from "@cofob/design-system-react";

const lines = [
  { id: 1, time: "2026-07-14T08:41:07Z", level: "info", text: "Listening on port 8080" },
  { id: 2, time: "2026-07-14T08:41:09Z", level: "debug", text: "Connected to the database" },
  { id: 3, time: "2026-07-14T08:42:30Z", level: "warn", text: "The queue has 1200 jobs" },
  {
    id: 4,
    time: "2026-07-14T08:42:31Z",
    level: "error",
    text: "Could not send the email to anna@example.com",
  },
];

export function LogSearchExample() {
  return <Log label="Log with search results" lines={lines} query="email" />;
}
