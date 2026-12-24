import { Log } from "@cofob/design-system-react";

const lines = [{ id: 1, time: "2026-07-14T08:41:07Z", text: "سرور شروع به کار کرد" }];

export function LogLocaleExample() {
  return <Log label="گزارش سرور" lang="fa" dir="rtl" locale="fa" timeZone="Asia/Tehran" lines={lines} />;
}
