import {
  Alert,
  Button,
  ConfirmDialog,
  DescriptionList,
  Inline,
  Stack,
  Timeline,
  toast,
} from "@cofob/design-system-react";
import { useState } from "react";
import { formatDay } from "../config/price";
import { getCountry } from "./countries";
import { LinesTable } from "./LinesTable";
import type { Order } from "./orderStore";

const DAY = 86_400_000;

export function Confirmation({ order, onClose }: { order: Order; onClose: () => void }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const country = getCountry(order.address.country);
  const start = Date.parse(order.date);
  const shipping = Date.parse(order.shippingDate);
  const at = (time: number) => ({ dateTime: new Date(time).toISOString(), time: formatDay(new Date(time)) });
  return (
    <Stack>
      <Alert tone="success" title="We have your order">
        A confirmation goes to {order.address.email}. You can change the configuration until{" "}
        {at(start + 2 * DAY).time}.
      </Alert>
      <Timeline
        items={[
          { id: "received", title: "Order received", tone: "success", ...at(start) },
          { id: "case", title: "Case is made", ...at(start + (shipping - start) * 0.55) },
          { id: "assembly", title: "Assembly and a test of each key", ...at(shipping - 5 * DAY) },
          { id: "shipping", title: "Parcel leaves Bergen", ...at(shipping) },
          {
            id: "arrival",
            title: `Parcel is in ${order.address.city}`,
            ...at(shipping + country.days * DAY),
          },
        ]}
      />
      <LinesTable
        lines={order.lines}
        shipping={{ label: `Shipping to ${country.name}`, amount: order.shipping }}
      />
      <DescriptionList
        layout="side-by-side"
        termWidth="8rem"
        items={[
          { term: "Keyboard", description: order.keyboard },
          { term: "Payment", description: order.payment },
        ]}
      />
      <Inline>
        <Button variant="secondary" onClick={onClose}>
          New order
        </Button>
        <ConfirmDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          trigger={<Button variant="ghost">Cancel the order</Button>}
          title={`Cancel order ${order.number}?`}
          description="Nothing was made yet, so the cancellation is free."
          confirmLabel="Cancel the order"
          cancelLabel="Keep it"
          tone="danger"
          onConfirm={() => {
            onClose();
            toast({ title: "Order canceled", description: order.number });
          }}
        />
      </Inline>
    </Stack>
  );
}
