---
layout: ../../layouts/Docs.astro
---

All commands accept `--config <file>`. Without it, they read `relay.json` from the current folder. An option on the command line replaces the value in the file.

## relay start

Starts the server. It stops when you press :kbd[Ctrl+C].

```sh
relay start --target http://localhost:3000 --port 9000
```

| Option           | Default     | Effect                             |
| ---------------- | ----------- | ---------------------------------- |
| `--target <url>` | none        | Address that receives the webhooks |
| `--port <port>`  | `8080`      | Port for webhooks                  |
| `--host <host>`  | `127.0.0.1` | Address on which the relay listens |
| `--quiet`        | off         | Prints only errors                 |

## relay list

Prints the last 100 webhooks, the newest first.

```console
$ relay list --failed --limit 2
ID   TIME      PATH       STATUS   ATTEMPTS
42   09:41:07  /orders    failed   4
38   09:12:55  /payments  failed   4
```

| Option             | Default | Effect                                        |
| ------------------ | ------- | --------------------------------------------- |
| `--failed`         | off     | Only webhooks that the target did not accept  |
| `--since <time>`   | none    | Only newer webhooks, for example `2h` or `3d` |
| `--limit <number>` | `100`   | Number of webhooks                            |
| `--json`           | off     | One JSON object on each line                  |

## relay show

Prints the headers, the body, and the attempts of one webhook.

```sh
relay show 42
```

`--body` prints only the body, so that you can send it to a file or to another command.

## relay replay

Sends a webhook again. The command needs an ID from `relay list`.

```sh
relay replay 42
```

| Option           | Default | Effect                                         |
| ---------------- | ------- | ---------------------------------------------- |
| `--failed`       | off     | Replays all failed webhooks instead of one     |
| `--target <url>` | none    | Sends to another address                       |
| `--edit`         | off     | Opens the body in `$EDITOR` before the request |

## relay tail

::since{version="2.3"}

Prints new webhooks of a relay that runs as a service.

```sh
relay tail --path '/orders/*'
```

## relay check

Reads the configuration and prints each error with its line. It sends nothing. With `--path`, it also prints the [target of a path](/guides/routes/#test-the-routes).

```sh
relay check
```

## relay service

::since{version="2.1"}

`install`, `uninstall`, and `status` control the [service](/guides/service/) of the current user.

```sh
relay service status
```
