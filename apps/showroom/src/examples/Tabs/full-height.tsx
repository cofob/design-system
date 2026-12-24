import { List, Panel, SearchField, Tabs } from "@cofob/design-system-react";

const names = ["Ada", "Grace", "Linus", "Margaret", "Tim"];

const contacts = (
  <Panel
    aria-label="Contacts"
    toolbar={<SearchField aria-label="Search contacts" placeholder="Search contacts" size="sm" />}
  >
    <List variant="plain" items={names.map((name) => ({ id: name, title: name }))} />
  </Panel>
);

export function TabsFullHeightExample() {
  return (
    <div style={{ blockSize: "14rem" }}>
      <Tabs
        fullHeight
        label="Address book"
        items={[
          { id: "contacts", label: "Contacts", content: contacts },
          { id: "groups", label: "Groups", content: "No groups." },
        ]}
      />
    </div>
  );
}
