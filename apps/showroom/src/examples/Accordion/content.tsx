import { Accordion, Kbd, Link, Text } from "@cofob/design-system-react";

const help = [
  {
    id: "search",
    heading: "Search",
    content: (
      <Text>
        Press <Kbd>/</Kbd> to search.
      </Text>
    ),
  },
  { id: "contact", heading: "Contact", content: <Link href="/contact/">Send a message</Link> },
];

export function AccordionContentExample() {
  return <Accordion items={help} defaultValue={["search"]} />;
}
