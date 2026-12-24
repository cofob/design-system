import { LinkPreview } from "@cofob/design-system-react";

export function LinkPreviewBasicExample() {
  return (
    <LinkPreview
      href="#walks"
      title="Ten short walks"
      description="Routes of one to two hours that start at a station."
      site="walks.example"
    />
  );
}
