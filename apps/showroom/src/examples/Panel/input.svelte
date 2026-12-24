<script lang="ts">
  import { Panel, TextField } from "@cofob/design-system-svelte";
</script>

<div style="block-size: 12rem">
  <Panel title="Console" headingLevel={3}>
    <div role="log" aria-label="Console output">
      <p>Server started on port 4321.</p>
      <p>GET /index.html 200</p>
      <p>GET /styles.css 200</p>
      <p>GET /photo.webp 404</p>
    </div>
    {#snippet footer()}<TextField aria-label="Command" placeholder="Command" size="sm" />{/snippet}
  </Panel>
</div>
