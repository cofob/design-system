import { readList, readText, type Errors } from "./form-data";

export const channels = [
  { id: "email", label: "Email" },
  { id: "browser", label: "Browser" },
  { id: "phone", label: "Phone" },
];

/** `required` channels stay on. */
export const events: { id: string; label: string; description: string; required?: string[] }[] = [
  { id: "mention", label: "Mentions", description: "Somebody writes your name in a comment" },
  { id: "comment", label: "Comments", description: "New comments on your maps" },
  { id: "invite", label: "Invitations", description: "Somebody shares a map with you" },
  { id: "export", label: "Exports", description: "An export is ready or failed" },
  { id: "invoice", label: "Invoices", description: "A payment is due or failed" },
  { id: "key", label: "API keys", description: "A key expires in 7 days" },
  {
    id: "security",
    label: "Security",
    description: "New sign-ins and password changes",
    required: ["email"],
  },
];

export const digests = [
  { value: "daily", label: "Daily", description: "At 08:00" },
  { value: "weekly", label: "Weekly", description: "On Monday at 08:00" },
  { value: "off", label: "Off", description: "Only single messages" },
];

export interface Notifications {
  /** Channels of each event. */
  matrix: Record<string, string[]>;
  quiet: { enabled: boolean; from: string; to: string };
  digest: string;
}

export const defaultNotifications: Notifications = {
  matrix: {
    mention: ["email", "browser", "phone"],
    comment: ["browser"],
    invite: ["email", "browser"],
    export: ["email", "browser"],
    invoice: ["email"],
    key: ["email"],
    security: ["email", "phone"],
  },
  quiet: { enabled: true, from: "22:00", to: "07:00" },
  digest: "weekly",
};

export function parseNotifications(data: FormData, previous: Notifications): Notifications {
  const known = channels.map((channel) => channel.id);
  return {
    matrix: Object.fromEntries(
      events.map((event) => {
        const selected = [...(event.required ?? []), ...readList(data, `matrix.${event.id}`)];
        return [event.id, known.filter((channel) => selected.includes(channel))];
      }),
    ),
    quiet: {
      enabled: data.has("quiet"),
      // The browser does not send disabled fields.
      from: data.has("quietFrom") ? readText(data, "quietFrom") : previous.quiet.from,
      to: data.has("quietTo") ? readText(data, "quietTo") : previous.quiet.to,
    },
    digest: readText(data, "digest"),
  };
}

export function validateNotifications({ quiet, digest }: Notifications): Errors {
  const errors: Errors = {};
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (quiet.enabled) {
    if (!time.test(quiet.from)) errors.quietFrom = "Enter a time.";
    if (!time.test(quiet.to)) errors.quietTo = "Enter a time.";
    else if (quiet.from === quiet.to) errors.quietTo = "Enter an end that is different from the start.";
  }
  if (!digests.some(({ value }) => value === digest)) errors.digest = "Select how often.";
  return errors;
}
