import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../api";
import type { Resource } from "../store/store";

/** Loads data that only one page needs. `task` must keep its identity while the request stays the same. */
export function useRequest<Data>(task: () => Promise<Data>) {
  const [resource, setResource] = useState<Resource<Data>>({ loading: true });
  const latest = useRef(0);

  const run = useCallback(async () => {
    const id = ++latest.current;
    let next: Resource<Data>;
    try {
      next = { data: await task(), loading: false };
    } catch (error) {
      next = { loading: false, error: errorMessage(error) };
    }
    if (id === latest.current) setResource(next);
  }, [task]);

  useEffect(() => {
    void run();
    return () => {
      latest.current += 1;
    };
  }, [run]);

  const reload = () => {
    setResource((previous) => ({ ...previous, loading: true }));
    void run();
  };
  return { ...resource, reload };
}
