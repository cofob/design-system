import { DescriptionList } from "@cofob/design-system-react";

export function DescriptionListNumbersExample() {
  return (
    <DescriptionList
      layout="side-by-side"
      align="end"
      items={[
        { term: "Photos", description: "1,284" },
        { term: "Videos", description: "96" },
        { term: "Free space", description: "12.4 GB" },
      ]}
    />
  );
}
