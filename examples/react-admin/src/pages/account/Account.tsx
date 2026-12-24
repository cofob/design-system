import { Grid } from "@cofob/design-system-react";
import { Page } from "../../components/Page";
import { Panel } from "../../components/Panel";
import { Appearance } from "./Appearance";
import { Behavior } from "./Behavior";
import { Network } from "./Network";
import { Profile } from "./Profile";

/** One, two, or four columns. Two grids, because three columns would leave one panel alone. */
export function Account() {
  return (
    <Page title="Account">
      <Grid columns={2} minColumnWidth="60rem" align="start">
        <Grid columns={2} minColumnWidth="28rem" align="start">
          <Panel title="Profile">
            <Profile />
          </Panel>
          <Panel title="Display">
            <Appearance />
          </Panel>
        </Grid>
        <Grid columns={2} minColumnWidth="28rem" align="start">
          <Panel title="Notifications and keyboard">
            <Behavior />
          </Panel>
          <Panel title="Simulated network" description="This demo has no server. The browser simulates one.">
            <Network />
          </Panel>
        </Grid>
      </Grid>
    </Page>
  );
}
