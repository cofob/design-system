import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Accordion,
  CommandPalette,
  Dialog,
  DropdownMenu,
  Popover,
  Tabs,
  ThemeProvider,
  ThemeToggle,
  ToastProvider,
  ToastViewport,
  toast,
  Tooltip,
} from "@cofob/design-system-react";

function App() {
  const [outer, setOuter] = useState(false);
  const [rename, setRename] = useState(false);
  const [palette, setPalette] = useState(false);
  useEffect(() => {
    document.querySelector<HTMLElement>("#app")!.dataset.ready = "true";
  }, []);
  return (
    <ThemeProvider onPreferenceChange={(preference) => (document.body.dataset.reported = preference)}>
      <section>
        <button type="button" onClick={() => setOuter(true)}>
          Open remotely
        </button>
        <Dialog
          open={outer}
          onOpenChange={setOuter}
          trigger={<button type="button">Open outer</button>}
          title="Outer"
          closeLabel="Close Outer"
        >
          <label>
            Name <input id="name" />
          </label>
          <input type="file" id="file" aria-label="File" />
          <DropdownMenu
            trigger={<button type="button">Dialog menu</button>}
            items={[
              { id: "one", label: "One" },
              { id: "two", label: "Two" },
            ]}
          />
          <Popover trigger={<button type="button">Dialog popover</button>}>
            <button type="button">Inside dialog popover</button>
          </Popover>
          <Dialog trigger={<button type="button">Open inner</button>} title="Inner" closeLabel="Close Inner">
            <button type="button">Inner action</button>
          </Dialog>
        </Dialog>
      </section>
      <section>
        <DropdownMenu
          trigger={<button type="button">Page menu</button>}
          onSelect={(item) => item.id === "rename" && setRename(true)}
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
        <Dialog open={rename} onOpenChange={setRename} title="Rename" closeLabel="Close Rename">
          <button type="button">Save</button>
          <input aria-label="New name" data-cf-autofocus />
        </Dialog>
      </section>
      <section>
        <Popover trigger={<button type="button">Page popover</button>}>
          <button type="button">Inside popover</button>
        </Popover>
        <button type="button">Outside</button>
        {location.search.includes("pinned") ? (
          <Popover open trigger={<button type="button">Pinned popover</button>} placement="right">
            Pinned content
          </Popover>
        ) : null}
      </section>
      <section>
        <Popover trigger={<button type="button">Palette popover</button>}>
          <button type="button" onClick={() => setPalette(true)}>
            Open palette
          </button>
        </Popover>
        <CommandPalette
          open={palette}
          onOpenChange={setPalette}
          groups={[{ id: "do", label: "Do", commands: [{ id: "draft", label: "Draft" }] }]}
        />
      </section>
      <section>
        <Tooltip content="Hint text">
          <button type="button">Hint</button>
        </Tooltip>
      </section>
      <section id="manual-tabs">
        <Tabs
          label="Fruit"
          defaultValue="none"
          items={[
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
            {
              id: "a",
              heading: "First",
              content: (
                <Accordion
                  items={[
                    { id: "n1", heading: "Nested one", content: "Nested content" },
                    { id: "n2", heading: "Nested two", content: "Nested content" },
                  ]}
                />
              ),
            },
            { id: "b", heading: "Locked", content: "Locked content", disabled: true },
            { id: "c", heading: "Third", content: "Third content" },
          ]}
        />
      </section>
      <section>
        <ThemeToggle data-testid="toggle-one" />
        <ThemeToggle data-testid="toggle-two" />
      </section>
      <button type="button" onClick={() => toast({ id: "note", title: "Saved", duration: 800 })}>
        Notify
      </button>
      <ToastProvider>
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  );
}

createRoot(document.querySelector("#app")!).render(<App />);
