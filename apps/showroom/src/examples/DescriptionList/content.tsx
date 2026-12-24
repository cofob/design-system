import { DescriptionList, Link } from "@cofob/design-system-react";

export function DescriptionListContentExample() {
  return (
    <DescriptionList>
      <div>
        <dt>Maintainers</dt>
        <dd>Alex</dd>
        <dd>Sam</dd>
      </div>
      <div>
        <dt>Repository</dt>
        <dd>
          <Link href="https://github.com/cofob/design-system">cofob/design-system</Link>
        </dd>
      </div>
    </DescriptionList>
  );
}
