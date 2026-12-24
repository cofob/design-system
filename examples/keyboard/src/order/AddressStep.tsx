import {
  Button,
  Form,
  Grid,
  Inline,
  Select,
  Stack,
  TextField,
  type FormErrors,
} from "@cofob/design-system-react";
import { useState, type FormEvent } from "react";
import { formatPrice } from "../config/price";
import { countries } from "./countries";
import { readAddress, validateAddress, type Address } from "./validate";

interface AddressStepProps {
  address: Address;
  onBack: () => void;
  onNext: (address: Address) => void;
}

export function AddressStep({ address, onBack, onNext }: AddressStepProps) {
  const [errors, setErrors] = useState<FormErrors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = readAddress(new FormData(event.currentTarget));
    const found = validateAddress(next);
    setErrors(found);
    if (Object.keys(found).length === 0) onNext(next);
  }

  return (
    <Form className="order-form" noValidate errors={errors} summary="Check the address" onSubmit={submit}>
      <Stack>
        <TextField label="Name" name="name" autoComplete="name" required defaultValue={address.name} />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          hint="For the invoice and the tracking number"
          required
          defaultValue={address.email}
        />
        <Select
          label="Country"
          name="country"
          autoComplete="country"
          defaultValue={address.country}
          options={countries.map(({ code, name, shipping }) => ({
            value: code,
            label: `${name}, shipping ${formatPrice(shipping)}`,
          }))}
        />
        <TextField
          label="Street and number"
          name="street"
          autoComplete="street-address"
          required
          defaultValue={address.street}
        />
        <Grid columns={2} minColumnWidth="9rem" align="start">
          <TextField
            label="Postal code"
            name="postalCode"
            autoComplete="postal-code"
            required
            defaultValue={address.postalCode}
          />
          <TextField
            label="City"
            name="city"
            autoComplete="address-level2"
            required
            defaultValue={address.city}
          />
        </Grid>
        <Inline>
          <Button type="submit">Continue to the review</Button>
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
        </Inline>
      </Stack>
    </Form>
  );
}
