import { Button, EmptyState } from "@cofob/design-system-react";
import { Page } from "./components/Page";
import { Account } from "./pages/account/Account";
import { Backups } from "./pages/backups/Backups";
import { MembersPage } from "./pages/members/MembersPage";
import { Overview } from "./pages/overview/Overview";
import { ServicePage } from "./pages/service/ServicePage";
import { Services } from "./pages/services/Services";
import { navigate, useSegments } from "./router";
import { Shell } from "./shell/Shell";

export function App() {
  return (
    <Shell>
      <CurrentPage />
    </Shell>
  );
}

function CurrentPage() {
  const [page, id] = useSegments();
  switch (page) {
    case undefined:
      return <Overview />;
    case "services":
      return id ? <ServicePage key={id} /> : <Services />;
    case "members":
      return <MembersPage />;
    case "backups":
      return <Backups />;
    case "account":
      return <Account />;
    default:
      return (
        <Page title="Page not found">
          <EmptyState
            title="No page has this address"
            action={<Button onClick={() => navigate("/")}>Overview</Button>}
          />
        </Page>
      );
  }
}
