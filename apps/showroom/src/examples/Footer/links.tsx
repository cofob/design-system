import { Footer, Inline, Link } from "@cofob/design-system-react";

export function FooterLinksExample() {
  return (
    <Footer
      brand="Field notes"
      legal={
        <Inline>
          © 2026 Field notes
          <Link href="/privacy/">Privacy</Link>
          <Link href="/terms/">Terms</Link>
        </Inline>
      }
    />
  );
}
