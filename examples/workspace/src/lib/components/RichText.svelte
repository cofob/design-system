<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import { InlineEmoji, Link } from "@cofob/design-system-svelte";
  import type { ComponentProps, Snippet } from "svelte";
  import { emojiImage, emojiNames } from "$lib/data/emoji";
  import { parseReference, paths, toMarkdown, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import PersonCard from "./PersonCard.svelte";

  let {
    source,
    ...rest
  }: { source: string } & Omit<ComponentProps<typeof Markdown>, "source" | "components"> = $props();

  const markdown = $derived(toMarkdown(source, workspace.people));
</script>

{#snippet link({ href, children }: { href: string; children: Snippet })}
  {@const reference = parseReference(href)}
  {#if reference?.type === "person"}
    {@const person = workspace.person(reference.id)}
    <PersonCard {person} label={`@${person.name.split(" ")[0]}`} />
  {:else if reference?.type === "note" || reference?.type === "task" || reference?.type === "file"}
    <Link href={url(paths[reference.type](reference.id))}>{@render children()}</Link>
  {:else}
    <Link {href}>{@render children()}</Link>
  {/if}
{/snippet}

{#snippet image({ src, alt }: { src: string; alt: string })}
  {@const name = parseReference(src)?.id}
  {#if name && emojiNames.includes(name)}
    <InlineEmoji image={emojiImage(name)} />
  {:else}
    <img {src} {alt} loading="lazy" />
  {/if}
{/snippet}

<Markdown
  {...rest}
  source={markdown}
  imageProtocols={["http", "https", "data", "blob"]}
  components={{ link, image }}
/>
