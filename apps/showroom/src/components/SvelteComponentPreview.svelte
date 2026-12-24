<script lang="ts">
  import {
    Accordion,
    Alert,
    AnimatedSticker,
    AnimatedStickerToggle,
    AudioPlayer,
    AppShell,
    Avatar,
    Badge,
    BlueLine,
    Breadcrumbs,
    Button,
    Card,
    Captcha,
    ChatThread,
    Checkbox,
    CheckboxGroup,
    CircularProgress,
    Combobox,
    CodeBlock,
    CommandPalette,
    Container,
    CopyButton,
    Dialog,
    Drawer,
    DropdownMenu,
    EmptyState,
    Field,
    FileUpload,
    Footer,
    Heading,
    IconButton,
    Inline,
    InlineEmoji,
    LatestPostCard,
    Link,
    MediaGrid,
    Navbar,
    NumberField,
    Pagination,
    Popover,
    PostCard,
    Prose,
    Progress,
    Radio,
    RadioGroup,
    ResponsiveImage,
    SearchResultCard,
    Section,
    SegmentedControl,
    Select,
    Separator,
    SkipLink,
    Stack,
    Stepper,
    Sticker,
    Skeleton,
    Slider,
    Spinner,
    Switch,
    Table,
    TableOfContents,
    TerminalCodeBlock,
    Tabs,
    Tag,
    Text,
    Textarea,
    TextField,
    ThemeProvider,
    ThemeScript,
    ThemeToggle,
    ToastProvider,
    ToastViewport,
    Tooltip,
    VideoPlayer,
    ButtonGroup,
    DescriptionList,
    Figure,
    Grid,
    Kbd,
    Stat,
    Timeline,
    VisuallyHidden,
    toast,
  } from "@cofob/design-system-svelte";
  import type { AnimatedStickerModel, CommandGroup, TableOfContentsItem } from "@cofob/design-system-svelte";
  import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/svelte";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import { Plus } from "@lucide/svelte";

  interface Props {
    name: string;
    animatedSticker?: AnimatedStickerModel;
  }

  const generatedId = $props.id();
  let { name, animatedSticker }: Props = $props();

  const fieldId = `svelte-field-${generatedId}`;
  const skipTargetId = `svelte-skip-target-${generatedId}`;
  const image = {
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%230ea5e9'/%3E%3Ccircle cx='490' cy='90' r='150' fill='%237dd3fc'/%3E%3Cpath d='M0 300 220 110l170 150 90-85 160 145v40H0z' fill='%23e0f2fe'/%3E%3C/svg%3E",
    alt: "Abstract blue geometric landscape",
    width: 640,
    height: 360,
  };
  const darkImage = {
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%23090f1e'/%3E%3Ccircle cx='490' cy='90' r='150' fill='%230c4a6e'/%3E%3Cpath d='M0 300 220 110l170 150 90-85 160 145v40H0z' fill='%231e3a5f'/%3E%3Cpath d='M0 330 180 205l120 88 90-64 160 111v20H0z' fill='%230ea5e9' opacity='.55'/%3E%3C/svg%3E",
    alt: "Abstract blue geometric landscape at night",
    width: 640,
    height: 360,
  };
  const post = {
    href: "#post",
    title: "How to set up WireGuard",
    excerpt: "Install the server and add a client.",
    published: "19 July 2026",
    publishedAt: "2026-07-19",
    updated: "20 July 2026",
    updatedAt: "2026-07-20",
    readingTime: "4 min read",
    tags: ["design", "css"],
  };
  const codeBlockExample = `const preference = "system";
applyTheme(preference);`;
  const editorExample = `## Release

Read the **guide** or the [API](https://example.com), and run \`npm test\`.

- [x] Install
- [ ] Configure

> Use Node.js 24 or later.

| Package | Size |
| --- | --- |
| CSS | 80 kB |`;
  const markdownExample = `## Setup

Read the **guide** or the [API](#api), and run \`npm install\`.[^node]

- [x] Install
- [ ] Configure
  1. Theme
  2. Fonts

> Use Node.js 24 or later.

| Package | Size  |
| :------ | ----: |
| CSS     | 80 kB |
| React   | 40 kB |

~~~js
applyTheme("system");
~~~

---

[^node]: Older versions are not tested.`;
  const terminalEntries = [
    {
      command: "npm install @cofob/design-system-css",
      output: "\u001b[1;32madded 1 package\u001b[0m in \u001b[4;58;5;208m842ms\u001b[0m",
    },
    {
      command: "npm run build -- --mode production",
      output:
        "\u001b[4:3;58:2::125:211:252m✓ 51 pages built\u001b[0m\n\u001b[4:2mReport\u001b[24m: \u001b]8;;https://design.cofob.dev\u0007design.cofob.dev\u001b]8;;\u0007",
    },
  ];
  const menuItems = [
    { id: "edit", label: "Edit" },
    { id: "duplicate", label: "Duplicate" },
    { id: "archive", label: "Archive", destructive: true },
    { id: "unavailable", label: "Unavailable", disabled: true },
  ];
  const tabs = [
    { id: "overview", label: "Overview", content: "A shared semantic class contract." },
    { id: "react", label: "React", content: "Typed React adapters." },
    { id: "svelte", label: "Svelte", content: "Svelte 5 adapter." },
  ];
  const accordionItems = [
    { id: "shared", heading: "What is shared?", content: "Tokens, classes, states, and behavior." },
    { id: "frameworks", heading: "Which frameworks?", content: "Native, React, and Svelte." },
  ];

  const commandGroups: readonly CommandGroup[] = [
    {
      id: "navigation",
      label: "Navigation",
      commands: [
        {
          id: "components",
          label: "Browse components",
          description: "Examples and parameters",
          keywords: ["docs", "guide"],
          shortcut: "G C",
          href: "/components/",
        },
        {
          id: "installation",
          label: "Installation guide",
          keywords: ["setup", "npm"],
          href: "/installation/",
        },
      ],
    },
    {
      id: "actions",
      label: "Actions",
      commands: [
        {
          id: "new-draft",
          label: "New draft",
          description: "Start an empty post",
          keywords: ["create", "post"],
          shortcut: "N",
        },
        { id: "archive", label: "Archive post", description: "Select a post first", disabled: true },
        { id: "copy-link", label: "Copy link", keywords: ["share", "url"] },
      ],
    },
  ];
  const tableOfContents: readonly TableOfContentsItem[] = [
    {
      id: "svelte-toc-install",
      label: "Install",
      children: [{ id: "svelte-toc-requirements", label: "Requirements" }],
    },
    { id: "svelte-toc-configure", label: "Configure" },
    { id: "svelte-toc-release", label: "Release" },
  ];

  let viewValue = $state("board");
  let densityValue = $state("default");
  let billingValue = $state("yearly");
  let topicValues = $state<readonly string[]>(["email"]);
  let regionValues = $state<readonly string[]>([]);
  let quantityValue = $state<number | null>(2);
  let opacityValue = $state<number | null>(0.2);
  let retriesValue = $state<number | null>(null);
  let commandResult = $state("none");
  let textValue = $state("hello@cofob.dev");
  let textareaValue = $state("Release notes");
  let selectValue = $state("system");
  let checked = $state(true);
  let switched = $state(true);
  let radioValue = $state("pro");
  let comboboxValue = $state("");
  let uploadFiles = $state<File[]>([]);
  let sliderValue = $state(64);
  let page = $state(2);
  let dialogOpen = $state(false);
  let drawerOpen = $state(false);
  let popoverOpen = $state(false);
  let menuOpen = $state(false);
  let tabValue = $state("overview");
  let accordionValue = $state(["shared"]);

  function createToast() {
    toast({
      title: "Saved",
      description: "Your preferences are up to date.",
      tone: "success",
      duration: 4000,
    });
  }
