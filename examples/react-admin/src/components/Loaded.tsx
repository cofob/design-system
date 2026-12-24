import { Skeleton, Stack, VisuallyHidden } from "@cofob/design-system-react";
import type { ReactNode } from "react";
import type { Resource } from "../store/store";
import { LoadError } from "./LoadError";

interface LoadedProps<Data> {
  /** Name of the data in messages, such as "backups". */
  name: string;
  resource: Resource<Data>;
  onRetry: () => void;
  /** Placeholder. Without it, three lines show. */
  placeholder?: ReactNode;
  children: (data: Data) => ReactNode;
}

/** Shows a placeholder, an error, or the data. Old data stays below the error of a reload. */
export function Loaded<Data>({ name, resource, onRetry, placeholder, children }: LoadedProps<Data>) {
  const { data, error, loading } = resource;
  return (
    <>
      {error && (
        <LoadError title={`The ${name} did not load`} error={error} loading={loading} onRetry={onRetry} />
      )}
      {data !== undefined
        ? children(data)
        : !error &&
          (placeholder ?? (
            <Stack>
              <VisuallyHidden role="status">Loading {name}</VisuallyHidden>
              <Skeleton width="40%" />
              <Skeleton />
              <Skeleton width="70%" />
            </Stack>
          ))}
    </>
  );
}
