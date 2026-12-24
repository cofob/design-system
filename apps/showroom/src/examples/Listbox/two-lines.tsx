import { Avatar, Badge, Listbox } from "@cofob/design-system-react";

const mail = [
  {
    id: "ada",
    name: "Ada Reyes",
    text: "The drawings are ready. Can you look at the second page?",
    time: "09:41",
    unread: 2,
  },
  { id: "noor", name: "Noor Haddad", text: "Thank you!", time: "Mon", unread: 0 },
];

export function ListboxTwoLinesExample() {
  return (
    <Listbox
      label="Mail"
      defaultValue={["ada"]}
      items={mail.map(({ id, name, text, time, unread }) => ({
        id,
        label: name,
        description: text,
        leading: <Avatar name={name} alt="" />,
        meta: time,
        trailing: unread > 0 ? <Badge tone="accent">{unread}</Badge> : null,
      }))}
    />
  );
}
