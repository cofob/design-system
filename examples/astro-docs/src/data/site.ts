export interface Page {
  /** From the root of the site, with a slash at the end. */
  path: string;
  title: string;
  description: string;
}

export interface PageGroup {
  id: string;
  label: string;
  pages: Page[];
}

/** Order of the sidebar, of the previous and next links, and of the search. A new page needs a line here. */
export const groups: PageGroup[] = [
  {
    id: "start",
    label: "Start",
    pages: [
      { path: "/", title: "Installation", description: "Install relay on Linux, macOS, or Windows." },
      {
        path: "/start/first-webhook/",
        title: "First webhook",
        description: "Start the relay, send a request to it, and send the request again.",
      },
      {
        path: "/start/how-it-works/",
        title: "How it works",
        description: "What the relay does with a request, and what it stores.",
      },
    ],
  },
  {
    id: "guides",
    label: "Guides",
    pages: [
      {
        path: "/guides/service/",
        title: "Run as a service",
        description: "Start the relay with the system and restart it after an error.",
      },
      {
        path: "/guides/reverse-proxy/",
        title: "Reverse proxy",
        description: "Receive webhooks over HTTPS through Caddy or nginx.",
      },
      {
        path: "/guides/routes/",
        title: "Routes",
        description: "Send webhooks to different targets by path or header.",
      },
      {
        path: "/guides/signatures/",
        title: "Signatures",
        description: "Reject requests that do not come from the sender.",
      },
      {
        path: "/guides/retries/",
        title: "Retries",
        description: "Change the number of attempts and the time between them.",
      },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    pages: [
      { path: "/reference/commands/", title: "Commands", description: "All commands and their options." },
      {
        path: "/reference/configuration/",
        title: "Configuration",
        description: "All options of relay.json, and a form that writes the file.",
      },
      {
        path: "/reference/http-api/",
        title: "HTTP API",
        description: "Read, replay, and delete webhooks from another program.",
      },
      {
        path: "/reference/exit-codes/",
        title: "Exit codes",
        description: "Exit codes and environment variables.",
      },
    ],
  },
  {
    id: "help",
    label: "Help",
    pages: [
      {
        path: "/help/troubleshooting/",
        title: "Troubleshooting",
        description: "Error messages, their causes, and how to correct them.",
      },
      { path: "/help/logs/", title: "Logs", description: "Read the log and change its level." },
      { path: "/help/changelog/", title: "Changelog", description: "Changes in each version." },
    ],
  },
];

export const pages = groups.flatMap((group) => group.pages);

/** The path of the site on its server without the last slash: empty, or the value of `base`. */
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Address of a page or a file. `path` starts with a slash. */
export const href = (path: string) => base + path;

/** Path of a page without the path of the site. */
export const pagePath = (url: URL) => url.pathname.slice(base.length).replace(/\/?$/, "/");
