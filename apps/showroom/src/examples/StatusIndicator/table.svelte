<script lang="ts">
  import { StatusIndicator, Table } from "@cofob/design-system-svelte";

  const services = [
    { name: "Website", tone: "success", status: "Operational" },
    { name: "API", tone: "warning", status: "Slow responses" },
    { name: "Email", tone: "danger", status: "Down" },
  ] as const;
</script>

<Table label="Services" minWidth="0"
  ><thead><tr><th scope="col">Service</th><th scope="col">Status</th></tr></thead><tbody
    >{#each services as service (service.name)}<tr
        ><th scope="row">{service.name}</th><td
          ><StatusIndicator tone={service.tone}>{service.status}</StatusIndicator></td
        ></tr
      >{/each}</tbody
  ></Table
>
