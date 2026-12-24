import { Inline, Link, Tooltip } from "@cofob/design-system-react";

export function TooltipDelayExample() {
  return (
    <Inline>
      <Tooltip content="Opens at once" delay={0}>
        <Link href="/status/">Status</Link>
      </Tooltip>
      <Tooltip content="Opens after 2 seconds" delay={2000}>
        <Link href="/changelog/">Changelog</Link>
      </Tooltip>
    </Inline>
  );
}
