import { Panel, Table } from "@cofob/design-system-react";

const orders = [1041, 1042, 1043, 1044, 1045, 1046, 1047, 1048];

export function PanelFillExample() {
  return (
    <div style={{ blockSize: "14rem" }}>
      <Panel title="Orders" padding="none" scrollable={false}>
        <Table maxHeight="100%" label="Orders">
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">State</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order}>
                <td>{order}</td>
                <td>Paid</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    </div>
  );
}
