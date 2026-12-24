<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";
</script>

<RichTextEditor
  id="contacts"
  name="contacts"
  label="Contacts"
  defaultValue="[Chat](irc://irc.example.com/help)"
  linkProtocols={["https", "irc"]}
/>
