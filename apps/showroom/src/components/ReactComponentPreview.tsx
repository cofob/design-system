import * as DS from "@cofob/design-system-react";
import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/react";
import { RichTextEditor } from "@cofob/design-system-editor/react";
import { Markdown } from "@cofob/design-system-markdown/react";
import { Plus } from "lucide-react";
import { useState } from "react";

interface Props {
  name: string;
  animatedSticker?: DS.AnimatedStickerModel;
}

const post: DS.PostSummary = {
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

const terminalEntries: readonly DS.TerminalCodeEntry[] = [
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

const lightImage: DS.ResponsiveImageModel = {
  src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%230ea5e9'/%3E%3Ccircle cx='490' cy='90' r='150' fill='%237dd3fc'/%3E%3Cpath d='M0 300 220 110l170 150 90-85 160 145v40H0z' fill='%23e0f2fe'/%3E%3C/svg%3E",
  alt: "Abstract blue geometric landscape",
  width: 640,
  height: 360,
};

const darkImage: DS.ResponsiveImageModel = {
  src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%23090f1e'/%3E%3Ccircle cx='490' cy='90' r='150' fill='%230c4a6e'/%3E%3Cpath d='M0 300 220 110l170 150 90-85 160 145v40H0z' fill='%231e3a5f'/%3E%3Cpath d='M0 330 180 205l120 88 90-64 160 111v20H0z' fill='%230ea5e9' opacity='.55'/%3E%3C/svg%3E",
  alt: "Abstract blue geometric landscape at night",
  width: 640,
  height: 360,
};

const menuItems: DS.MenuItem[] = [
  { id: "edit", label: "Edit" },
  { id: "duplicate", label: "Duplicate" },
  { id: "archive", label: "Archive", destructive: true },
  { id: "unavailable", label: "Unavailable", disabled: true },
];

function ToastExample() {
  const api = DS.useToast();
  return (
    <>
      <DS.Button
        onClick={() =>
          api.toast({
            title: "Saved",
            description: "Your preferences are up to date.",
            tone: "success",
            duration: 4000,
          })
        }
      >
        Show toast
      </DS.Button>
      <DS.ToastViewport />
    </>
  );
}

const commandGroups: readonly DS.CommandGroup[] = [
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

const tableOfContents: readonly DS.TableOfContentsItem[] = [
  {
    id: "react-toc-install",
    label: "Install",
    children: [{ id: "react-toc-requirements", label: "Requirements" }],
  },
  { id: "react-toc-configure", label: "Configure" },
  { id: "react-toc-release", label: "Release" },
];

function CommandPaletteExample() {
  const [result, setResult] = useState("none");
  return (
    <DS.Stack gap="sm">
      <DS.CommandPalette
        trigger="Open command palette"
        shortcut="mod+k"
        groups={commandGroups}
        onSelect={(command) => {
          if (!command.href) setResult(command.label);
        }}
      />
      <DS.Text size="sm" tone="muted">
        Or press Ctrl K or ⌘ K. Last command: <span data-command-result>{result}</span>.
      </DS.Text>
    </DS.Stack>
  );
}

function ThemeExample({ toggle = false }: { toggle?: boolean }) {
  return (
    <DS.ThemeProvider>
      {toggle ? (
        <DS.ThemeToggle />
      ) : (
        <div className="astro-theme-context">
          <div className="astro-theme-context__heading">
            <span className="astro-theme-context__mark" aria-hidden="true" />
            <div>
              <span className="astro-theme-context__eyebrow">Theme</span>
              <strong>Saved in this browser</strong>
            </div>
          </div>
          <div className="astro-theme-context__footer">
            <span className="astro-theme-context__status" aria-hidden="true">
              <span className="astro-theme-context__preference" />
              <span className="astro-theme-context__arrow">→</span>
              <span className="astro-theme-context__resolved" />
            </span>
            <DS.ThemeToggle />
          </div>
        </div>
      )}
    </DS.ThemeProvider>
  );
}

export function ReactComponentPreview({ name, animatedSticker }: Props) {
  switch (name) {
    case "ThemeProvider":
      return <ThemeExample />;
    case "ThemeScript":
      return (
        <>
          <DS.ThemeScript />
          <code>{"<ThemeScript />"}</code>
        </>
      );
    case "ThemeToggle":
      return <ThemeExample toggle />;
    case "SkipLink":
      return (
        <div className="astro-skip-demo" tabIndex={0}>
          <DS.Text size="sm" tone="muted">
            Focus this frame, then press Tab.
          </DS.Text>
          <div className="astro-skip-demo__stage">
            <DS.SkipLink targetId="react-preview-target">Skip to preview content</DS.SkipLink>
            <p id="react-preview-target" tabIndex={-1}>
              Preview content target
            </p>
          </div>
        </div>
      );
    case "AppShell":
      return (
        <DS.AppShell style={{ minBlockSize: "18rem" }}>
          <header>
            <DS.Text size="sm" tone="muted">
              Header
            </DS.Text>
          </header>
          <div style={{ flex: "1 0 auto" }}>
            <DS.Heading level={3}>Main content grows</DS.Heading>
          </div>
          <footer>
            <DS.Text size="sm" tone="muted">
              Sticky footer
            </DS.Text>
          </footer>
        </DS.AppShell>
      );
    case "Heading":
      return (
        <DS.Heading level={3} size="2xl">
          Release notes
        </DS.Heading>
      );
    case "Text":
      return (
        <DS.Stack className="astro-preview-copy" gap="sm">
          <DS.Text size="lg">Readable body text for long-form content.</DS.Text>
          <DS.Text tone="muted" size="sm">
            Updated on 14 July
          </DS.Text>
        </DS.Stack>
      );
    case "Link":
      return <DS.Link href="#installation">Read the installation guide</DS.Link>;
    case "Prose":
      return (
        <DS.Prose size="default">
          <h3>How to install</h3>
          <p>
            Headings, paragraphs, links, and inline <code>code</code> share a comfortable reading measure.
          </p>
        </DS.Prose>
      );
    case "Breadcrumbs":
      return (
        <DS.Breadcrumbs
          items={[
            { label: "Home", href: "#home" },
            { label: "Components", href: "#components" },
            { label: "Breadcrumbs" },
          ]}
        />
      );
    case "CodeBlock":
      return <DS.CodeBlock code={codeBlockExample} language="typescript" copyable />;
    case "Markdown":
      return <Markdown source={markdownExample} headingLinks idPrefix="react-" size="default" />;
    case "TerminalCodeBlock":
      return <DS.TerminalCodeBlock entries={terminalEntries} />;
    case "AsciinemaPlayer":
      return (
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
      );
    case "Table":
      return (
        <DS.Table label="Package comparison" density="compact" striped minWidth="28rem">
          <thead>
            <tr>
              <th scope="col">Package</th>
              <th scope="col">Adapter</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">CSS</th>
              <td>Native</td>
              <td>Ready</td>
            </tr>
            <tr>
              <th scope="row">React</th>
              <td>React 19</td>
              <td>Ready</td>
            </tr>
            <tr>
              <th scope="row">Svelte</th>
              <td>Svelte 5</td>
              <td>Ready</td>
            </tr>
          </tbody>
        </DS.Table>
      );
    case "Container":
      return (
        <DS.Container className="astro-preview-container" size="sm">
          <DS.Card variant="outlined" padding="sm">
            A centered, narrow content container.
          </DS.Card>
        </DS.Container>
      );
    case "Section":
      return (
        <DS.Section className="astro-preview-section" spacing="sm">
          <header className="cf-section__header">
            <p className="cf-section__eyebrow">Foundation</p>
            <DS.Heading level={3} size="xl">
              Projects
            </DS.Heading>
            <DS.Text tone="muted">Text of the section.</DS.Text>
          </header>
          <DS.Text>Section content follows its optional header.</DS.Text>
        </DS.Section>
      );
    case "Stack":
      return (
        <DS.Stack className="astro-preview-flow" gap="sm">
          <DS.Badge>First</DS.Badge>
          <DS.Badge tone="accent">Second</DS.Badge>
          <DS.Badge tone="success">Third</DS.Badge>
        </DS.Stack>
      );
    case "Inline":
      return (
        <DS.Inline className="astro-preview-flow" gap="sm" wrap>
          <DS.Badge>One</DS.Badge>
          <DS.Badge tone="accent">Two</DS.Badge>
          <DS.Badge tone="success">Three</DS.Badge>
        </DS.Inline>
      );
    case "Button":
      return (
        <DS.Inline gap="sm" wrap>
          <DS.Button>Primary</DS.Button>
          <DS.Button variant="secondary">Secondary</DS.Button>
          <DS.Button variant="ghost">Ghost</DS.Button>
          <DS.Button variant="danger">Danger</DS.Button>
          <DS.Button size="sm">Small</DS.Button>
          <DS.Button size="lg">Large</DS.Button>
          <DS.Button loading>Loading</DS.Button>
          <DS.Button disabled>Disabled</DS.Button>
        </DS.Inline>
      );
    case "IconButton":
      return (
        <DS.Inline gap="sm" wrap>
          <DS.IconButton label="Add item" icon={Plus} />
          <DS.IconButton label="Loading item" icon={Plus} loading />
        </DS.Inline>
      );
    case "Field":
      return (
        <div className="astro-preview-form-grid">
          <DS.Field
            label="Project name"
            htmlFor="react-project-name"
            hint="Use a short, recognizable name."
            required
          >
            <input className="cf-input" id="react-project-name" defaultValue="cofob.dev" required />
          </DS.Field>
          <DS.Field
            label="Slug"
            htmlFor="react-project-slug"
            error="A slug is required."
            errorId="react-project-slug-error"
          >
            <input
              className="cf-input"
              id="react-project-slug"
              aria-invalid="true"
              aria-describedby="react-project-slug-error"
              defaultValue=""
            />
          </DS.Field>
        </div>
      );
    case "TextField":
      return (
        <DS.Stack gap="sm">
          <DS.TextField
            id="react-email"
            label="Email"
            type="email"
            defaultValue="hello@cofob.dev"
            hint="We only use this for replies."
          />
          <DS.TextField
            id="react-email-error"
            label="Email with error"
            type="email"
            defaultValue="not-an-email"
            error="Enter a valid address."
          />
          <DS.TextField
            id="react-email-disabled"
            label="Disabled"
            type="email"
            disabled
            defaultValue="locked@cofob.dev"
          />
        </DS.Stack>
      );
    case "RichTextEditor":
      return (
        <DS.Stack>
          <RichTextEditor
            id="react-editor-note"
            label="Note"
            defaultValue={editorExample}
            hint="Markdown is supported."
            maxLength={500}
          />
          <RichTextEditor
            id="react-editor-comment"
            label="Comment"
            placeholder="Write a comment"
            error="A comment is required."
            formats={["bold", "italic", "link"]}
            size="sm"
          />
          <RichTextEditor
            id="react-editor-disabled"
            label="Disabled"
            defaultValue="Unavailable"
            disabled
            formats={["bold", "italic", "link"]}
            size="sm"
          />
        </DS.Stack>
      );
    case "Textarea":
      return (
        <div className="astro-preview-form-grid">
          <DS.Textarea
            id="react-note"
            label="Note"
            defaultValue="Release notes"
            hint="13 characters"
            rows={3}
          />
          <DS.Textarea id="react-summary" label="Required summary" error="A summary is required." rows={2} />
          <DS.Textarea
            id="react-disabled-note"
            label="Disabled"
            defaultValue="Unavailable"
            disabled
            rows={2}
          />
        </div>
      );
    case "Select":
      return (
        <div className="astro-preview-form-grid">
          <DS.Select
            id="react-theme"
            label="Theme preference"
            defaultValue="system"
            hint="Choose how the interface resolves color."
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </DS.Select>
          <DS.Select
            id="react-invalid-selection"
            label="Invalid selection"
            defaultValue=""
            error="Choose an available option."
          >
            <option value="" disabled>
              Choose one
            </option>
            <option value="ready">Ready</option>
          </DS.Select>
          <DS.Select id="react-disabled-selection" label="Disabled" defaultValue="system" disabled>
            <option value="system">System</option>
          </DS.Select>
        </div>
      );
    case "Checkbox":
      return (
        <DS.Stack gap="sm">
          <DS.Checkbox label="Include drafts" description="Show unpublished notes." defaultChecked />
          <DS.Checkbox label="Unavailable option" disabled />
        </DS.Stack>
      );
    case "Switch":
      return (
        <DS.Stack gap="sm">
          <DS.Switch
            label="Enable notifications"
            description="Receive updates when a build finishes."
            defaultChecked
          />
          <DS.Switch label="Managed by your organization" defaultChecked disabled />
        </DS.Stack>
      );
    case "Radio":
      return (
        <DS.Stack gap="sm">
          <DS.Radio name="react-plan-single" value="starter" label="Starter" />
          <DS.Radio
            name="react-plan-single"
            value="pro"
            label="Pro"
            description="For growing projects."
            defaultChecked
          />
          <DS.Radio name="react-plan-single" value="enterprise" label="Enterprise" disabled />
        </DS.Stack>
      );
    case "RadioGroup":
      return (
        <DS.RadioGroup
          name="react-plan"
          label="Choose a plan"
          description="You can change this later."
          defaultValue="pro"
          options={[
            { value: "starter", label: "Starter" },
            { value: "pro", label: "Pro", description: "For growing projects." },
            { value: "enterprise", label: "Enterprise", disabled: true },
          ]}
        />
      );
    case "Combobox":
      return (
        <DS.Combobox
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
      );
    case "FileUpload":
      return (
        <DS.FileUpload
          label="Attachments"
          name="attachments"
          accept="image/*,.pdf"
          multiple
          maxFiles={3}
          maxSize={5 * 1024 * 1024}
          hint="PNG, JPG, or PDF. Up to 5 MB each."
        />
      );
    case "Slider":
      return (
        <DS.Slider
          label="Volume"
          name="volume"
          defaultValue={64}
          min={0}
          max={100}
          formatValue={(value) => `${value}%`}
          hint="Use arrow keys for precise adjustments."
        />
      );
    case "SegmentedControl":
      return (
        <DS.Stack className="astro-preview-fields" gap="md">
          <DS.SegmentedControl
            label="View"
            name="react-view"
            defaultValue="board"
            options={[
              { value: "list", label: "List" },
              { value: "board", label: "Board" },
              { value: "calendar", label: "Calendar" },
            ]}
          />
          <DS.SegmentedControl
            label="Density"
            name="react-density"
            size="sm"
            defaultValue="default"
            options={[
              { value: "compact", label: "Compact" },
              { value: "default", label: "Default" },
              { value: "spacious", label: "Spacious", disabled: true },
            ]}
          />
          <DS.SegmentedControl
            label="Billing period"
            name="react-billing"
            size="lg"
            fullWidth
            defaultValue="yearly"
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "yearly", label: "Yearly" },
            ]}
          />
        </DS.Stack>
      );
    case "CheckboxGroup":
      return (
        <DS.Stack className="astro-preview-fields" gap="lg">
          <DS.CheckboxGroup
            name="react-topics"
            label="Notifications"
            description="Choose any that apply."
            defaultValue={["email"]}
            options={[
              { value: "email", label: "Email", description: "Receipts and product updates." },
              { value: "push", label: "Push" },
              { value: "sms", label: "SMS", disabled: true },
            ]}
          />
          <DS.CheckboxGroup
            name="react-regions"
            label="Regions"
            orientation="horizontal"
            error="Choose at least one region."
            options={[
              { value: "europe", label: "Europe" },
              { value: "asia", label: "Asia" },
            ]}
          />
        </DS.Stack>
      );
    case "NumberField":
      return (
        <div className="astro-preview-form-grid">
          <DS.NumberField label="Quantity" defaultValue={2} min={1} max={5} hint="Between 1 and 5." />
          <DS.NumberField
            label="Opacity"
            defaultValue={0.2}
            min={0}
            max={1}
            step={0.1}
            hint="Exact 0.1 steps."
          />
          <DS.NumberField label="Retries" min={0} error="Enter a number of retries." />
          <DS.NumberField label="Managed limit" defaultValue={10} disabled />
        </div>
      );
    case "CopyButton":
      return (
        <DS.Inline gap="md">
          <DS.CopyButton value="npm install @cofob/design-system-css" copyLabel="Copy command" />
          <DS.CopyButton value="--cf-color-accent" copyLabel="Copy token" variant="ghost" size="sm" />
          <DS.CopyButton value="https://design.cofob.dev" copyLabel="Copy link" iconOnly />
        </DS.Inline>
      );
    case "TableOfContents":
      return (
        <div className="astro-toc-preview">
          <DS.TableOfContents items={tableOfContents} />
          <div className="astro-toc-preview__content" role="region" aria-label="Release guide" tabIndex={0}>
            <h3 id="react-toc-install">Install</h3>
            <p>Add the package and import the stylesheet once.</p>
            <h4 id="react-toc-requirements">Requirements</h4>
            <p>Use a current Node.js release and a browser with cascade layers.</p>
            <h3 id="react-toc-configure">Configure</h3>
            <p>Set the theme before the first paint, then add the components you need.</p>
            <h3 id="react-toc-release">Release</h3>
            <p>Build, check, and publish.</p>
          </div>
        </div>
      );
    case "CommandPalette":
      return <CommandPaletteExample />;
    case "Captcha":
      return (
        <div className="astro-captcha-grid">
          <DS.Captcha state="idle" />
          <DS.Captcha state="verifying" />
          <DS.Captcha state="success" />
          <DS.Captcha state="error" />
          <DS.Captcha state="idle" disabled />
        </div>
      );
    case "Badge":
      return (
        <DS.Inline gap="sm">
          <DS.Badge>Neutral</DS.Badge>
          <DS.Badge tone="accent">Accent</DS.Badge>
          <DS.Badge tone="info">Info</DS.Badge>
          <DS.Badge tone="success">Success</DS.Badge>
          <DS.Badge tone="warning">Warning</DS.Badge>
          <DS.Badge tone="danger">Danger</DS.Badge>
        </DS.Inline>
      );
    case "Tag":
      return (
        <DS.Inline className="astro-preview-flow" gap="sm" wrap>
          <DS.Tag>taxonomy</DS.Tag>
          <DS.Tag tone="accent" removable removeLabel="Remove design systems tag">
            design systems
          </DS.Tag>
        </DS.Inline>
      );
    case "Alert":
      return (
        <DS.Stack gap="sm">
          <DS.Alert tone="info" title="Note">
            Shared contract.
          </DS.Alert>
          <DS.Alert
            tone="success"
            title="Saved"
            onDismiss={() => undefined}
            dismissLabel="Dismiss saved alert"
          >
            The update is live.
          </DS.Alert>
          <DS.Alert tone="warning" title="Review">
            Check this value.
          </DS.Alert>
          <DS.Alert tone="danger" title="Failed">
            Try again.
          </DS.Alert>
        </DS.Stack>
      );
    case "Card":
      return (
        <div className="astro-preview-card-grid">
          <DS.Card padding="sm">
            <strong>Default</strong>
            <p>Text of the card.</p>
          </DS.Card>
          <DS.Card variant="elevated" padding="sm">
            <strong>Elevated</strong>
            <p>Raised context.</p>
          </DS.Card>
          <DS.Card variant="outlined" padding="sm">
            <strong>Outlined</strong>
            <p>Defined boundary.</p>
          </DS.Card>
          <DS.Card variant="interactive" padding="sm" href="#interactive-card">
            <strong>Interactive</strong>
            <p>Linked surface.</p>
          </DS.Card>
        </div>
      );
    case "EmptyState":
      return (
        <DS.EmptyState
          title="No posts yet"
          description="Publish the first note when it is ready."
          action={<DS.Button size="sm">Create a post</DS.Button>}
        />
      );
    case "Progress":
      return (
        <DS.Stack gap="md">
          <DS.Progress label="Uploading assets" value={64} animated />
          <DS.Progress label="Preparing preview" showValue={false} />
        </DS.Stack>
      );
    case "Spinner":
      return (
        <DS.Inline gap="lg">
          <DS.Spinner size="sm" label="Loading small preview" />
          <DS.Spinner label="Loading preview" />
          <DS.Spinner size="lg" label="Loading large preview" />
        </DS.Inline>
      );
    case "CircularProgress":
      return (
        <DS.Inline gap="lg">
          <DS.CircularProgress size="sm" value={24} label="Preparing files" />
          <DS.CircularProgress value={64} label="Uploading assets" animated />
          <DS.CircularProgress size="lg" value={92} label="Processing complete" animated showValue={false} />
        </DS.Inline>
      );
    case "Skeleton":
      return (
        <DS.Stack gap="sm" role="status" aria-label="Loading card preview" style={{ width: "100%" }}>
          <DS.Inline gap="sm" wrap={false}>
            <DS.Skeleton variant="circle" width="3rem" height="3rem" />
            <DS.Stack gap="sm" style={{ flex: 1 }}>
              <DS.Skeleton variant="text" width="45%" />
              <DS.Skeleton variant="text" width="75%" />
            </DS.Stack>
          </DS.Inline>
          <DS.Skeleton height="6rem" />
        </DS.Stack>
      );
    case "AudioPlayer":
      return <DS.AudioPlayer src="/audio/buzzer.wav" durationHint={2} />;
    case "VideoPlayer":
      return (
        <DS.VideoPlayer
          src="https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm"
          label="Animated Chris preview"
          caption="Themed controls remain available to keyboard and assistive technology users."
          durationHint={2}
          videoProps={{ muted: true }}
        />
      );
    case "Separator":
      return (
        <DS.Stack gap="md">
          <span>Account settings</span>
          <DS.Separator />
          <span>Notification settings</span>
          <DS.Inline gap="md">
            <span>Light</span>
            <DS.Separator orientation="vertical" decorative />
            <span>Dark</span>
          </DS.Inline>
        </DS.Stack>
      );
    case "Pagination":
      return (
        <DS.Pagination
          currentPage={2}
          items={[{ page: 1 }, { page: 2 }, { page: 3 }]}
          onPageChange={() => undefined}
        />
      );
    case "Stepper":
      return (
        <DS.Stepper
          currentStep="details"
          items={[
            { id: "account", label: "Account", description: "Complete" },
            { id: "details", label: "Details", description: "Current step" },
            { id: "review", label: "Review", description: "Up next" },
          ]}
        />
      );
    case "Dialog":
      return (
        <DS.Dialog
          trigger="Open dialog"
          title="Confirm change"
          description="Review the details before continuing."
          footer={
            <form method="dialog" className="cf-inline" data-gap="sm">
              <DS.Button type="submit" variant="secondary" value="cancel">
                Cancel
              </DS.Button>
              <DS.Button type="submit" value="confirm">
                Confirm
              </DS.Button>
            </form>
          }
        >
          <p className="cf-text">This uses the platform dialog element.</p>
        </DS.Dialog>
      );
    case "Drawer":
      return (
        <DS.Drawer
          trigger="Open filters"
          title="Filter components"
          description="Narrow the component catalog."
          side="right"
          footer={
            <form method="dialog">
              <DS.Button type="submit">Apply filters</DS.Button>
            </form>
          }
        >
          <DS.Stack gap="md">
            <DS.Checkbox label="Interactive only" />
            <DS.Checkbox label="Supports forms" />
          </DS.Stack>
        </DS.Drawer>
      );
    case "Popover":
      return (
        <DS.Popover trigger="Open popover">
          <DS.Stack gap="sm">
            <strong>Semantic details</strong>
            <DS.Text as="span" size="sm">
              Helpful contextual content.
            </DS.Text>
          </DS.Stack>
        </DS.Popover>
      );
    case "DropdownMenu":
      return <DS.DropdownMenu trigger="Actions" items={menuItems} />;
    case "Tabs":
      return (
        <DS.Tabs
          items={[
            { id: "overview", label: "Overview", content: "A shared semantic class contract." },
            { id: "react", label: "React", content: "Typed React adapters." },
            { id: "svelte", label: "Svelte", content: "Svelte 5 adapter." },
          ]}
        />
      );
    case "Accordion":
      return (
        <DS.Accordion
          defaultValue={["shared"]}
          items={[
            {
              id: "shared",
              heading: "What is shared?",
              content: "Tokens, classes, states, and behavior.",
            },
            { id: "frameworks", heading: "Which frameworks?", content: "Native, React, and Svelte." },
          ]}
        />
      );
    case "Tooltip":
      return (
        <DS.Tooltip content="More information" delay={1000}>
          <button className="cf-icon-button" type="button" aria-label="More information">
            ?
          </button>
        </DS.Tooltip>
      );
    case "ToastProvider":
    case "ToastViewport":
      return (
        <DS.ToastProvider>
          <ToastExample />
        </DS.ToastProvider>
      );
    case "BlueLine":
      return (
        <DS.Heading level={3} size="xl" className="astro-blue-line-preview">
          Hello, <DS.BlueLine animate>cofob.dev.</DS.BlueLine>
        </DS.Heading>
      );
    case "Navbar":
      return (
        <DS.Navbar
          brand={<DS.BlueLine>cofob</DS.BlueLine>}
          brandLabel="cofob home"
          links={[
            { href: "#blog", label: "Blog", current: true },
            { href: "#pgp", label: "PGP" },
          ]}
        />
      );
    case "Footer":
      return (
        <DS.Footer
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
          legal={
            <>
              <span>© cofob 2021–2026</span>
              <a href="#license">License</a>
            </>
          }
        />
      );
    case "PostCard":
      return <DS.PostCard post={post} />;
    case "LatestPostCard":
      return <DS.LatestPostCard post={post} />;
    case "SearchResultCard":
      return <DS.SearchResultCard result={post} query="design" />;
    case "ResponsiveImage":
      return (
        <DS.ResponsiveImage
          image={lightImage}
          darkImage={darkImage}
          caption="A responsive image with intrinsic dimensions."
        />
      );
    case "Avatar":
      return (
        <DS.Inline gap="sm">
          <DS.Avatar image={lightImage} name="Ada Lovelace" alt="Ada Lovelace" size="lg" />
          <DS.Avatar name="Grace Hopper" />
        </DS.Inline>
      );
    case "InlineEmoji":
      return (
        <DS.Text>
          Semantic inline image <DS.InlineEmoji image={lightImage} alt="Blue landscape" /> stays aligned with
          text.
        </DS.Text>
      );
    case "MediaGrid":
      return (
        <DS.MediaGrid>
          <li>
            <img
              src={lightImage.src}
              alt={lightImage.alt}
              width={lightImage.width}
              height={lightImage.height}
            />
          </li>
          <li>
            <img src={darkImage.src} alt={darkImage.alt} width={darkImage.width} height={darkImage.height} />
          </li>
        </DS.MediaGrid>
      );
    case "ChatThread":
      return (
        <DS.ChatThread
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
      );
    case "Sticker":
      return (
        <div className="astro-sticker-preview">
          <DS.Sticker tone="accent" rotation={-3} aria-label="Blue fox sticker from cofob.dev">
            🦊 cofob.dev
          </DS.Sticker>
          <figure className="astro-sticker-figure">
            <DS.Sticker tone="neutral" rotation={3} data-image="true">
              <img
                src="https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp"
                alt="A fox looking pleased with itself beneath the Russian caption ‘Как же я хорош’"
                width={192}
                height={192}
                loading="lazy"
                decoding="async"
              />
            </DS.Sticker>
            <figcaption>
              Source:{" "}
              <a href="https://t.me/addstickers/PhSilver" target="_blank" rel="noopener noreferrer">
                PhSilver sticker pack
              </a>
            </figcaption>
          </figure>
        </div>
      );
    case "AnimatedSticker":
      return animatedSticker ? (
        <figure className="astro-sticker-figure">
          <div className="astro-sticker-preview">
            <DS.AnimatedSticker
              sticker={animatedSticker}
              alt="Animated cartoon rat Chris from the ‘Крис анимированный’ Telegram sticker pack."
            />
            <DS.AnimatedSticker
              sticker={animatedSticker}
              alt="Static first frame of animated cartoon rat Chris."
              playback="static"
            />
          </div>
          <figcaption>
            Source:{" "}
            <a href="https://t.me/addstickers/animated_chris" target="_blank" rel="noopener noreferrer">
              Крис анимированный
            </a>
          </figcaption>
        </figure>
      ) : null;
    case "AnimatedStickerToggle":
      return (
        <DS.AnimatedStickerToggle
          label="Animated stickers"
          description="Turn off WebM playback, persist the choice, and keep SVG/WebP first frames."
        />
      );
    case "Grid":
      return (
        <DS.Grid columns={3} gap="sm" minColumnWidth="9rem">
          <DS.Card variant="outlined" padding="sm">
            Three columns when there is room.
          </DS.Card>
          <DS.Card variant="outlined" padding="sm">
            Fewer when a column would be narrower than 9rem.
          </DS.Card>
          <DS.Card variant="outlined" padding="sm">
            Always equal widths.
          </DS.Card>
        </DS.Grid>
      );
    case "ButtonGroup":
      return (
        <DS.Inline gap="lg" justify="center">
          <DS.ButtonGroup label="Range" attached>
            <DS.Button variant="secondary">Day</DS.Button>
            <DS.Button variant="secondary">Week</DS.Button>
            <DS.Button variant="secondary">Month</DS.Button>
          </DS.ButtonGroup>
          <DS.ButtonGroup label="Deployment" attached>
            <DS.Button>Deploy</DS.Button>
            <DS.Button>Schedule</DS.Button>
          </DS.ButtonGroup>
          <DS.ButtonGroup label="Draft">
            <DS.Button>Save</DS.Button>
            <DS.Button variant="ghost">Cancel</DS.Button>
          </DS.ButtonGroup>
          <DS.ButtonGroup label="Order" orientation="vertical" attached>
            <DS.Button variant="secondary" size="sm">
              Move up
            </DS.Button>
            <DS.Button variant="secondary" size="sm">
              Move down
            </DS.Button>
          </DS.ButtonGroup>
        </DS.Inline>
      );
    case "Kbd":
      return (
        <DS.Stack className="astro-preview-flow" gap="sm">
          <DS.Text>
            Press <DS.Kbd keys={["Ctrl", "K"]} /> to search and <DS.Kbd>Esc</DS.Kbd> to close.
          </DS.Text>
          <DS.Text>
            On a Mac, press <DS.Kbd keys={["⌘", "⇧", "P"]} />.
          </DS.Text>
          <DS.Text>
            Open the inbox with <DS.Kbd keys={["G", "I"]} separator="then" />.
          </DS.Text>
        </DS.Stack>
      );
    case "DescriptionList":
      return (
        <DS.Stack className="astro-preview-copy" gap="lg">
          <DS.DescriptionList
            layout="side-by-side"
            divided
            items={[
              { term: "Status", description: "Deployed" },
              { term: "Commit", description: "bf27993" },
              {
                term: "Environment",
                description: "Production, served from the edge network in eleven regions",
              },
            ]}
          />
          <DS.DescriptionList
            items={[
              { term: "Author", description: "Ada Lovelace" },
              { term: "Reading time", description: "4 minutes" },
            ]}
          />
        </DS.Stack>
      );
    case "Stat":
      return (
        <DS.Grid minColumnWidth="12rem">
          <DS.Stat
            label="Visitors"
            value="12,480"
            trend={{ value: "8.2%", direction: "up", tone: "success" }}
            description="vs last week"
          />
          <DS.Stat
            label="Error rate"
            value="0.42"
            unit="%"
            trend={{ value: "0.1 points", direction: "down", tone: "success" }}
            description="vs last week"
          />
          <DS.Stat
            label="Build time"
            value={94}
            unit="seconds"
            trend={{ value: "12 seconds", direction: "up", tone: "danger" }}
            description="vs last week"
          />
          <DS.Stat
            label="Published posts"
            value={37}
            trend={{ value: "0", direction: "flat" }}
            description="vs last week"
          />
        </DS.Grid>
      );
    case "Timeline":
      return (
        <DS.Timeline
          className="astro-preview-copy"
          items={[
            {
              id: "started",
              title: "Release started",
              time: "19 July, 09:00",
              dateTime: "2026-07-19T09:00Z",
            },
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
      );
    case "VisuallyHidden":
      return (
        <DS.Stack className="astro-preview-flow" gap="sm" align="start">
          <DS.Link href="#release-notes">
            Read more<DS.VisuallyHidden> about the July release</DS.VisuallyHidden>
          </DS.Link>
          <DS.Text size="sm" tone="muted">
            Press Tab after the link to show the focusable variant.
          </DS.Text>
          <DS.VisuallyHidden focusable>
            <DS.Link href="#archive">Go to the release archive</DS.Link>
          </DS.VisuallyHidden>
        </DS.Stack>
      );
    case "Figure":
      return (
        <DS.Stack className="astro-preview-copy" gap="lg">
          <DS.Figure
            number={1}
            caption="A layered landscape built from simple shapes."
            credit="Illustration: cofob"
          >
            <DS.ResponsiveImage image={lightImage} aspectRatio="16 / 9" />
          </DS.Figure>
          <DS.Figure label="Table" number={1} caption="Build time by package." captionPosition="top">
            <DS.Table label="Build time by package" density="compact" minWidth="12rem">
              <thead>
                <tr>
                  <th scope="col">Package</th>
                  <th scope="col">Seconds</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">CSS</th>
                  <td>4</td>
                </tr>
                <tr>
                  <th scope="row">React</th>
                  <td>7</td>
                </tr>
              </tbody>
            </DS.Table>
          </DS.Figure>
        </DS.Stack>
      );
    default:
      return <p>React preview unavailable.</p>;
  }
}
