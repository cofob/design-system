import { DescriptionList } from "@cofob/design-system-react";

const details = [
  { term: "Upload size", description: "5 MB" },
  { term: "Formats", description: "PNG, JPEG, WebP" },
];

export function DescriptionListSideBySideExample() {
  return <DescriptionList items={details} layout="side-by-side" termWidth="8rem" />;
}
