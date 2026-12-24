<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `See [Theming](wiki:Theming), the [source](https://github.com/cofob/design-system), or the [channel](irc://irc.example/design).`;
  const transformLinkUrl = (url: string) => url.replace(/^wiki:/, "/wiki/");
</script>

<Markdown {source} {transformLinkUrl} linkProtocols={["https", "irc"]} externalLinks="new-tab" />
