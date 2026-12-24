import { Avatar, List, Text } from "@cofob/design-system-react";
import { Panel } from "../../components/Panel";
import { useResource } from "../../store/store";
import { roles } from "../../types";
import { permissions } from "./permissions";

/** What each role can do. */
export function RolePermissions() {
  const access = useResource("access").data;
  if (!access) return null;
  return roles.map((role) => (
    <Panel key={role} title={role}>
      {access[role].length === 0 ? (
        <Text tone="muted">No rights</Text>
      ) : (
        <List
          items={permissions
            .filter(({ id }) => access[role].includes(id))
            .map(({ id, label }) => ({ id, title: label }))}
        />
      )}
    </Panel>
  ));
}

/** Who has each role. */
export function RoleMembers() {
  const members = useResource("members").data ?? [];
  return roles.map((role) => {
    const names = members.filter((member) => member.role === role).map(({ name }) => name);
    if (names.length === 0) return null;
    return (
      <Panel key={role} title={role}>
        <List
          variant="plain"
          items={names.sort().map((name) => ({
            id: name,
            title: name,
            leading: <Avatar name={name} size="sm" aria-hidden="true" />,
          }))}
        />
      </Panel>
    );
  });
}
