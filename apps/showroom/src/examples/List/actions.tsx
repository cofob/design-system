import { useState } from "react";
import { Avatar, Button, List } from "@cofob/design-system-react";

const team = [
  { id: "ada", name: "Ada Lovelace", role: "Owner" },
  { id: "alan", name: "Alan Turing", role: "Editor" },
];

export function ListActionsExample() {
  const [members, setMembers] = useState(team);
  return (
    <List
      aria-label="Members"
      items={members.map((member) => ({
        id: member.id,
        title: member.name,
        description: member.role,
        href: `/members/${member.id}/`,
        leading: <Avatar name={member.name} alt="" />,
        trailing: (
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Remove ${member.name}`}
            onClick={() => setMembers(members.filter(({ id }) => id !== member.id))}
          >
            Remove
          </Button>
        ),
      }))}
    />
  );
}
