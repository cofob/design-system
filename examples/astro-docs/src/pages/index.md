---
layout: ../layouts/Docs.astro
---

`relay` receives webhooks on a public address and sends them to a service on your computer. It stores each webhook, tries again after an error, and can send a webhook a second time.

## Requirements

- Node.js 24 or newer
- 60 MB of free disk space
- A port that the sender can reach, for example 8080

## Install the command

::::tabs{sync=os label="Operating system"}
:::tab[Linux]

```console
$ npm install --global relay
added 1 package in 2s
$ relay --version
2.3.1
```

If npm reports `EACCES`, your user cannot write to the global folder. Set another folder one time:

```sh
npm config set prefix ~/.local
```

:::
:::tab[macOS]

```console
$ brew install node
$ npm install --global relay
added 1 package in 2s
$ relay --version
2.3.1
```

The first start opens a question of the firewall. Select **Allow**.
:::
:::tab[Windows]

```console
$ winget install OpenJS.NodeJS.LTS
$ npm install --global relay
added 1 package in 3s
$ relay --version
2.3.1
```

Use PowerShell or Windows Terminal. The commands on the other pages are the same.
:::
::::

## Update

```sh
npm install --global relay@latest
```

An update keeps `relay.json` and the stored webhooks. After an update from version 1, run `relay start` one time in the old folder: it moves the JSON files to the SQLite file.

:::warning
Version 2 cannot read the option `resend`. Remove it from `relay.json` before the update.
:::

## Remove

```sh
npm uninstall --global relay
```

The file `relay.db` stays in your project. Delete it yourself.
