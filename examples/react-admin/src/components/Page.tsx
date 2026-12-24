import { Container, Heading, Inline, Section, Stack } from "@cofob/design-system-react";
import { useEffect, type ReactNode } from "react";

interface PageProps {
  /** Text of the h1 and the browser tab. */
  title: string;
  /** Text in the browser tab if it differs from the h1. */
  documentTitle?: string;
  /** Content after the title in the same row, such as a status. */
  status?: ReactNode;
  actions?: ReactNode;
  before?: ReactNode;
  children: ReactNode;
}

export function Page({ title, documentTitle = title, status, actions, before, children }: PageProps) {
  useEffect(() => {
    document.title = `${documentTitle} · Berth`;
  }, [documentTitle]);

  return (
    <Container size="wide">
      <Section spacing="sm">
        <Stack gap="lg">
          <Stack gap="sm">
            {before}
            <Inline justify="between">
              <Inline gap="md">
                <Heading level={1} size="lg">
                  {title}
                </Heading>
                {status}
              </Inline>
              {actions && (
                <Inline gap="sm" className="cf-screen-only">
                  {actions}
                </Inline>
              )}
            </Inline>
          </Stack>
          <Stack>{children}</Stack>
        </Stack>
      </Section>
    </Container>
  );
}
