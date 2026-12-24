export interface Country {
  code: string;
  name: string;
  shipping: number;
  /** Transport days after the parcel leaves the workshop. */
  days: number;
  postalCode: RegExp;
  example: string;
}

export const countries: Country[] = [
  { code: "NO", name: "Norway", shipping: 9, days: 2, postalCode: /^\d{4}$/, example: "5003" },
  { code: "AT", name: "Austria", shipping: 16, days: 5, postalCode: /^\d{4}$/, example: "1010" },
  { code: "BE", name: "Belgium", shipping: 16, days: 5, postalCode: /^\d{4}$/, example: "1000" },
  { code: "DK", name: "Denmark", shipping: 12, days: 3, postalCode: /^\d{4}$/, example: "1050" },
  { code: "FI", name: "Finland", shipping: 14, days: 4, postalCode: /^\d{5}$/, example: "00100" },
  { code: "FR", name: "France", shipping: 16, days: 5, postalCode: /^\d{5}$/, example: "75001" },
  { code: "DE", name: "Germany", shipping: 14, days: 4, postalCode: /^\d{5}$/, example: "10115" },
  {
    code: "NL",
    name: "Netherlands",
    shipping: 14,
    days: 4,
    postalCode: /^\d{4} ?[a-z]{2}$/i,
    example: "1012 AB",
  },
  { code: "PL", name: "Poland", shipping: 16, days: 6, postalCode: /^\d{2}-\d{3}$/, example: "00-001" },
  { code: "ES", name: "Spain", shipping: 18, days: 7, postalCode: /^\d{5}$/, example: "28001" },
  { code: "SE", name: "Sweden", shipping: 12, days: 3, postalCode: /^\d{3} ?\d{2}$/, example: "111 20" },
  { code: "CH", name: "Switzerland", shipping: 22, days: 5, postalCode: /^\d{4}$/, example: "8001" },
  {
    code: "GB",
    name: "United Kingdom",
    shipping: 22,
    days: 6,
    postalCode: /^[a-z]{1,2}\d[a-z\d]? ?\d[a-z]{2}$/i,
    example: "SW1A 1AA",
  },
];

export function getCountry(code: string) {
  return countries.find((country) => country.code === code) ?? countries[0];
}
