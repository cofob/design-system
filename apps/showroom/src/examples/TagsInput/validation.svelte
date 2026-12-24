<script lang="ts">
  import { TagsInput } from "@cofob/design-system-svelte";

  const checkEmail = (value: string) =>
    value.includes("@") ? undefined : `${value} is not an email address.`;
</script>

<TagsInput label="Invite people" validate={checkEmail} inputmode="email" />
