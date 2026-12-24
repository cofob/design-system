<script lang="ts">
  import {
    type ListItem,
    Button,
    Container,
    EmptyState,
    FormatBytes,
    Grid,
    Heading,
    Highlight,
    Inline,
    Lightbox,
    Link,
    List,
    RelativeTime,
    SearchField,
    Section,
    SegmentedControl,
    Select,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";
  import { Upload } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import FileDetails from "$lib/components/FileDetails.svelte";
  import FileIcon from "$lib/components/FileIcon.svelte";
  import MasterDetail from "$lib/components/MasterDetail.svelte";
  import UploadDialog from "$lib/components/UploadDialog.svelte";
  import { paths, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";

  const kinds = [
    { value: "all", label: "All types" },
    { value: "image", label: "Images" },
    { value: "video", label: "Videos" },
    { value: "audio", label: "Sounds" },
    { value: "recording", label: "Terminal recordings" },
    { value: "text", label: "Text" },
  ];

  let query = $state("");
  let kind = $state("all");
  let layout = $state("grid");

  const file = $derived(workspace.file(page.url.searchParams.get("file")));
  const uploadOpen = $derived(page.url.searchParams.has("upload"));

  const found = $derived(
    workspace.files.filter(
      (item) =>
        (kind === "all" || item.kind === kind) &&
        item.name.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
</script>

<svelte:head><title>Files — Weather station</title></svelte:head>

{#snippet icon({ id }: ListItem)}
  {@const item = workspace.file(id)}
  {#if item}<FileIcon kind={item.kind} />{/if}
{/snippet}

{#snippet name({ id }: ListItem)}<Highlight text={workspace.file(id)?.name ?? ""} {query} />{/snippet}

{#snippet added({ id }: ListItem)}
  {@const item = workspace.file(id)}
  {#if item}{workspace.person(item.author).name}, <RelativeTime value={item.at} now={Date.now()} />{/if}
{/snippet}

{#snippet size({ id }: ListItem)}<FormatBytes value={workspace.file(id)?.size ?? 0} />{/snippet}

{#snippet details()}{#if file}{#key file.id}<FileDetails {file} />{/key}{/if}{/snippet}

<MasterDetail details={file && details} emptyTitle="Select a file" rows={layout === "list"}>
  <Container>
    <Section spacing="sm">
      <Stack>
        <Inline justify="between">
          <Heading level={1} size="xl">Files</Heading>
          <Button onclick={() => void goto(url("/files/?upload"), { keepFocus: true })}>
            {#snippet leading()}<Upload aria-hidden="true" />{/snippet}
            Upload
          </Button>
        </Inline>

        <Inline gap="sm">
          <SearchField aria-label="Search in files" placeholder="Search in files" bind:value={query} />
          <div><Select aria-label="Type" options={kinds} bind:value={kind} /></div>
          <SegmentedControl
            label="Layout"
            labelHidden
            options={[
              { value: "grid", label: "Grid" },
              { value: "list", label: "List" },
            ]}
            bind:value={layout}
          />
        </Inline>

        {#if found.length === 0}
          <EmptyState title="No files found">
            {#snippet action()}
              <Button
                variant="secondary"
                onclick={() => {
                  query = "";
                  kind = "all";
                }}>Show all files</Button
              >
            {/snippet}
          </EmptyState>
        {:else if layout === "list"}
          <List
            items={found.map(({ id }) => ({
              id,
              title: name,
              description: added,
              leading: icon,
              trailing: size,
              href: url(paths.file(id)),
            }))}
          />
        {:else}
          <!-- All images of the grid are in one viewer. -->
          <Lightbox>
            <Grid as="ul" minColumnWidth="clamp(9rem, 12vw, 20rem)" gap="lg">
              {#each found as item (item.id)}
                <li>
                  <Stack gap="xs">
                    {#if item.kind === "image" && item.src}
                      <a class="preview" href={item.src}>
                        <img src={item.src} alt={`Preview of ${item.name}`} loading="lazy" />
                      </a>
                    {:else}
                      <div class="preview"><FileIcon kind={item.kind} /></div>
                    {/if}
                    <Text lines={1}
                      ><Link href={url(paths.file(item.id))}><Highlight text={item.name} {query} /></Link
                      ></Text
                    >
                    <Text size="sm" tone="muted">
                      {workspace.person(item.author).name}, <FormatBytes value={item.size} />
                    </Text>
                  </Stack>
                </li>
              {/each}
            </Grid>
          </Lightbox>
        {/if}
      </Stack>
    </Section>
  </Container>
</MasterDetail>

{#if uploadOpen}<UploadDialog onClose={() => void goto(url("/files/"), { keepFocus: true })} />{/if}
