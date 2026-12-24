<script lang="ts">
  import { Captcha } from "@cofob/design-system-svelte";

  const labels = {
    idle: "Ich bin ein Mensch",
    verifying: "Wird geprüft",
    success: "Geprüft",
    error: "Prüfung fehlgeschlagen",
  };
</script>

<Captcha {labels} lang="de" />
