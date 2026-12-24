import {
  Avatar,
  Badge,
  EmptyState,
  Grid,
  IconButton,
  Inline,
  SearchField,
  Select,
  Stack,
  TableEmpty,
  TableSkeleton,
  Text,
  Tooltip,
} from "@cofob/design-system-react";
import { X } from "lucide-react";
import { DataTable } from "../../components/DataTable";
import { Ago } from "../../components/format";
import { LoadError } from "../../components/LoadError";
import { useQuery } from "../../router";
import { removeMember, updateMember } from "../../store/members";
import { load, useResource } from "../../store/store";
import { roles, type Member, type Role } from "../../types";

const COLUMNS = 6;
const roleOptions = roles.map((role) => ({ value: role, label: role }));

export function MemberTable() {
  const { data, error, loading } = useResource("members");
  const [query, setQuery] = useQuery();
  const text = (query.q ?? "").toLowerCase();
  const members = data
    ?.filter(
      ({ name, email, role }) =>
        `${name} ${email}`.toLowerCase().includes(text) && (!query.role || role === query.role),
    )
    .sort((a, b) => Number(a.invited) - Number(b.invited) || a.name.localeCompare(b.name));

  return (
    <Stack>
      <Grid columns={4} minColumnWidth="9rem" gap="sm" className="cf-screen-only">
        <SearchField label="Search" value={query.q ?? ""} onValueChange={(q) => setQuery({ q })} />
        <Select
          label="Role"
          value={query.role ?? ""}
          onChange={(event) => setQuery({ role: event.target.value })}
          options={[{ value: "", label: "All roles" }, ...roleOptions]}
        />
      </Grid>
      {error && (
        <LoadError
          title="The members did not load"
          error={error}
          loading={loading}
          onRetry={() => void load("members")}
        />
      )}
      {(members || !error) && (
        <DataTable label="Members" minWidth="56rem">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Role</th>
              <th scope="col">Services</th>
              <th scope="col">Two-factor</th>
              <th scope="col">Last active</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          {!members ? (
            <TableSkeleton columns={COLUMNS} rows={8} label="Loading members" />
          ) : members.length === 0 ? (
            <TableEmpty columns={COLUMNS}>
              <EmptyState title="No members match the filters" />
            </TableEmpty>
          ) : (
            <tbody>
              {members.map((member) => (
                <MemberRow key={member.id} member={member} />
              ))}
            </tbody>
          )}
        </DataTable>
      )}
    </Stack>
  );
}

function MemberRow({ member }: { member: Member }) {
  const { name, email, role, invited, online, twoFactor, lastActiveAt, serviceIds } = member;
  return (
    <tr>
      <th scope="row">
        <Inline gap="sm" wrap={false}>
          <Avatar name={name} size="sm" badge={online} badgeLabel="online" />
          <div>
            {name}
            {!invited && (
              <Text size="sm" tone="muted">
                {email}
              </Text>
            )}
          </div>
        </Inline>
      </th>
      <td data-controls>
        <Select
          aria-label={`Role of ${name}`}
          size="sm"
          value={role}
          options={roleOptions}
          onChange={(event) => void updateMember(member, { role: event.target.value as Role })}
        />
      </td>
      <td>
        {serviceIds.length === 0 ? (
          "all"
        ) : (
          <Tooltip content={serviceIds.join(", ")}>
            <span tabIndex={0}>{serviceIds.length}</span>
          </Tooltip>
        )}
      </td>
      <td>{invited ? null : twoFactor ? "on" : <Badge tone="warning">off</Badge>}</td>
      <td>
        {invited ? (
          <>
            invited <Ago value={lastActiveAt} />
          </>
        ) : online ? (
          "online"
        ) : (
          <Ago value={lastActiveAt} />
        )}
      </td>
      <td data-controls>
        <IconButton
          label={invited ? `Withdraw the invitation for ${email}` : `Remove ${name}`}
          icon={X}
          size="sm"
          variant="ghost"
          onClick={() => void removeMember(member)}
        />
      </td>
    </tr>
  );
}
