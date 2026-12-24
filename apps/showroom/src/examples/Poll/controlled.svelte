<script lang="ts">
  import { Poll, Stack, Text } from "@cofob/design-system-svelte";

  let value = $state.raw<readonly string[]>([]);
</script>

<Stack gap="sm">
  <Poll
    lang="de"
    question="Tee oder Kaffee?"
    options={[
      { id: "tee", label: "Tee", votes: 2 },
      { id: "kaffee", label: "Kaffee", votes: 5 },
    ]}
    {value}
    onValueChange={(next) => (value = next)}
    labels={{
      vote: "Abstimmen",
      change: "Stimme ändern",
      closed: "Beendet",
      votes: (count) => `Stimmen: ${count}`,
    }}
  />
  <Text role="status">Vote: {value.join(", ") || "none"}</Text>
</Stack>
