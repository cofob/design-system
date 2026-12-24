import "@cofob/design-system-css/index.css";
import {
  AppShell,
  Button,
  Container,
  Heading,
  Navbar,
  Section,
  SkipLink,
  Stack,
  Text,
  ThemeProvider,
  ThemeToggle,
  ToastProvider,
  ToastViewport,
  useToast,
} from "@cofob/design-system-react";
import { createRoot } from "react-dom/client";

function App() {
  const { toast } = useToast();
  return (
    <AppShell>
      <SkipLink />
      <Navbar
        brand="Notes"
        links={[{ label: "All notes", href: "/", current: true }]}
        actions={<ThemeToggle />}
      />
      <main id="main-content" tabIndex={-1}>
        <Container>
          <Section>
            <Stack align="start">
              <Heading level={1} size="2xl">
                All notes
              </Heading>
              <Text tone="muted">3 notes</Text>
              <Button onClick={() => toast({ title: "Notes saved", tone: "success" })}>Save</Button>
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}

createRoot(document.querySelector("#root")!).render(
  <ThemeProvider>
    <ToastProvider>
      <App />
      <ToastViewport />
    </ToastProvider>
  </ThemeProvider>,
);
