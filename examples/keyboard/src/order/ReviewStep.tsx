import {
  Alert,
  Button,
  CheckboxGroup,
  DescriptionList,
  Inline,
  RadioGroup,
  Stack,
} from "@cofob/design-system-react";
import { useState, type FormEvent } from "react";
import { describe } from "../config/describe";
import type { Configuration } from "../config/options";
import { formatDay, getShippingDate } from "../config/price";
import { getCountry } from "./countries";
import { LinesTable } from "./LinesTable";
import type { Order } from "./orderStore";
import { sendOrder } from "./sendOrder";
import type { Basket } from "./useBasket";
import type { Address } from "./validate";

const payments = [
  {
    value: "Bank transfer",
    label: "Bank transfer",
    description: "The invoice comes by email. Pay it in 14 days.",
  },
  { value: "Card", label: "Card", description: "You get a link to the payment page by email." },
];

interface ReviewStepProps {
  config: Configuration;
  basket: Basket;
  address: Address;
  onBack: () => void;
  onSent: (order: Order) => void;
}

export function ReviewStep({ config, basket, address, onBack, onSent }: ReviewStepProps) {
  const [payment, setPayment] = useState(payments[0].value);
  const [accepted, setAccepted] = useState(false);
  const [missing, setMissing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const country = getCountry(address.country);
  const engraved = config.engraving.trim() !== "";
  const [now] = useState(() => new Date());
  const shippingDate = getShippingDate(config, now);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (engraved && !accepted) {
      setMissing(true);
      event.currentTarget.querySelector<HTMLElement>('[name="engraving"]')?.focus();
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      const order = await sendOrder({
        date: new Date().toISOString(),
        shippingDate: shippingDate.toISOString(),
        keyboard: describe(config),
        lines: basket.lines,
        shipping: country.shipping,
        address,
        payment,
      });
      onSent(order);
    } catch (reason) {
      setError((reason as Error).message);
      setPending(false);
    }
  }

  return (
    <form noValidate onSubmit={submit}>
      <Stack>
        <LinesTable
          lines={basket.lines}
          shipping={{ label: `Shipping to ${country.name}`, amount: country.shipping }}
        />
        <DescriptionList
          layout="side-by-side"
          termWidth="8rem"
          items={[
            { term: "Keyboard", description: describe(config) },
            {
              term: "Address",
              description: `${address.name}, ${address.street}, ${address.postalCode} ${address.city}, ${country.name}`,
            },
            { term: "Email", description: address.email },
            {
              term: "Shipping",
              description: `Leaves the workshop on ${formatDay(shippingDate)}, then ${country.days} days`,
            },
          ]}
        />
        <RadioGroup
          name="payment"
          label="Payment"
          options={payments}
          value={payment}
          onValueChange={setPayment}
        />
        {engraved && (
          <CheckboxGroup
            name="engraving"
            label="Engraving"
            options={[
              {
                value: "accepted",
                label: `The text is “${config.engraving.trim()}”`,
                description: "We cannot take back an engraved keyboard.",
              },
            ]}
            error={missing && !accepted ? "Confirm the text." : undefined}
            onValueChange={(value) => setAccepted(value.length > 0)}
          />
        )}
        {error && (
          <Alert tone="danger" title="The order was not sent">
            {error} Your items and address are still here. Try again.
          </Alert>
        )}
        <Inline>
          <Button type="submit" loading={pending}>
            Send the order
          </Button>
          <Button variant="ghost" disabled={pending} onClick={onBack}>
            Back
          </Button>
        </Inline>
      </Stack>
    </form>
  );
}
