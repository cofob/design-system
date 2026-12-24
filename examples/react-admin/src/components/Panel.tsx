import { Card, Heading, Inline, Stack, Text } from "@cofob/design-system-react";
import { useId, type ReactNode } from "react";

interface PanelProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** A card with a heading. */
export function Panel({ title, description, actions, children }: PanelProps) {
  const id = useId();
  return (
    <Card as="section" aria-labelledby={id}>
      <Stack>
        <Inline justify="between">
          <Stack gap="xs">
            <Heading level={2} size="sm" id={id}>
              {title}
            </Heading>
            {description && (
              <Text size="sm" tone="muted">
                {description}
              </Text>
            )}
          </Stack>
          {actions}
        </Inline>
        {children}
      </Stack>
    </Card>
  );
}
