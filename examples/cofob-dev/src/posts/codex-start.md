---
title: "codex-start: Codex in a separate container"
description: Codex in an isolated Docker environment with separate git worktrees.
published: "2026-07-10"
tags: [project, vibecoding]
---

<script>
  import { Alert, ChatThread, ResponsiveImage, TerminalCodeBlock } from "@cofob/design-system-svelte";
  import Recording from "$lib/Recording.svelte";

  const installation = [
    {
      command:
        "curl --proto '=https' --tlsv1.2 -fsSLo install.sh \\\n  https://github.com/cofob/codex-start/releases/latest/download/install.sh",
    },
    { command: "sh install.sh", output: "Verified OK\nInstalled codex-start 0.1.6 to /root/.local/bin/codex-start" },
  ];

  const messages = [
    { id: "1", author: "cofob", text: "I wrote a wrapper around pi that runs it in Docker, without network, in a separate git worktree" },
    { id: "2", author: "cofob", text: "The presets are a set of sh files and Dockerfiles" },
    {
      id: "3",
      author: "cofob",
      text: "Here is the code:",
      link: "https://gist.github.com/cofob/4c9a7e2fdd71410fae65005633378a5c",
      linkLabel: "gist.github.com",
      linkExternal: true,
    },
  ];
</script>

<Alert tone="warning">I wrote this code only for my own tasks. I do not guarantee that it works for you.</Alert>

Codex has few limits by default. It can read almost everything, write to the project folder, and run commands without network access. It also likes to read secrets by accident.

I wanted a tool that manages worktrees and lets agents work inside them without approvals, so I made [codex-start](https://github.com/cofob/codex-start).

<ResponsiveImage
image={{
    src: "visualization.webp",
    alt: "Two isolated Codex worktrees in Docker that share SSH, .git and ~/.config",
    width: 1333,
    height: 605,
  }}
/>

It runs Codex in reproducible Docker or Podman environments, creates a separate git worktree for each agent, and lets me run any number of agents in parallel. There are environments for Rust, web, and uv.

## Installation

<TerminalCodeBlock entries={installation} label="Install codex-start" />

Start it from a Git repository:

```sh {2}
# Detect the environment from the project files.
codex-start run

# Open a shell with the same mounts and caches.
codex-start shell uv
```

<Recording file="codex-start-demo.cast" label="codex-start in a terminal" />

## The sandbox of Codex

I also tried to set up the sandbox of Codex itself, but I did not get the result that I wanted. The rules were too weak, or too strong and in the way.

## pi-start

The first version was `pi-start`. This is what I wrote about it in a chat:

<ChatThread {messages} label="My messages about pi-start" />

It started as about a thousand lines of Bash and grew to 2,500. That was too hard to maintain, so I wrote `codex-start`.
