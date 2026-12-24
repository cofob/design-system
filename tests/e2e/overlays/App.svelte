<script lang="ts">
  import {
    Accordion,
    CommandPalette,
    Dialog,
    DropdownMenu,
    Popover,
    Tabs,
    ThemeProvider,
    ThemeToggle,
    ToastViewport,
    toast,
    Tooltip,
  } from "@cofob/design-system-svelte";

  let outer = $state(false);
  let rename = $state(false);
  let palette = $state(false);
  let preference = $state<"light" | "dark" | "system">();
</script>

<ThemeProvider bind:preference onPreferenceChange={(next) => (document.body.dataset.reported = `${next}`)}>
  <section>
    <button type="button" onclick={() => (outer = true)}>Open remotely</button>
    <Dialog bind:open={outer} title="Outer" closeLabel="Close Outer">
      {#snippet trigger({ open })}<button type="button" onclick={open}>Open outer</button>{/snippet}
      <label>Name <input id="name" /></label>
      <input type="file" id="file" aria-label="File" />
      <DropdownMenu
        label="Dialog menu"
        items={[
          { id: "one", label: "One" },
          { id: "two", label: "Two" },
        ]}
      />
      <Popover label="Dialog popover"><button type="button">Inside dialog popover</button></Popover>
      <Dialog title="Inner" closeLabel="Close Inner">
        {#snippet trigger({ open })}<button type="button" onclick={open}>Open inner</button>{/snippet}
        <button type="button">Inner action</button>
      </Dialog>
    </Dialog>
  </section>
  <section>
    <DropdownMenu
      label="Page menu"
      onSelect={(item) => item.id === "rename" && (rename = true)}
      items={[
        { id: "alpha", label: "Alpha" },
        { id: "rename", label: "Rename" },
        { id: "delete", label: "Delete" },
        { id: "deploy", label: "Deploy" },
        { id: "disabled", label: "Disabled", disabled: true },
        { id: "duplicate", label: "Duplicate" },
      ]}
    />
    <button type="button">After menu</button>
    <Dialog bind:open={rename} title="Rename" closeLabel="Close Rename">
      <button type="button">Save</button>
      <!-- svelte-ignore a11y_autofocus -->
      <input aria-label="New name" autofocus />
    </Dialog>
  </section>
  <section>
    <Popover label="Page popover"><button type="button">Inside popover</button></Popover>
    <button type="button">Outside</button>
    {#if location.search.includes("pinned")}
      <Popover bind:open={() => true, () => {}} label="Pinned popover" placement="right"
        >Pinned content</Popover
      >
    {/if}
  </section>
  <section>
    <Popover label="Palette popover"
      ><button type="button" onclick={() => (palette = true)}>Open palette</button></Popover
    >
    <CommandPalette
      bind:open={palette}
      groups={[{ id: "do", label: "Do", commands: [{ id: "draft", label: "Draft" }] }]}
    />
  </section>
  <section>
    <Tooltip content="Hint text"><button type="button">Hint</button></Tooltip>
  </section>
  <section id="manual-tabs">
    <Tabs
      label="Fruit"
      defaultValue="none"
      tabs={[
        { id: "none", label: "None", disabled: true, content: "None panel" },
        { id: "apple", label: "Apple", content: "Apple panel" },
        { id: "pear", label: "Pear", content: "Pear panel" },
        { id: "fig", label: "Fig", content: "Fig panel" },
      ]}
    />
  </section>
  <section>
    <Accordion
      items={[
        { id: "a", heading: "First", content: nested },
        { id: "b", heading: "Locked", content: "Locked content", disabled: true },
        { id: "c", heading: "Third", content: "Third content" },
      ]}
    />
  </section>
  <span data-testid="bound">{preference ?? "none"}</span>
  <section>
    <ThemeToggle data-testid="toggle-one" />
    <ThemeToggle data-testid="toggle-two" />
  </section>
  <button type="button" onclick={() => toast({ id: "note", title: "Saved", duration: 800 })}>Notify</button>
  <ToastViewport />
</ThemeProvider>
<ThemeToggle data-testid="standalone" />

{#snippet nested()}
  <Accordion
    items={[
      { id: "n1", heading: "Nested one", content: "Nested content" },
      { id: "n2", heading: "Nested two", content: "Nested content" },
    ]}
  />
{/snippet}
