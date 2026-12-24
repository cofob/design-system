import { Button, EmptyState } from "@cofob/design-system-react";
import { FileText } from "lucide-react";

export function EmptyStateIconExample() {
  return (
    <EmptyState
      icon={FileText}
      title="No posts"
      description="Posts are private until you publish them."
      action={<Button size="sm">Create a post</Button>}
    />
  );
}
