<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `<img src=x onerror=alert(1)> **Hello!**

[This](javascript:alert(1)) is not a link, but [this](https://example.com) is.`;
  const features = { images: false };
</script>

<Markdown {source} html="omit" linkProtocols={["https"]} linkRel="nofollow ugc" {features} />
