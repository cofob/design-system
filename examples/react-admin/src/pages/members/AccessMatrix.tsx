import { Checkbox, Text } from "@cofob/design-system-react";
import { DataTable } from "../../components/DataTable";
import { Loaded } from "../../components/Loaded";
import { changeAccess, load, useResource } from "../../store/store";
import { roles, type Role } from "../../types";
import { permissions } from "./permissions";

export function AccessMatrix() {
  const access = useResource("access");
  const members = useResource("members").data ?? [];

  return (
    <Loaded name="access table" resource={access} onRetry={() => void load("access")}>
      {(data) => {
        const toggle = (role: Role, permission: string, allowed: boolean) =>
          void changeAccess({
            ...data,
            [role]: allowed ? [...data[role], permission] : data[role].filter((id) => id !== permission),
          });
        return (
          <DataTable label="Access of each role" minWidth="44rem">
            <thead>
              <tr>
                <th scope="col">Action</th>
                {roles.map((role) => (
                  <th key={role} scope="col">
                    {role} ({members.filter((member) => member.role === role).length})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissions.map(({ id, label, description }) => (
                <tr key={id}>
                  <th scope="row">
                    {label}
                    <Text size="sm" tone="muted">
                      {description}
                    </Text>
                  </th>
                  {roles.map((role) => (
                    <td key={role}>
                      <Checkbox
                        aria-label={`${label}: ${role}`}
                        checked={data[role].includes(id)}
                        // An owner always has all rights, so nobody can lock the team out.
                        disabled={role === "owner"}
                        onChange={(event) => toggle(role, id, event.target.checked)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </DataTable>
        );
      }}
    </Loaded>
  );
}
