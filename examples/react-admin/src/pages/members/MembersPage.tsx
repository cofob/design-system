import { Button, TabNav } from "@cofob/design-system-react";
import { Columns } from "../../components/Columns";
import { Page } from "../../components/Page";
import { href, useQuery, useSegments } from "../../router";
import { AccessMatrix } from "./AccessMatrix";
import { InviteDialog } from "./InviteDialog";
import { MemberTable } from "./MemberTable";
import { RoleMembers, RolePermissions } from "./RolePanels";

export function MembersPage() {
  const access = useSegments()[1] === "access";
  const [query, setQuery] = useQuery();

  return (
    <Page
      title={access ? "Access" : "Members"}
      actions={!access && <Button onClick={() => setQuery({ dialog: "invite" })}>Invite</Button>}
    >
      <TabNav
        label="Pages of the team"
        links={[
          { label: "Members", href: href("/members"), current: !access },
          { label: "Access", href: href("/members/access"), current: access },
        ]}
      />
      <Columns side={access ? <RoleMembers /> : <RolePermissions />}>
        {access ? <AccessMatrix /> : <MemberTable />}
      </Columns>
      <InviteDialog
        open={query.dialog === "invite"}
        onOpenChange={(open) => setQuery({ dialog: open ? "invite" : undefined })}
      />
    </Page>
  );
}
