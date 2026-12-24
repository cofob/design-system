<script lang="ts">
  import {
    type CommandGroup,
    type CommandItem,
    Button,
    CommandPalette,
    IconButton,
    Kbd,
  } from "@cofob/design-system-svelte";
  import { matchesCommand } from "@cofob/design-system-css";
  import { Search } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { phone } from "$lib/screen";
  import { paths, toPlainText, url } from "$lib/references";
  import { channels, workspace } from "$lib/store.svelte";

  const RESULTS = 6;

  const pages: CommandGroup[] = [
    {
      id: "pages",
      label: "Pages",
      commands: [
        { id: "page-today", label: "Today", href: url("/") },
        ...channels.map(({ id, topic }) => ({
          id: `page-${id}`,
          label: id,
          description: topic,
          href: url(paths.channel(id)),
        })),
        { id: "page-notes", label: "Notes", href: url("/notes/") },
        { id: "page-files", label: "Files", href: url("/files/") },
        { id: "page-tasks", label: "Tasks", href: url("/tasks/") },
      ],
    },
    {
      id: "actions",
      label: "Actions",
      commands: [
        { id: "new-task", label: "New task", href: url("/tasks/?new") },
        {
          id: "new-note",
          label: "New note",
          onSelect: () => void goto(url(paths.note(workspace.addNote()))),
        },
        { id: "upload", label: "Upload files", href: url("/files/?upload") },
      ],
    },
  ];

  /** Searches all data. A command shows the text around the first match. */
  async function search(query: string): Promise<CommandGroup[]> {
    const group = (id: string, label: string, commands: CommandItem[]) => ({
      id,
      label,
      commands: commands
        .filter((command) => matchesCommand(command, query))
        .slice(0, RESULTS)
        .map((command) => ({ ...command, description: excerpt(command.description ?? "", query) })),
    });
    return [
      group(
        "tasks",
        "Tasks",
        workspace.tasks.map(({ id, title, description }) => ({
          id: `task-${id}`,
          label: title,
          description,
          href: url(paths.task(id)),
        })),
      ),
      group(
        "notes",
        "Notes",
        workspace.notes.map(({ id, title, body, tags }) => ({
          id: `note-${id}`,
          label: title || "Note without a title",
          description: toPlainText(body),
          keywords: tags,
          href: url(paths.note(id)),
        })),
      ),
      group(
        "files",
        "Files",
        workspace.files.map(({ id, name }) => ({ id: `file-${id}`, label: name, href: url(paths.file(id)) })),
      ),
      group(
        "messages",
        "Messages",
        workspace.messages
          .filter(({ text }) => text)
          .toReversed()
          .map(({ id, author, channel, text }) => ({
            id: `message-${id}`,
            label: `${workspace.person(author).name} in ${channel}`,
            description: toPlainText(text),
            href: url(paths.message(channel, id)),
          })),
      ),
    ].filter(({ commands }) => commands.length > 0);
  }

  function excerpt(text: string, query: string) {
    const position = text.toLowerCase().indexOf(query.trim().toLowerCase().split(/\s+/)[0]);
    const start = position < 40 ? 0 : text.indexOf(" ", position - 30) + 1;
    return `${start > 0 ? "…" : ""}${text.slice(start, start + 100)}${start + 100 < text.length ? "…" : ""}`;
  }
</script>

<CommandPalette
  groups={pages}
  {search}
  shortcut="mod+k"
  label="Search"
  placeholder="Messages, notes, files, tasks"
  emptyLabel="Nothing found"
>
  {#snippet trigger({ open, expanded, controls, keyShortcuts })}
    {#if phone.current}<IconButton
        label="Search"
        variant="ghost"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        aria-keyshortcuts={keyShortcuts}
        onclick={open}><Search aria-hidden="true" /></IconButton
      >{:else}<Button
        variant="secondary"
        size="sm"
        aria-label="Search"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        aria-keyshortcuts={keyShortcuts}
        onclick={open}
      >
        {#snippet leading()}<Search aria-hidden="true" />{/snippet}
        Search
        {#snippet trailing()}<Kbd shortcut="mod+k" />{/snippet}
      </Button>
    {/if}
  {/snippet}
</CommandPalette>
