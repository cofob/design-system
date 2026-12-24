import {
  Alert,
  Button,
  EmptyState,
  Inline,
  Log,
  SearchField,
  Stack,
  Text,
  ToggleGroup,
  usePolling,
} from "@cofob/design-system-react";
import { Download, Pause, Play } from "lucide-react";
import { useCallback, useRef, useState, type CSSProperties } from "react";
import { api, errorMessage } from "../../api";
import { Loaded } from "../../components/Loaded";
import { useSettings } from "../../store/store";
import { logLevels, type LogLine, type Service } from "../../types";

const INTERVAL = 1200;
const MAX_LINES = 600;
/** The log fills the window below the header and the filters. */
const logStyle = { "--cf-log-max-height": "max(16rem, 100dvh - 24rem)" } as CSSProperties;

function download(name: string, lines: readonly LogLine[]) {
  const text = lines
    .map(
      ({ time, level, text: message }) => `${new Date(time).toISOString()} ${level.padEnd(5)} ${message}\n`,
    )
    .join("");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Loads only the new lines at each poll and keeps the last ones. */
function useLog(serviceId: string, enabled: boolean) {
  const lines = useRef<LogLine[]>([]);
  const task = useCallback(async () => {
    const added = await api.getLog(serviceId, lines.current.at(-1)?.id);
    lines.current = [...lines.current, ...added].slice(-MAX_LINES);
    return lines.current;
  }, [serviceId]);
  return usePolling(task, { interval: INTERVAL, enabled });
}

export function Logs({ service }: { service: Service }) {
  const { locale, timeZone } = useSettings();
  const [paused, setPaused] = useState(false);
  const [levels, setLevels] = useState<readonly string[]>(["info", "warn", "error"]);
  const [query, setQuery] = useState("");
  const { data, error, loading, refresh } = useLog(service.id, !paused);
  const search = query.trim();

  const lines = (data ?? []).filter(
    ({ level, text }) => levels.includes(level) && text.toLowerCase().includes(search.toLowerCase()),
  );

  if (!data)
    return (
      <Loaded
        name="log"
        resource={{ loading, ...(error !== undefined && { error: errorMessage(error) }) }}
        onRetry={() => void refresh()}
      >
        {() => null}
      </Loaded>
    );
  if (data.length === 0 && service.status !== "running")
    return <EmptyState title="No lines" description={`${service.id} is ${service.status}.`} />;

  return (
    <Stack>
      <Inline align="end" justify="between" className="cf-screen-only">
        <Inline align="end" gap="sm">
          <SearchField label="Search" value={query} onValueChange={setQuery} />
          <ToggleGroup
            label="Levels"
            multiple
            items={logLevels.map((level) => ({ value: level, label: level }))}
            value={levels}
            onValueChange={setLevels}
          />
        </Inline>
        <Inline gap="sm">
          <Button variant="secondary" startIcon={paused ? Play : Pause} onClick={() => setPaused(!paused)}>
            {paused ? "Continue" : "Pause"}
          </Button>
          <Button
            variant="secondary"
            startIcon={Download}
            disabled={lines.length === 0}
            onClick={() => download(`${service.id}.log`, lines)}
          >
            Download
          </Button>
        </Inline>
      </Inline>
      {error !== undefined && (
        <Alert tone="danger" title="No new lines">
          <p>{errorMessage(error)} The next request starts in a moment.</p>
        </Alert>
      )}
      <Log
        label={`Log of ${service.id}`}
        lines={lines}
        query={search}
        locale={locale}
        timeZone={timeZone}
        style={logStyle}
      />
      <Text size="sm" tone="muted">
        {lines.length} of {data.length} lines
        {paused && ", paused"}
      </Text>
    </Stack>
  );
}
