import { Laptop, Monitor, Smartphone } from "lucide-react";
import { Listbox } from "@cofob/design-system-react";

export function ListboxDetailsExample() {
  return (
    <Listbox
      label="Device"
      defaultValue={["laptop"]}
      items={[
        {
          id: "laptop",
          label: "Laptop",
          description: "Last backup today",
          leading: <Laptop />,
          trailing: "212 GB",
        },
        {
          id: "desktop",
          label: "Desktop",
          description: "Last backup on Monday",
          leading: <Monitor />,
          trailing: "1.4 TB",
        },
        { id: "phone", label: "Phone", description: "No backup", leading: <Smartphone />, trailing: "0 GB" },
      ]}
    />
  );
}
