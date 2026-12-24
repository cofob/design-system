export interface Change {
  type: "Added" | "Changed" | "Fixed" | "Removed";
  text: string;
  /** Page that describes the change. */
  path?: string;
}

export interface Release {
  /** Major and minor number. The docs have one version for each of them. */
  version: string;
  patch: number;
  date: string;
  changes: Change[];
}

/** The newest first. The version menu, the changelog, and the "Added in" labels use this list. */
export const releases: Release[] = [
  {
    version: "2.3",
    patch: 1,
    date: "2026-11-24",
    changes: [
      { type: "Added", text: "Routes can match a request header.", path: "/guides/routes/#match-a-header" },
      { type: "Added", text: "The command relay tail.", path: "/reference/commands/#relay-tail" },
      { type: "Added", text: "The option log.format.", path: "/help/logs/#json-lines" },
      { type: "Fixed", text: "relay replay kept the old Content-Length after an edit of the body." },
      { type: "Fixed", text: "On Windows, the service did not start if the path had a space." },
    ],
  },
  {
    version: "2.2",
    patch: 4,
    date: "2026-08-12",
    changes: [
      { type: "Added", text: "The relay checks signatures.", path: "/guides/signatures/" },
      {
        type: "Added",
        text: "The relay reads the Retry-After header of a target.",
        path: "/guides/retries/",
      },
      { type: "Changed", text: "The default of timeout is 10 seconds. It was 30 seconds." },
      { type: "Fixed", text: "The storage file grew after webhooks were deleted." },
    ],
  },
  {
    version: "2.1",
    patch: 2,
    date: "2026-05-05",
    changes: [
      { type: "Added", text: "Routes with a path.", path: "/guides/routes/" },
      { type: "Added", text: "The command relay service.", path: "/guides/service/" },
      { type: "Fixed", text: "relay list --failed did not show requests that ran into the timeout." },
    ],
  },
  {
    version: "2.0",
    patch: 0,
    date: "2026-02-17",
    changes: [
      { type: "Added", text: "The HTTP API.", path: "/reference/http-api/" },
      { type: "Changed", text: "Webhooks are in one SQLite file. Version 1 used one JSON file for each." },
      {
        type: "Removed",
        text: "The command relay resend. Use relay replay.",
        path: "/reference/commands/#relay-replay",
      },
      { type: "Removed", text: "Support for Node.js 20." },
    ],
  },
];

export const latest = releases[0].version;
