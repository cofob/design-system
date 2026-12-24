<script lang="ts">
  import { Navbar } from "@cofob/design-system-svelte";

  const links = [
    { href: "/today/", label: "Today" },
    { href: "/week/", label: "Week" },
  ];
</script>

<Navbar brand="Calendar" menuLabel="Calendar" {links} open />
