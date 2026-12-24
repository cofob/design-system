import { Button, Card, Heading } from "@cofob/design-system-react";

export function CardSectionsExample() {
  return (
    <Card>
      <div className="cf-card__header">
        <Heading level={3} size="sm">
          Storage
        </Heading>
      </div>
      <div className="cf-card__body">4.2 GB of 10 GB used.</div>
      <div className="cf-card__footer">
        <Button size="sm">Upgrade</Button>
      </div>
    </Card>
  );
}
