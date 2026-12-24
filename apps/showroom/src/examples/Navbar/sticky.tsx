import { Card, Navbar, Stack } from "@cofob/design-system-react";

const links = [
  { href: "/news/", label: "News" },
  { href: "/archive/", label: "Archive" },
];
const messages = [
  "Your order left the warehouse.",
  "The meeting moved to Thursday.",
  "The invoice for July is ready.",
  "Two new comments on your photo.",
  "The backup finished at 03:12.",
  "Your library books are due on Friday.",
];

export function NavbarStickyExample() {
  return (
    <div
      role="region"
      aria-label="Messages"
      tabIndex={0}
      style={{ inlineSize: "100%", blockSize: "16rem", overflowY: "auto" }}
    >
      <Navbar sticky surface="translucent" brand="Messages" menuLabel="Messages" links={links} />
      <Stack>
        {messages.map((message) => (
          <Card key={message}>{message}</Card>
        ))}
      </Stack>
    </div>
  );
}
