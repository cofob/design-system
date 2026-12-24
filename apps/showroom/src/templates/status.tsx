import {
  AppShell,
  Container,
  Heading,
  Section,
  Stack,
  StatusIndicator,
  Timeline,
  UptimeBar,
  type UptimePeriod,
} from "@cofob/design-system-react";

const dayFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

/** The 30 days until 19 July 2026. `problems` has the days that were not operational. */
function getDays(
  problems: Partial<Record<number, Pick<UptimePeriod, "status" | "tone">>> = {},
): UptimePeriod[] {
  return Array.from({ length: 30 }, (_, index) => ({
    label: dayFormat.format(Date.UTC(2026, 6, index - 10)),
    status: "Operational",
    tone: "success",
    ...problems[index],
  }));
}

const services = [
  { name: "API", uptime: "99.61%", days: getDays({ 16: { status: "Down", tone: "danger" } }) },
  { name: "Mail", uptime: "99.95%", days: getDays({ 29: { status: "Slow", tone: "warning" } }) },
  { name: "Website", uptime: "100%", days: getDays() },
];

const incidents = [
  {
    id: "mail",
    title: "Mail is slow",
    time: "19 July 2026",
    dateTime: "2026-07-19",
    body: "New messages arrive up to 10 minutes late. We added a second server.",
    tone: "warning",
  },
  {
    id: "api",
    title: "API was down",
    time: "6 July 2026",
    dateTime: "2026-07-06",
    body: "The disk of the database was full. The API was down for 2 hours and 48 minutes.",
    tone: "danger",
  },
] as const;

export function StatusPage() {
  return (
    <AppShell>
      <main>
        <Container size="narrow">
          <Section>
            <Stack gap="lg">
              <Heading level={1} size="2xl">
                Status
              </Heading>
              <StatusIndicator tone="warning">
                Mail is slow. All other services are operational.
              </StatusIndicator>
              {services.map(({ name, uptime, days }) => (
                <UptimeBar key={name} label={name} valueLabel={uptime} periods={days} />
              ))}
              <Heading level={2} size="lg">
                Incidents
              </Heading>
              <Timeline aria-label="Incidents" items={incidents} />
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
