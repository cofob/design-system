---
layout: ../../layouts/Docs.astro
---

The relay prints its log to the terminal. A service writes it to the log of the system.

## Read the log of a service

::::tabs{sync=os label="Operating system"}
:::tab[Linux]

```sh
journalctl --user -u relay --since today
```

:::
:::tab[macOS]

```sh
tail -f ~/Library/Logs/relay.log
```

:::
:::tab[Windows]

```sh
Get-Content $env:LOCALAPPDATA\relay\relay.log -Wait
```

:::
::::

## Levels

| Level   | Content                                                   |
| ------- | --------------------------------------------------------- |
| `error` | The relay cannot continue.                                |
| `warn`  | A webhook failed, or a request was rejected.              |
| `info`  | One line for each webhook. This is the default.           |
| `debug` | Headers of each request. The bodies are never in the log. |

Change the level for one start:

```sh
RELAY_LOG=debug relay start
```

## JSON lines

::since{version="2.3"}

A program can read the log more easily if each line is a JSON object:

:::files

```json title="relay.json" {3}
{
  "target": "http://localhost:3000",
  "log": { "format": "json" }
}
```

```json title="Output"
{"level":"info","time":"2026-11-24T09:41:07Z","id":42,"path":"/orders","status":200,"ms":38}
{"level":"warn","time":"2026-11-24T09:41:09Z","id":43,"path":"/orders","status":500,"ms":12,"attempt":1}
```

:::

Print only failed attempts with `jq`:

```sh
relay start | jq 'select(.level == "warn")'
```
