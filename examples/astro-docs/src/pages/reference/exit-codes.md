---
layout: ../../layouts/Docs.astro
---

## Exit codes

| Code | Meaning                                                      |
| ---- | ------------------------------------------------------------ |
| 0    | The command finished without an error.                       |
| 1    | A webhook was not delivered. Only `relay replay` returns it. |
| 2    | The command line or `relay.json` has an error.               |
| 3    | The port is in use.                                          |
| 4    | The storage file is locked or damaged.                       |

Use the code in a script:

```sh
relay check || exit 1
relay replay --failed || echo "Some webhooks failed again"
```

## Environment variables

A variable replaces the value in `relay.json`. An option on the command line replaces both.

| Variable       | Same as                             |
| -------------- | ----------------------------------- |
| `RELAY_TARGET` | `target`                            |
| `RELAY_PORT`   | `port`                              |
| `RELAY_STORE`  | `store.path`                        |
| `RELAY_LOG`    | `log.level`                         |
| `NO_COLOR`     | Text without colors, for each value |

The relay also reads a file with the name `.env` in the current folder.