</script>

{#if name === "ThemeProvider"}
  <ThemeProvider>
    <div class="astro-theme-context">
      <div class="astro-theme-context__heading">
        <span class="astro-theme-context__mark" aria-hidden="true"></span>
        <div>
          <span class="astro-theme-context__eyebrow">Theme</span>
          <strong>Saved in this browser</strong>
        </div>
      </div>
      <div class="astro-theme-context__footer">
        <span class="astro-theme-context__status" aria-hidden="true">
          <span class="astro-theme-context__preference"></span>
          <span class="astro-theme-context__arrow">→</span>
          <span class="astro-theme-context__resolved"></span>
        </span>
        <ThemeToggle />
      </div>
    </div>
  </ThemeProvider>
{:else if name === "ThemeScript"}
  <ThemeScript />
  <code>&lt;ThemeScript /&gt;</code>
{:else if name === "ThemeToggle"}
  <ThemeProvider>
    <ThemeToggle />
  </ThemeProvider>
{:else if name === "SkipLink"}
  <div class="astro-skip-demo" tabindex="0">
    <Text size="sm" tone="muted">Focus this frame, then press Tab.</Text>
    <div class="astro-skip-demo__stage">
      <SkipLink href={`#${skipTargetId}`}>Skip to preview content</SkipLink>
      <p id={skipTargetId} tabindex="-1">Preview content target</p>
    </div>
  </div>
{:else if name === "AppShell"}
  <AppShell style="min-block-size: 18rem">
    <header><Text size="sm" tone="muted">Header</Text></header>
    <div style="flex: 1 0 auto"><Heading level={3}>Main content grows</Heading></div>
    <footer><Text size="sm" tone="muted">Sticky footer</Text></footer>
  </AppShell>
{:else if name === "Heading"}
  <Heading as="h3" size="2xl">Release notes</Heading>
{:else if name === "Text"}
  <Stack class="astro-preview-copy" gap="sm">
    <Text size="lg">Readable body text for long-form content.</Text>
    <Text tone="muted" size="sm">Updated on 14 July</Text>
  </Stack>
{:else if name === "Link"}
  <Link href="#installation">Read the installation guide</Link>
{:else if name === "Prose"}
  <Prose size="default">
    <h3>How to install</h3>
    <p>Headings, paragraphs, links, and inline <code>code</code> share a comfortable reading measure.</p>
  </Prose>
{:else if name === "Breadcrumbs"}
  <Breadcrumbs
    items={[
      { label: "Home", href: "#home" },
      { label: "Components", href: "#components" },
      { label: "Breadcrumbs" },
    ]}
  />
{:else if name === "CodeBlock"}
  <CodeBlock code={codeBlockExample} language="typescript" copyable />
{:else if name === "Markdown"}
  <Markdown source={markdownExample} headingLinks idPrefix="svelte-" size="default" />
{:else if name === "TerminalCodeBlock"}
  <TerminalCodeBlock entries={terminalEntries} />
{:else if name === "AsciinemaPlayer"}
  <AsciinemaPlayer
    source="/asciinema/design-system-demo.cast"
    options={{ cols: 72, rows: 9, poster: "npt:0.1", preload: true }}
    label="cofob design system terminal demonstration"
    fallbackHref="/asciinema/design-system-demo.cast"
    labels={{
      loadingTitle: "Terminal demonstration",
      errorTitle: "Terminal player unavailable",
      fallbackLink: "Open recording",
    }}
  />
{:else if name === "Table"}
  <Table label="Package comparison" density="compact" striped minWidth="28rem">
    <thead>
      <tr><th scope="col">Package</th><th scope="col">Adapter</th><th scope="col">Status</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">CSS</th><td>Native</td><td>Ready</td></tr>
      <tr><th scope="row">React</th><td>React 19</td><td>Ready</td></tr>
      <tr><th scope="row">Svelte</th><td>Svelte 5</td><td>Ready</td></tr>
    </tbody>
  </Table>
{:else if name === "Container"}
  <Container class="astro-preview-container" size="narrow">
    <Card variant="outlined" padding="sm">A centered, narrow content container.</Card>
  </Container>
{:else if name === "Section"}
  <Section class="astro-preview-section" data-spacing="sm">
    <header class="cf-section__header">
      <p class="cf-section__eyebrow">Foundation</p>
      <Heading as="h3" size="xl">Projects</Heading>
      <Text tone="muted">Text of the section.</Text>
    </header>
    <Text>Section content follows its optional header.</Text>
  </Section>
{:else if name === "Stack"}
  <Stack class="astro-preview-flow" gap="sm">
    <Badge>First</Badge><Badge tone="accent">Second</Badge><Badge tone="success">Third</Badge>
  </Stack>
{:else if name === "Inline"}
  <Inline class="astro-preview-flow" gap="sm" wrap>
    <Badge>One</Badge><Badge tone="accent">Two</Badge><Badge tone="success">Three</Badge>
  </Inline>
{:else if name === "Button"}
  <Inline gap="sm" wrap>
    <Button>Primary</Button>
    <Button variant="secondary">Secondary</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="danger">Danger</Button>
    <Button size="sm">Small</Button>
    <Button size="lg">Large</Button>
    <Button loading>Loading</Button>
    <Button disabled>Disabled</Button>
  </Inline>
{:else if name === "IconButton"}
  <Inline gap="sm">
    <IconButton label="Add item"><Plus /></IconButton>
    <IconButton label="Loading item" loading><Plus /></IconButton>
  </Inline>
{:else if name === "Field"}
  <div class="astro-preview-form-grid">
    <Field
      label="Project name"
      forId={`${fieldId}-project`}
      description="Use a short, recognizable name."
      required
    >
      <input id={`${fieldId}-project`} class="cf-input" value="cofob.dev" required />
    </Field>
    <Field label="Slug" forId={`${fieldId}-slug`} error="A slug is required.">
      <input id={`${fieldId}-slug`} class="cf-input" aria-invalid="true" value="" />
    </Field>
  </div>
{:else if name === "TextField"}
  <Stack gap="sm">
    <TextField
      bind:value={textValue}
      label="Email"
      type="email"
      description="We only use this for replies."
    />
    <TextField label="Email with error" type="email" value="not-an-email" error="Enter a valid address." />
    <TextField label="Disabled" type="email" value="locked@cofob.dev" disabled />
  </Stack>
{:else if name === "RichTextEditor"}
  <Stack>
    <RichTextEditor
      id="svelte-editor-note"
      label="Note"
      defaultValue={editorExample}
      description="Markdown is supported."
      maxlength={500}
    />
    <RichTextEditor
      id="svelte-editor-comment"
      label="Comment"
      placeholder="Write a comment"
      error="A comment is required."
      formats={["bold", "italic", "link"]}
      size="sm"
    />
    <RichTextEditor
      id="svelte-editor-disabled"
      label="Disabled"
      defaultValue="Unavailable"
      disabled
      formats={["bold", "italic", "link"]}
      size="sm"
    />
  </Stack>
{:else if name === "Textarea"}
  <div class="astro-preview-form-grid">
    <Textarea
      bind:value={textareaValue}
      label="Note"
      description={`${textareaValue.length} characters`}
      rows={3}
    />
    <Textarea label="Required summary" error="A summary is required." rows={2} />
    <Textarea label="Disabled" value="Unavailable" disabled rows={2} />
  </div>
{:else if name === "Select"}
  <div class="astro-preview-form-grid">
    <Select
      bind:value={selectValue}
      label="Theme preference"
      description="Choose how the interface resolves color."
      options={[
        { value: "system", label: "System" },
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
      ]}
    />
    <Select
      label="Invalid selection"
      error="Choose an available option."
      placeholder="Choose one"
      options={[{ value: "ready", label: "Ready" }]}
    />
    <Select label="Disabled" value="system" options={[{ value: "system", label: "System" }]} disabled />
  </div>
{:else if name === "Checkbox"}
  <Stack gap="sm">
    <Checkbox bind:checked label="Include drafts" description="Show unpublished notes." />
    <Checkbox label="Unavailable option" disabled />
  </Stack>
{:else if name === "Switch"}
  <Stack gap="sm">
    <Switch
      bind:checked={switched}
      label="Enable notifications"
      description="Receive updates when a build finishes."
    />
    <Switch checked label="Managed by your organization" disabled />
  </Stack>
{:else if name === "Radio"}
  <Stack gap="sm">
    <Radio name="svelte-plan-single" value="starter" label="Starter" />
    <Radio name="svelte-plan-single" value="pro" label="Pro" description="For growing projects." checked />
    <Radio name="svelte-plan-single" value="enterprise" label="Enterprise" disabled />
  </Stack>
{:else if name === "RadioGroup"}
  <RadioGroup
    bind:value={radioValue}
    name="svelte-plan"
    label="Choose a plan"
    description="You can change this later."
    options={[
      { value: "starter", label: "Starter" },
      { value: "pro", label: "Pro", description: "For growing projects." },
      { value: "enterprise", label: "Enterprise", disabled: true },
    ]}
  />
{:else if name === "Combobox"}
  <Combobox
    bind:value={comboboxValue}
    label="Framework"
    name="framework"
    placeholder="Search frameworks"
    hint="Type to filter, then use arrow keys and Enter."
    options={[
      { value: "astro", label: "Astro", description: "Content-driven web framework" },
      { value: "react", label: "React", description: "Component library" },
      { value: "svelte", label: "Svelte", description: "Compiler-first framework" },
      { value: "vue", label: "Vue", description: "Progressive framework" },
    ]}
  />
{:else if name === "FileUpload"}
  <FileUpload
    bind:files={uploadFiles}
    label="Attachments"
    name="attachments"
    accept="image/*,.pdf"
    multiple
    maxFiles={3}
    maxSize={5 * 1024 * 1024}
    hint="PNG, JPG, or PDF. Up to 5 MB each."
  />
{:else if name === "Slider"}
  <Slider
    bind:value={sliderValue}
    label="Volume"
    name="volume"
    min={0}
    max={100}
    formatValue={(value) => `${value}%`}
    hint="Use arrow keys for precise adjustments."
  />
{:else if name === "SegmentedControl"}
  <Stack class="astro-preview-fields" gap="md">
    <SegmentedControl
      bind:value={viewValue}
      label="View"
      name="svelte-view"
      options={[
        { value: "list", label: "List" },
        { value: "board", label: "Board" },
        { value: "calendar", label: "Calendar" },
      ]}
    />
    <SegmentedControl
      bind:value={densityValue}
      label="Density"
      name="svelte-density"
      size="sm"
      options={[
        { value: "compact", label: "Compact" },
        { value: "default", label: "Default" },
        { value: "spacious", label: "Spacious", disabled: true },
      ]}
    />
    <SegmentedControl
      bind:value={billingValue}
      label="Billing period"
      name="svelte-billing"
      size="lg"
      fullWidth
      options={[
        { value: "monthly", label: "Monthly" },
        { value: "yearly", label: "Yearly" },
      ]}
    />
  </Stack>
{:else if name === "CheckboxGroup"}
  <Stack class="astro-preview-fields" gap="lg">
    <CheckboxGroup
      bind:value={topicValues}
      name="svelte-topics"
      label="Notifications"
      description="Choose any that apply."
      options={[
        { value: "email", label: "Email", description: "Receipts and product updates." },
        { value: "push", label: "Push" },
        { value: "sms", label: "SMS", disabled: true },
      ]}
    />
    <CheckboxGroup
      bind:value={regionValues}
      name="svelte-regions"
      label="Regions"
      orientation="horizontal"
      error="Choose at least one region."
      options={[
        { value: "europe", label: "Europe" },
        { value: "asia", label: "Asia" },
      ]}
    />
  </Stack>
{:else if name === "NumberField"}
  <div class="astro-preview-form-grid">
    <NumberField bind:value={quantityValue} label="Quantity" min={1} max={5} description="Between 1 and 5." />
    <NumberField
      bind:value={opacityValue}
      label="Opacity"
      min={0}
      max={1}
      step={0.1}
      description="Exact 0.1 steps."
    />
    <NumberField bind:value={retriesValue} label="Retries" min={0} error="Enter a number of retries." />
    <NumberField value={10} label="Managed limit" disabled />
  </div>
{:else if name === "CopyButton"}
  <Inline gap="md" wrap>
    <CopyButton value="npm install @cofob/design-system-css" copyLabel="Copy command" />
    <CopyButton value="--cf-color-accent" copyLabel="Copy token" variant="ghost" size="sm" />
    <CopyButton value="https://design.cofob.dev" copyLabel="Copy link" iconOnly />
  </Inline>
{:else if name === "TableOfContents"}
  <div class="astro-toc-preview">
    <TableOfContents items={tableOfContents} />
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard access for the scrollable article) -->
    <div class="astro-toc-preview__content" role="region" aria-label="Release guide" tabindex="0">
      <h3 id="svelte-toc-install">Install</h3>
      <p>Add the package and import the stylesheet once.</p>
      <h4 id="svelte-toc-requirements">Requirements</h4>
      <p>Use a current Node.js release and a browser with cascade layers.</p>
      <h3 id="svelte-toc-configure">Configure</h3>
      <p>Set the theme before the first paint, then add the components you need.</p>
      <h3 id="svelte-toc-release">Release</h3>
      <p>Build, check, and publish.</p>
    </div>
  </div>
{:else if name === "CommandPalette"}
  <Stack gap="sm">
    <CommandPalette
      shortcut="mod+k"
      groups={commandGroups}
      onSelect={(command) => {
        if (!command.href) commandResult = command.label;
      }}
    >
      {#snippet trigger({ open, expanded, controls, keyShortcuts })}
        <Button
          variant="secondary"
          onclick={open}
          aria-expanded={expanded}
          aria-controls={controls}
          aria-haspopup="dialog"
          aria-keyshortcuts={keyShortcuts}>Open command palette</Button
        >
      {/snippet}
    </CommandPalette>
    <Text size="sm" tone="muted">
      Or press Ctrl K or ⌘ K. Last command: <span data-command-result>{commandResult}</span>.
    </Text>
  </Stack>
{:else if name === "Captcha"}
  <div class="astro-captcha-grid">
    <Captcha state="idle" />
    <Captcha state="verifying" />
    <Captcha state="success" />
    <Captcha state="error" />
    <Captcha state="idle" disabled />
  </div>
{:else if name === "Badge"}
  <Inline gap="sm" wrap>
    <Badge>Neutral</Badge>
    <Badge tone="accent">Accent</Badge>
    <Badge tone="info">Info</Badge>
    <Badge tone="success">Success</Badge>
    <Badge tone="warning">Warning</Badge>
    <Badge tone="danger">Danger</Badge>
  </Inline>
{:else if name === "Tag"}
  <Inline class="astro-preview-flow" gap="sm" wrap>
    <Tag>taxonomy</Tag>
    <Tag tone="accent" removable removeLabel="Remove design systems tag">design systems</Tag>
  </Inline>
{:else if name === "Alert"}
  <Stack gap="sm">
    <Alert title="Note" tone="info">Shared contract.</Alert>
    <Alert title="Saved" tone="success" dismissible dismissLabel="Dismiss saved alert"
      >The update is live.</Alert
    >
    <Alert title="Review" tone="warning">Check this value.</Alert>
    <Alert title="Failed" tone="danger">Try again.</Alert>
  </Stack>
{:else if name === "Card"}
  <div class="astro-preview-card-grid">
    <Card variant="default" padding="sm"
      ><strong>Default</strong>
      <p>Text of the card.</p></Card
    >
    <Card variant="elevated" padding="sm"
      ><strong>Elevated</strong>
      <p>Raised context.</p></Card
    >
    <Card variant="outlined" padding="sm"
      ><strong>Outlined</strong>
      <p>Defined boundary.</p></Card
    >
    <Card variant="interactive" padding="sm" href="#interactive-card">
      <strong>Interactive</strong>
      <p>Linked surface.</p>
    </Card>
  </div>
{:else if name === "EmptyState"}
  <EmptyState title="No posts yet" description="Publish the first note when it is ready.">
    {#snippet action()}<Button size="sm">Create a post</Button>{/snippet}
  </EmptyState>
{:else if name === "Progress"}
  <Stack gap="md">
    <Progress label="Uploading assets" value={64} animated />
    <Progress label="Preparing preview" showValue={false} />
  </Stack>
{:else if name === "Spinner"}
  <Inline gap="lg">
    <Spinner size="sm" label="Loading small preview" />
    <Spinner label="Loading preview" />
    <Spinner size="lg" label="Loading large preview" />
  </Inline>
{:else if name === "CircularProgress"}
  <Inline gap="lg">
    <CircularProgress size="sm" value={24} label="Preparing files" />
    <CircularProgress value={64} label="Uploading assets" animated />
    <CircularProgress size="lg" value={92} label="Processing complete" animated showValue={false} />
  </Inline>
{:else if name === "Skeleton"}
  <Stack gap="sm" role="status" aria-label="Loading card preview" style="width:100%">
    <Inline gap="sm" wrap={false}>
      <Skeleton variant="circle" width="3rem" height="3rem" />
      <Stack gap="sm" style="flex:1">
        <Skeleton variant="text" width="45%" />
        <Skeleton variant="text" width="75%" />
      </Stack>
    </Inline>
    <Skeleton height="6rem" />
  </Stack>
{:else if name === "AudioPlayer"}
  <AudioPlayer src="/audio/buzzer.wav" durationHint={2} />
{:else if name === "VideoPlayer"}
  <VideoPlayer
    src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
    label="Animated Chris preview"
    caption="Themed controls remain available to keyboard and assistive technology users."
    durationHint={2}
    videoProps={{ muted: true }}
  />
{:else if name === "Separator"}
  <Stack gap="md">
    <span>Account settings</span>
    <Separator />
    <span>Notification settings</span>
    <Inline gap="md">
      <span>Light</span><Separator orientation="vertical" decorative /><span>Dark</span>
    </Inline>
  </Stack>
{:else if name === "Pagination"}
  <Pagination bind:page totalPages={3} />
{:else if name === "Stepper"}
  <Stepper
    currentStep="details"
    items={[
      { id: "account", label: "Account", description: "Complete" },
      { id: "details", label: "Details", description: "Current step" },
      { id: "review", label: "Review", description: "Up next" },
    ]}
  />
{:else if name === "Dialog"}
  <Dialog bind:open={dialogOpen} title="Confirm change" description="Review the details before continuing.">
    {#snippet trigger({ open, expanded, controls })}
      <Button variant="secondary" aria-controls={controls} aria-expanded={expanded} onclick={open}
        >Open dialog</Button
      >
    {/snippet}
    {#snippet children()}<p class="cf-text">This uses the platform dialog element.</p>{/snippet}
    {#snippet footer()}
      <Inline gap="sm">
        <Button variant="secondary" onclick={() => (dialogOpen = false)}>Cancel</Button>
        <Button onclick={() => (dialogOpen = false)}>Confirm</Button>
      </Inline>
    {/snippet}
  </Dialog>
{:else if name === "Drawer"}
  <Drawer
    bind:open={drawerOpen}
    title="Filter components"
    description="Narrow the component catalog."
    side="right"
  >
    {#snippet trigger({ open, expanded, controls })}
      <Button variant="secondary" aria-controls={controls} aria-expanded={expanded} onclick={open}
        >Open filters</Button
      >
    {/snippet}
    {#snippet children()}
      <Stack gap="md"><Checkbox label="Interactive only" /><Checkbox label="Supports forms" /></Stack>
    {/snippet}
    {#snippet footer()}<Button onclick={() => (drawerOpen = false)}>Apply filters</Button>{/snippet}
  </Drawer>
{:else if name === "Popover"}
  <Popover bind:open={popoverOpen} label="Open popover" placement="bottom">
    <Stack gap="sm">
      <strong>Semantic details</strong>
      <Text as="span" size="sm">Helpful contextual content.</Text>
    </Stack>
  </Popover>
{:else if name === "DropdownMenu"}
  <DropdownMenu bind:open={menuOpen} label="Actions" items={menuItems} />
{:else if name === "Tabs"}
  <Tabs bind:value={tabValue} {tabs} label="Framework implementations" activationMode="automatic" />
{:else if name === "Accordion"}
  <Accordion bind:value={accordionValue} items={accordionItems} />
{:else if name === "Tooltip"}
  <Tooltip content="More information" delay={1000}>
    <IconButton label="More information">?</IconButton>
  </Tooltip>
{:else if name === "ToastProvider"}
  <ToastProvider position="bottom-right">
    <Button onclick={createToast}>Show toast</Button>
  </ToastProvider>
{:else if name === "ToastViewport"}
  <ToastProvider viewport={false}>
    <Button onclick={createToast}>Show toast</Button>
    <ToastViewport position="bottom-right" label="Showroom notifications" />
  </ToastProvider>
{:else if name === "BlueLine"}
  <Heading as="h3" size="xl" class="astro-blue-line-preview"
    >Hello, <BlueLine animate>cofob.dev.</BlueLine></Heading
  >
{:else if name === "Navbar"}
  <Navbar
    brand="cofob"
    brandLabel="cofob home"
    links={[
      { href: "#blog", label: "Blog", current: true },
      { href: "#pgp", label: "PGP" },
    ]}
  >
    {#snippet brandContent()}<BlueLine>cofob</BlueLine>{/snippet}
  </Navbar>
{:else if name === "Footer"}
  <Footer
    brand="cofob."
    description="Independent notes and software."
    groups={[
      {
        title: "Explore",
        links: [
          { href: "#rss", label: "RSS" },
          { href: "#license", label: "License" },
        ],
      },
    ]}
    links={[{ href: "#license", label: "License" }]}
    copyright="© cofob 2021–2026"
  />
{:else if name === "PostCard"}
  <PostCard {post} />
{:else if name === "LatestPostCard"}
  <LatestPostCard {post} />
{:else if name === "SearchResultCard"}
  <SearchResultCard result={post} query="design" />
{:else if name === "ResponsiveImage"}
  <ResponsiveImage
    {image}
    {darkImage}
    aspectRatio="16 / 9"
    caption="A responsive image with intrinsic dimensions."
    priority
  />
{:else if name === "Avatar"}
  <Inline gap="sm">
    <Avatar {image} name="Ada Lovelace" alt="Ada Lovelace" size="lg" />
    <Avatar name="Grace Hopper" />
  </Inline>
{:else if name === "InlineEmoji"}
  <Text>Semantic inline image <InlineEmoji {image} alt="Blue landscape" /> stays aligned with text.</Text>
{:else if name === "MediaGrid"}
  <MediaGrid>
    <li><img src={image.src} alt={image.alt} width={image.width} height={image.height} /></li>
    <li><img src={darkImage.src} alt={darkImage.alt} width={darkImage.width} height={darkImage.height} /></li>
  </MediaGrid>
{:else if name === "ChatThread"}
  <ChatThread
    messages={[
      { id: "one", author: "cofob", body: "Ship the semantic contract first.", timestamp: "19:19" },
      {
        id: "two",
        author: "cofob",
        body: "Then every adapter stays aligned.",
        timestamp: "19:20",
      },
      {
        id: "three",
        author: "reader",
        text: "The consecutive messages read as one group.",
        own: true,
        timestamp: "19:21",
      },
      {
        id: "four",
        author: "reader",
        link: "https://cofob.dev/blog",
        linkLabel: "Read the implementation notes",
        linkExternal: true,
        own: true,
        timestamp: "19:22",
      },
    ]}
  />
{:else if name === "Sticker"}
  <div class="astro-sticker-preview">
    <Sticker tone="accent" rotation={-3} aria-label="Blue fox sticker from cofob.dev">🦊 cofob.dev</Sticker>
    <figure class="astro-sticker-figure">
      <Sticker tone="neutral" rotation={3} data-image="true">
        <img
          src="https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp"
          alt="A fox looking pleased with itself beneath the Russian caption ‘Как же я хорош’"
          width="192"
          height="192"
          loading="lazy"
          decoding="async"
        />
      </Sticker>
      <figcaption>
        Source: <a href="https://t.me/addstickers/PhSilver" target="_blank" rel="noopener noreferrer"
          >PhSilver sticker pack</a
        >
      </figcaption>
    </figure>
  </div>
{:else if name === "AnimatedSticker" && animatedSticker}
  <figure class="astro-sticker-figure">
    <div class="astro-sticker-preview">
      <AnimatedSticker
        sticker={animatedSticker}
        alt="Animated cartoon rat Chris from the ‘Крис анимированный’ Telegram sticker pack."
      />
      <AnimatedSticker
        sticker={animatedSticker}
        alt="Static first frame of animated cartoon rat Chris."
        playback="static"
      />
    </div>
    <figcaption>
      Source: <a href="https://t.me/addstickers/animated_chris" target="_blank" rel="noopener noreferrer"
        >Крис анимированный</a
      >
    </figcaption>
  </figure>
{:else if name === "AnimatedStickerToggle"}
  <AnimatedStickerToggle
    label="Animated stickers"
    description="Turn off WebM playback, persist the choice, and keep SVG/WebP first frames."
  />
{:else if name === "Grid"}
  <Grid columns={3} gap="sm" minColumnWidth="9rem">
    <Card variant="outlined" padding="sm">Three columns when there is room.</Card>
    <Card variant="outlined" padding="sm">Fewer when a column would be narrower than 9rem.</Card>
    <Card variant="outlined" padding="sm">Always equal widths.</Card>
  </Grid>
{:else if name === "ButtonGroup"}
  <Inline gap="lg" justify="center">
    <ButtonGroup label="Range" attached>
      <Button variant="secondary">Day</Button>
      <Button variant="secondary">Week</Button>
      <Button variant="secondary">Month</Button>
    </ButtonGroup>
    <ButtonGroup label="Deployment" attached>
      <Button>Deploy</Button>
      <Button>Schedule</Button>
    </ButtonGroup>
    <ButtonGroup label="Draft">
      <Button>Save</Button>
      <Button variant="ghost">Cancel</Button>
    </ButtonGroup>
    <ButtonGroup label="Order" orientation="vertical" attached>
      <Button variant="secondary" size="sm">Move up</Button>
      <Button variant="secondary" size="sm">Move down</Button>
    </ButtonGroup>
  </Inline>
{:else if name === "Kbd"}
  <Stack class="astro-preview-flow" gap="sm">
    <Text>Press <Kbd keys={["Ctrl", "K"]} /> to search and <Kbd>Esc</Kbd> to close.</Text>
    <Text>On a Mac, press <Kbd keys={["⌘", "⇧", "P"]} />.</Text>
    <Text>Open the inbox with <Kbd keys={["G", "I"]} separator="then" />.</Text>
  </Stack>
{:else if name === "DescriptionList"}
  <Stack class="astro-preview-copy" gap="lg">
    <DescriptionList
      layout="side-by-side"
      divided
      items={[
        { term: "Status", description: "Deployed" },
        { term: "Commit", description: "bf27993" },
        { term: "Environment", description: "Production, served from the edge network in eleven regions" },
      ]}
    />
    <DescriptionList
      items={[
        { term: "Author", description: "Ada Lovelace" },
        { term: "Reading time", description: "4 minutes" },
      ]}
    />
  </Stack>
{:else if name === "Stat"}
  <Grid minColumnWidth="12rem">
    <Stat
      label="Visitors"
      value="12,480"
      trend={{ value: "8.2%", direction: "up", tone: "success" }}
      description="vs last week"
    />
    <Stat
      label="Error rate"
      value="0.42"
      unit="%"
      trend={{ value: "0.1 points", direction: "down", tone: "success" }}
      description="vs last week"
    />
    <Stat
      label="Build time"
      value={94}
      unit="seconds"
      trend={{ value: "12 seconds", direction: "up", tone: "danger" }}
      description="vs last week"
    />
    <Stat
      label="Published posts"
      value={37}
      trend={{ value: "0", direction: "flat" }}
      description="vs last week"
    />
  </Grid>
{:else if name === "Timeline"}
  <Timeline
    class="astro-preview-copy"
    items={[
      { id: "started", title: "Release started", time: "19 July, 09:00", dateTime: "2026-07-19T09:00Z" },
      {
        id: "failed",
        title: "Health check failed",
        time: "19 July, 09:12",
        dateTime: "2026-07-19T09:12Z",
        tone: "danger",
        body: "Traffic stayed on the previous version.",
      },
      {
        id: "fixed",
        title: "Fix merged",
        time: "19 July, 09:30",
        dateTime: "2026-07-19T09:30Z",
        tone: "accent",
      },
      {
        id: "complete",
        title: "Release complete",
        time: "19 July, 09:45",
        dateTime: "2026-07-19T09:45Z",
        tone: "success",
        body: "All regions serve the new version.",
      },
    ]}
  />
{:else if name === "VisuallyHidden"}
  <Stack class="astro-preview-flow" gap="sm" align="start">
    <Link href="#release-notes">Read more<VisuallyHidden>about the July release</VisuallyHidden></Link>
    <Text size="sm" tone="muted">Press Tab after the link to show the focusable variant.</Text>
    <VisuallyHidden focusable><Link href="#archive">Go to the release archive</Link></VisuallyHidden>
  </Stack>
{:else if name === "Figure"}
  <Stack class="astro-preview-copy" gap="lg">
    <Figure number={1} caption="A layered landscape built from simple shapes." credit="Illustration: cofob">
      <ResponsiveImage {image} aspectRatio="16 / 9" />
    </Figure>
    <Figure label="Table" number={1} caption="Build time by package." captionPosition="top">
      <Table label="Build time by package" density="compact" minWidth="12rem">
        <thead><tr><th scope="col">Package</th><th scope="col">Seconds</th></tr></thead>
        <tbody><tr><th scope="row">CSS</th><td>4</td></tr><tr><th scope="row">React</th><td>7</td></tr></tbody
        >
      </Table>
    </Figure>
  </Stack>
{:else}
  <Alert title="Unknown component" tone="warning">No Svelte preview is registered for {name}.</Alert>
{/if}
