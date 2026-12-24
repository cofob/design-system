import type { CommandGroupModel } from "./types.js";

/** Loads command groups for a query. The signal aborts when the answer is no longer needed. */
export type CommandSearch<Group extends CommandGroupModel = CommandGroupModel> = (
  query: string,
  signal: AbortSignal,
) => Promise<readonly Group[]>;

export interface CommandSearchState<Group extends CommandGroupModel = CommandGroupModel> {
  /** Groups of the last successful request. They stay while the next request runs. */
  groups: readonly Group[];
  loading: boolean;
  failed: boolean;
  /** Changes with each new set of groups. */
  revision: number;
}

export interface CommandSearchController {
  /** Requests groups after a short pause. An empty query removes the groups. */
  run(query: string): void;
  /** Drops the pending request and keeps the groups. */
  stop(): void;
}

const SEARCH_DELAY_MS = 200;

/** Runs one search at a time for a command palette. Answers to older queries are dropped. */
export function createCommandSearch<Group extends CommandGroupModel>(
  search: CommandSearch<Group>,
  onChange: (state: CommandSearchState<Group>) => void,
): CommandSearchController {
  let state: CommandSearchState<Group> = { groups: [], loading: false, failed: false, revision: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request: AbortController | undefined;

  const update = (next: Partial<CommandSearchState<Group>>) => {
    const revision = next.groups ? state.revision + 1 : state.revision;
    state = { ...state, ...next, revision };
    onChange(state);
  };
  const cancel = () => {
    clearTimeout(timer);
    request?.abort();
    request = undefined;
  };
  const load = async (query: string) => {
    const { signal } = (request = new AbortController());
    try {
      const groups = await search(query, signal);
      if (!signal.aborted) update({ groups, loading: false });
    } catch {
      if (!signal.aborted) update({ groups: [], loading: false, failed: true });
    }
  };

  return {
    run(value) {
      cancel();
      const query = value.trim();
      if (query) {
        if (!state.loading) update({ loading: true, failed: false });
        timer = setTimeout(() => void load(query), SEARCH_DELAY_MS);
      } else if (state.groups.length > 0 || state.loading || state.failed) {
        update({ groups: [], loading: false, failed: false });
      }
    },
    stop() {
      cancel();
      if (state.loading) update({ loading: false });
    },
  };
}
