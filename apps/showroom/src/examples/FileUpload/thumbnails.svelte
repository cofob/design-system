<script lang="ts">
  import { FileUpload } from "@cofob/design-system-svelte";

  const image =
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#0ea5e9"/></svg>';
  const logo = new File([image], "logo.svg", { type: "image/svg+xml" });
</script>

<FileUpload label="Images" name="images" accept="image/*" multiple thumbnails defaultFiles={[logo]} />
