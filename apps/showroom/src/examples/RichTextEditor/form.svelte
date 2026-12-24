<script lang="ts">
  import { Button, Inline, Stack } from "@cofob/design-system-svelte";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  let error = $state("");
  let status = $state("");

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget as HTMLFormElement).get("report"));
    error = value.length < 20 ? "The report is too short." : "";
    status = value.length < 20 ? "" : `Sent ${value.length} characters`;
  }
</script>

<form onsubmit={submit}>
  <Stack>
    <RichTextEditor
      id="report"
      name="report"
      label="Report"
      description="Describe the problem in at least 20 characters."
      {error}
      maxlength={500}
      required
      onValueChange={() => (error = "")}
    />
    <Inline>
      <Button type="submit">Send</Button>
      <Button type="reset" variant="secondary">Reset</Button>
    </Inline>
    <p role="status">{status}</p>
  </Stack>
</form>
