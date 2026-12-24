import {
  AppShell,
  Breadcrumbs,
  CodeBlock,
  Container,
  Heading,
  Navbar,
  Prose,
  Section,
  Sidebar,
  SkipLink,
  Split,
  Stack,
  TableOfContents,
  ThemeToggle,
} from "@cofob/design-system-react";

const groups = [
  {
    id: "start",
    label: "Start",
    links: [
      { href: "/docs/installation/", label: "Installation" },
      { href: "/docs/first-deployment/", label: "First deployment" },
    ],
  },
  {
    id: "guides",
    label: "Guides",
    links: [
      { href: "/docs/backups/", label: "Backups", current: true },
      { href: "/docs/domains/", label: "Domains" },
    ],
  },
];
const path = [
  { label: "Docs", href: "/docs/" },
  { label: "Guides", href: "/docs/guides/" },
  { label: "Backups" },
];
const contents = [
  { id: "create", label: "Create a backup" },
  { id: "schedule", label: "Set a schedule" },
  { id: "restore", label: "Restore a backup" },
];

export function DocsPage() {
  return (
    <AppShell style={{ maxInlineSize: "80rem", marginInline: "auto" }}>
      <SkipLink />
      <header>
        <Navbar brand="Relay" links={[]} collapseAt="never" actions={<ThemeToggle />} />
      </header>
      <Sidebar label="Documentation" groups={groups} />
      <main id="main-content" tabIndex={-1}>
        <Container>
          <Section>
            <Split side={<TableOfContents items={contents} />} sidePosition="end" sideWidth="12rem" sticky>
              <Stack gap="lg">
                <Breadcrumbs items={path} />
                <Heading level={1} size="2xl">
                  Backups
                </Heading>
                {/* Prose styles plain elements. Do not use Heading or Text in it. */}
                <Prose>
                  <p>A backup contains the files and the database of one service.</p>
                  <h2 id="create">Create a backup</h2>
                  <p>The command prints the name of the backup.</p>
                  <CodeBlock language="bash" code="relay backup create website" />
                  <h2 id="schedule">Set a schedule</h2>
                  <p>
                    Add the schedule to <code>relay.toml</code>. The time zone is UTC.
                  </p>
                  <CodeBlock
                    language="toml"
                    code={'[backup]\nschedule = "daily"\ntime = "02:00"\nkeep = 14'}
                  />
                  <p>Relay deletes the oldest backup when there are more than 14.</p>
                  <h2 id="restore">Restore a backup</h2>
                  <ol>
                    <li>Stop the service.</li>
                    <li>
                      Run <code>relay backup restore</code> with the name of the backup.
                    </li>
                    <li>Start the service.</li>
                  </ol>
                  <p>Restore a backup on a test service once a month.</p>
                </Prose>
              </Stack>
            </Split>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
