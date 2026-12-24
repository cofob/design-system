import { Grid, SearchField, Select } from "@cofob/design-system-react";
import { regions, serviceTypes, statuses } from "../../types";

type Query = Readonly<Record<string, string | undefined>>;

interface ServiceFiltersProps {
  query: Query;
  onChange: (changes: Query) => void;
}

const selects = [
  { name: "status", label: "Status", all: "All statuses", values: statuses },
  { name: "type", label: "Type", all: "All types", values: serviceTypes },
  { name: "region", label: "Region", all: "All regions", values: regions },
];

export function ServiceFilters({ query, onChange }: ServiceFiltersProps) {
  return (
    <Grid columns={4} minColumnWidth="10rem" gap="sm" className="cf-screen-only">
      <SearchField label="Search" name="q" value={query.q ?? ""} onValueChange={(q) => onChange({ q })} />
      {selects.map(({ name, label, all, values }) => (
        <Select
          key={name}
          label={label}
          name={name}
          value={query[name] ?? ""}
          onChange={(event) => onChange({ [name]: event.target.value })}
          options={[{ value: "", label: all }, ...values.map((value) => ({ value, label: value }))]}
        />
      ))}
    </Grid>
  );
}
