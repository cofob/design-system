import { CommandPalette, useTheme, type CommandGroup } from "@cofob/design-system-react";
import { api } from "../api";
import { href, navigate } from "../router";
import { startDeployment } from "../store/deployments";
import { updateSettings, useResource, useSettings } from "../store/store";
import { runSafely } from "../store/runSafely";

const pages = [
  { path: "/", label: "Overview", keywords: ["traffic", "incidents", "quotas"] },
  { path: "/services", label: "Services", keywords: ["apps"] },
  { path: "/services?status=failed", label: "Services that failed", keywords: ["errors", "broken"] },
  { path: "/backups", label: "Backups", keywords: ["restore", "import"] },
  { path: "/members", label: "Members", keywords: ["people", "team", "invitations"] },
  { path: "/members/access", label: "Access", keywords: ["roles", "permissions"] },
  { path: "/account", label: "Account", keywords: ["settings", "language", "time zone", "density"] },
];

const servicePages = [
  { path: "", label: "Summary" },
  { path: "/deployments", label: "Deployments" },
  { path: "/logs", label: "Logs" },
  { path: "/variables", label: "Variables" },
  { path: "/settings", label: "Settings" },
];

/** Finds services and members on the server while the user types. */
async function search(query: string): Promise<CommandGroup[]> {
  const text = query.toLowerCase();
  const [services, members] = await Promise.all([api.getServices(), api.getMembers()]);
  const foundServices = services.filter(({ id, description }) =>
    `${id} ${description}`.toLowerCase().includes(text),
  );
  const foundMembers = members.filter(({ name, email }) => `${name} ${email}`.toLowerCase().includes(text));
  const groups: CommandGroup[] = [
    {
      id: "services",
      label: "Services",
      commands: foundServices.slice(0, 8).map(({ id, description }) => ({
        id: `service-${id}`,
        label: id,
        description,
        groups: [
          {
            id: "service-pages",
            label: id,
            commands: servicePages.map(({ path, label }) => ({
              id: `${id}${path}`,
              label,
              href: href(`/services/${id}${path}`),
            })),
          },
        ],
      })),
    },
    {
      id: "members",
      label: "Members",
      commands: foundMembers.slice(0, 5).map(({ id, name, email }) => ({
        id: `member-${id}`,
        label: name,
        description: email,
        href: href(`/members?q=${encodeURIComponent(email)}`),
      })),
    },
  ];
  return groups.filter(({ commands }) => commands.length > 0);
}

interface CommandsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShowShortcuts: () => void;
}

export function Commands({ open, onOpenChange, onShowShortcuts }: CommandsProps) {
  const { setPreference } = useTheme();
  const { failing } = useSettings();
  const services = useResource("services").data ?? [];

  const groups: CommandGroup[] = [
    {
      id: "pages",
      label: "Pages",
      commands: pages.map(({ path, label, keywords }) => ({ id: path, label, keywords, href: href(path) })),
    },
    {
      id: "actions",
      label: "Actions",
      commands: [
        { id: "new-service", label: "Add a service", onSelect: () => navigate("/services?dialog=add") },
        {
          id: "deploy",
          label: "Deploy a service",
          groups: [
            {
              id: "deploy-service",
              label: "Services",
              commands: services
                .map(({ id }) => id)
                .sort()
                .map((id) => ({
                  id: `deploy-${id}`,
                  label: id,
                  onSelect: () => runSafely(`${id} is not deploying`, () => startDeployment(id)),
                })),
            },
          ],
        },
        { id: "invite", label: "Invite members", onSelect: () => navigate("/members?dialog=invite") },
        { id: "import", label: "Import a backup", onSelect: () => navigate("/backups?dialog=import") },
        {
          id: "theme",
          label: "Change the theme",
          keywords: ["dark", "light"],
          groups: [
            {
              id: "themes",
              label: "Theme",
              commands: (["light", "dark", "system"] as const).map((theme) => ({
                id: `theme-${theme}`,
                label: theme[0]!.toUpperCase() + theme.slice(1),
                onSelect: () => setPreference(theme),
              })),
            },
          ],
        },
        {
          id: "failures",
          label: failing ? "Turn off request failures" : "Turn on request failures",
          onSelect: () => updateSettings({ failing: !failing }),
        },
        { id: "shortcuts", label: "Show the keyboard shortcuts", shortcut: "?", onSelect: onShowShortcuts },
      ],
    },
  ];

  return (
    <CommandPalette
      open={open}
      onOpenChange={onOpenChange}
      groups={groups}
      search={search}
      shortcut="mod+k"
      placeholder="Pages, actions, services, members"
    />
  );
}
