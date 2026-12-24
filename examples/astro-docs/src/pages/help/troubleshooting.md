---
layout: ../../layouts/Docs.astro
---

Run `relay check` first. It finds errors in `relay.json` and tells you the line.

## The port is in use

```txt
Error: port 8080 is in use (exit code 3)
```

Another program listens on the port, or a second relay runs as a service. Find the program:

::::tabs{sync=os label="Operating system"}
:::tab[Linux]

```sh
ss -ltnp 'sport = :8080'
```

:::
:::tab[macOS]

```sh
lsof -nP -iTCP:8080 -sTCP:LISTEN
```

:::
:::tab[Windows]

```sh
Get-NetTCPConnection -LocalPort 8080 -State Listen
```

:::
::::

Stop the program, or start the relay on another port with `--port`.

## No webhooks arrive

1. Send a request from the same computer: `curl -i http://localhost:8080`. If it fails, the relay does not run.
2. Send a request from another network to your public address. If it fails, check the firewall and the [proxy](/guides/reverse-proxy/).
3. Read the delivery log of the sender. A status of 401 means a wrong [signature](/guides/signatures/).

## Each webhook fails

The relay reaches the target, but the target returns an error. Look at the last attempt:

```console
$ relay show 42
POST /orders
Attempt 4 of 4: 500 Internal Server Error, 12 ms
```

If the line contains `ECONNREFUSED`, the target does not run, or its address in `relay.json` is wrong. In a container, `localhost` is the container itself. Use the name of the other container.

## The proxy returns 502

The proxy and the relay use different addresses. The relay listens on `127.0.0.1` by default. If the proxy runs in a container or on another computer, set `host` to `0.0.0.0` and close the port in the firewall.

## The storage file is locked

```txt
Error: relay.db is locked by process 4182 (exit code 4)
```

Two relays use the same folder. Stop one of them, or set another `store.path`.

:::danger[Do not delete relay.db-wal]
This file contains the newest webhooks. SQLite removes it when the relay stops.
:::
