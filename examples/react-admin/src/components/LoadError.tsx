import { Alert, Button } from "@cofob/design-system-react";

interface LoadErrorProps {
  title: string;
  error: string;
  loading?: boolean;
  onRetry: () => void;
}

export function LoadError({ title, error, loading, onRetry }: LoadErrorProps) {
  return (
    <Alert tone="danger" title={title}>
      <p>{error}</p>
      <Button variant="secondary" size="sm" loading={loading} onClick={onRetry}>
        Try again
      </Button>
    </Alert>
  );
}
