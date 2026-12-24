---
layout: ../../layouts/Docs.astro
---

::since{version="2.1"}

A service starts with the system and starts again after an error. Put `relay.json` in a folder that stays, and run the command there.

## Install the service

::::tabs{sync=os label="Operating system"}
:::tab[Linux]

```console
$ relay service install
Created ~/.config/systemd/user/relay.service
$ systemctl --user enable --now relay
```

User services stop when you log out. To keep the relay on, run this command one time:

```sh
sudo loginctl enable-linger $USER
```

:::
:::tab[macOS]

```console
$ relay service install
Created ~/Library/LaunchAgents/relay.plist
$ launchctl load ~/Library/LaunchAgents/relay.plist
```

The service starts when you log in.
:::
:::tab[Windows]

```console
$ relay service install
Created the task "relay" in Task Scheduler
$ schtasks /run /tn relay
```

Use a terminal with administrator rights. The task starts with the system.
:::
::::

## Check the service

```console
$ relay service status
running, process 4182, started 2 minutes ago
```

If the state is `stopped`, read the [log](/help/logs/).

## Use a container

The image has the same command. Mount one folder for the configuration and the stored webhooks:

:::files

```yaml title="compose.yaml" {6-8}
services:
  relay:
    image: node:24-alpine
    command: npx relay start
    working_dir: /data
    ports: ["8080:8080"]
    volumes: ["./relay:/data"]
    restart: unless-stopped
```

```json title="relay/relay.json" {2-3}
{
  "target": "http://app:3000",
  "host": "0.0.0.0"
}
```

:::

:::warning
In a container, set `host` to `0.0.0.0`. With the default, the relay accepts only requests from its own container.
:::

## Remove the service

```sh
relay service uninstall
```

The command stops the service. It does not delete `relay.json` or `relay.db`.
