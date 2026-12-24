import {
  AppShell,
  Card,
  Container,
  Grid,
  Heading,
  Meter,
  Navbar,
  RelativeTime,
  Section,
  Sidebar,
  SkipLink,
  Sparkline,
  Stack,
  Stat,
  StatusIndicator,
  Table,
  ThemeToggle,
} from "@cofob/design-system-react";

const groups = [
  {
    id: "main",
    links: [
      { href: "/admin/", label: "Overview", current: true },
      { href: "/admin/services/", label: "Services" },
      { href: "/admin/deployments/", label: "Deployments" },
    ],
  },
  {
    id: "account",
    label: "Account",
    links: [
      { href: "/admin/members/", label: "Members" },
      { href: "/admin/settings/", label: "Settings" },
    ],
  },
];

const deployments = [
  { service: "website", status: "Running", tone: "accent", time: "2026-07-19T09:41:00Z" },
  { service: "api", status: "Finished", tone: "success", time: "2026-07-19T08:15:00Z" },
  { service: "mail", status: "Failed", tone: "danger", time: "2026-07-18T17:02:00Z" },
] as const;

const slowRequests = [
  { path: "/api/reports", time: "840 ms" },
  { path: "/api/search", time: "410 ms" },
  { path: "/api/files", time: "265 ms" },
];

export function AdminPage() {
  return (
    <AppShell style={{ maxInlineSize: "98rem", marginInline: "auto" }}>
      <SkipLink />
      <header>
        <Navbar brand="Relay" links={[]} collapseAt="never" actions={<ThemeToggle />} />
      </header>
      <Sidebar label="Admin" groups={groups} />
      <main id="main-content" tabIndex={-1}>
        <Container size="wide">
          <Section>
            <Stack gap="lg">
              <Heading level={1} size="2xl">
                Overview
              </Heading>
              <Grid columns={3} minColumnWidth="14rem">
                <Card>
                  <Stack>
                    <Stat label="Requests today" value="48,210" />
                    <Sparkline
                      values={[31, 28, 35, 33, 41, 39, 48]}
                      label="Last 7 days: from 31 to 48 thousand"
                    />
                  </Stack>
                </Card>
                <Card>
                  <Stack>
                    <Stat label="Response time" value="124 ms" />
                    <Sparkline
                      values={[180, 172, 176, 150, 141, 130, 124]}
                      label="Last 7 days: from 180 to 124 ms"
                    />
                  </Stack>
                </Card>
                <Card>
                  <Stack>
                    <Stat label="Services" value="8" />
                    <Meter label="Storage" value={31} max={50} valueLabel="31 of 50 GB" />
                  </Stack>
                </Card>
              </Grid>
              <Grid columns={2} minColumnWidth="24rem">
                <Stack>
                  <Heading level={2} size="lg">
                    Deployments
                  </Heading>
                  <Table label="Deployments" minWidth="0">
                    <thead>
                      <tr>
                        <th scope="col">Service</th>
                        <th scope="col">Status</th>
                        <th scope="col">Started</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deployments.map(({ service, status, tone, time }) => (
                        <tr key={service}>
                          <th scope="row">{service}</th>
                          <td>
                            <StatusIndicator tone={tone}>{status}</StatusIndicator>
                          </td>
                          <td>
                            <RelativeTime value={time} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Stack>
                <Stack>
                  <Heading level={2} size="lg">
                    Slow requests
                  </Heading>
                  <Table label="Slow requests" minWidth="0">
                    <thead>
                      <tr>
                        <th scope="col">Path</th>
                        <th scope="col" data-numeric>
                          Time
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {slowRequests.map(({ path, time }) => (
                        <tr key={path}>
                          <th scope="row">{path}</th>
                          <td data-numeric>{time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Stack>
              </Grid>
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
