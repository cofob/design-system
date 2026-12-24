<script lang="ts">
  import { Prose } from "@cofob/design-system-svelte";
</script>

<Prose>
  <ol>
    <li>
      Prepare the server.
      <ul>
        <li>Install the updates.</li>
        <li>Open port <code>443</code>.</li>
      </ul>
    </li>
    <li>Start the service.</li>
  </ol>
  <ul>
    <li><label><input type="checkbox" checked disabled /> Write the draft</label></li>
    <li><label><input type="checkbox" disabled /> Check the links</label></li>
  </ul>
  <dl>
    <dt>Relay</dt>
    <dd>A server that forwards the traffic.</dd>
    <dt>Client</dt>
    <dd>A program that connects to a relay.</dd>
  </dl>
</Prose>
