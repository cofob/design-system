import { Alert } from "@cofob/design-system-react";
import type { FormProblem } from "./formProblem";

export function FormFailure({ title, problem }: { title: string; problem: FormProblem | undefined }) {
  if (!problem?.message) return null;
  return (
    <Alert tone="danger" title={title}>
      <p>{problem.message}</p>
    </Alert>
  );
}
