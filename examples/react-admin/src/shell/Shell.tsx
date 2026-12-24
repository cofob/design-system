import {
  Alert,
  AppShell,
  Button,
  IconButton,
  Kbd,
  Navbar,
  Sidebar,
  SkipLink,
  ThemeToggle,
  useMediaQuery,
} from "@cofob/design-system-react";
import {
  DatabaseBackup,
  Gauge,
  KeyRound,
  Search,
  Server,
  TriangleAlert,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { href, useSegments } from "../router";
import { updateSettings, useResource, useSettings } from "../store/store";
import { Commands } from "./Commands";
import { Notifications } from "./Notifications";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { useSingleKeyShortcuts } from "./shortcuts";
import { UserMenu } from "./UserMenu";

function useNavigation() {
  const [page = "", part] = useSegments();
  const services = useResource("services").data;
  const backups = useResource("backups").data;
  const members = useResource("members").data;
  const failed = services
    ?.filter(({ status }) => status === "failed")
    .sort((a, b) => a.id.localeCompare(b.id));

  return [
    {
      id: "platform",
      label: "Platform",
      links: [
        { href: href("/"), label: "Overview", icon: <Gauge />, current: page === "" },
        {
          href: href("/services"),
          label: "Services",
          icon: <Server />,
          badge: services?.length,
          current: page === "services",
        },
        {
          href: href("/backups"),
          label: "Backups",
          icon: <DatabaseBackup />,
          badge: backups?.length,
          current: page === "backups",
        },
      ],
    },
    ...(failed && failed.length > 0
      ? [
          {
            id: "failed",
            label: "Failed services",
            collapsible: true,
            links: failed.map(({ id }) => ({
              href: href(`/services/${id}`),
              label: id,
              icon: <TriangleAlert />,
            })),
          },
        ]
      : []),
    {
      id: "team",
      label: "Team",
      links: [
        {
          href: href("/members"),
          label: "Members",
          icon: <UsersRound />,
          badge: members?.length,
          current: page === "members" && part !== "access",
        },
        {
          href: href("/members/access"),
          label: "Access",
          icon: <KeyRound />,
          current: page === "members" && part === "access",
        },
        { href: href("/account"), label: "Account", icon: <UserRound />, current: page === "account" },
      ],
    },
  ];
}

/** Moves the focus to the content after a change of the page, but not between the tabs of one service. */
function useFocusOnNavigation(main: React.RefObject<HTMLElement | null>) {
  const key = useSegments().slice(0, 2).join("/");
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    main.current?.focus({ preventScroll: true });
    scrollTo(0, 0);
  }, [key, main]);
}

export function Shell({ children }: { children: ReactNode }) {
  const { failing } = useSettings();
  const wide = useMediaQuery("(width >= 48rem)");
  const main = useRef<HTMLElement>(null);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const showShortcuts = useCallback(() => setShortcutsOpen(true), []);
  useSingleKeyShortcuts(showShortcuts);
  useFocusOnNavigation(main);

  return (
    <AppShell width="full">
      <SkipLink
        onClick={(event) => {
          // The hash holds the page, so the link must not change it.
          event.preventDefault();
          main.current?.focus();
        }}
      />
      <Navbar
        sticky
        brand="Berth"
        homeHref={href("/")}
        links={[]}
        menuLabel="Tools"
        collapseAt="never"
        actions={
          <>
            {wide ? (
              <Button variant="secondary" startIcon={Search} onClick={() => setCommandsOpen(true)}>
                Search <Kbd shortcut="mod+k" />
              </Button>
            ) : (
              <IconButton
                label="Search"
                icon={Search}
                variant="ghost"
                onClick={() => setCommandsOpen(true)}
              />
            )}
            {wide && <ThemeToggle />}
            <Notifications />
            <UserMenu onShowShortcuts={showShortcuts} />
          </>
        }
      />
      <Sidebar groups={useNavigation()} />
      <main id="main-content" ref={main} tabIndex={-1}>
        {failing && (
          <Alert variant="banner" tone="warning" title="All requests fail">
            <Button variant="secondary" size="sm" onClick={() => updateSettings({ failing: false })}>
              Turn off
            </Button>
          </Alert>
        )}
        {children}
      </main>
      <Commands open={commandsOpen} onOpenChange={setCommandsOpen} onShowShortcuts={showShortcuts} />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </AppShell>
  );
}
