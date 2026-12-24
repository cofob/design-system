import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `![Smiling fox](ph-silver/084.647a049ccbc2.webp "Fox")

![Blue rectangle](<data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80'%3E%3Crect width='160' height='80' fill='%230ea5e9'/%3E%3C/svg%3E>)`;
const transformImageUrl = (url: string) => (url.startsWith("data:") ? url : `https://sticks.cfb.wtf/${url}`);

export function MarkdownImagesExample() {
  return (
    <Markdown
      source={source}
      transformImageUrl={transformImageUrl}
      imageProtocols={["https", "data"]}
      imageLoading="eager"
    />
  );
}
