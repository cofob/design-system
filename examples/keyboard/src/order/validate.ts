import type { FormErrors } from "@cofob/design-system-react";
import { getCountry } from "./countries";

export interface Address {
  name: string;
  email: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
}

export const emptyAddress: Address = {
  name: "",
  email: "",
  street: "",
  postalCode: "",
  city: "",
  country: "NO",
};

export function readAddress(data: FormData): Address {
  const read = (name: keyof Address) => String(data.get(name) ?? "").trim();
  return {
    name: read("name"),
    email: read("email"),
    street: read("street"),
    postalCode: read("postalCode"),
    city: read("city"),
    country: read("country"),
  };
}

export function validateAddress(address: Address): FormErrors {
  const errors: Record<string, string> = {};
  const country = getCountry(address.country);
  if (!address.name) errors.name = "Enter the name of the person who gets the parcel.";
  if (!/^\S+@\S+\.\S+$/.test(address.email))
    errors.email = "Enter an email address, for example ada@example.com.";
  if (!/\d/.test(address.street)) errors.street = "Enter the street and the house number.";
  if (!country.postalCode.test(address.postalCode))
    errors.postalCode = `Enter a postal code of ${country.name}, for example ${country.example}.`;
  if (!address.city) errors.city = "Enter the city.";
  return errors;
}
