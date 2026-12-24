import { DropdownMenu, IconButton } from "@cofob/design-system-react";
import { Ellipsis } from "lucide-react";
import { href, navigate, useSegments } from "../router";
import { createBackup } from "../store/backups";
import { startDeployment } from "../store/deployments";
import { runSafely } from "../store/runSafely";
import { deleteServices, restartServices, setServicesRunning } from "../store/services";
import type { Service } from "../types";

interface ServiceMenuProps {
  service: Service;
  size?: "sm" | "md";
}

/** Actions for one service, in the table and on its page. */
export function ServiceMenu({ service: { id, status }, size = "sm" }: ServiceMenuProps) {
  const onServicePage = useSegments().length > 1;
  const running = status === "running";
  const actions: Record<string, () => void> = {
    deploy: () => runSafely(`${id} is not deploying`, () => startDeployment(id)),
    restart: () => restartServices([id]),
    toggle: () => void setServicesRunning([id], !running),
    backup: () => createBackup(id),
    delete: () => {
      if (onServicePage) navigate("/services");
      void deleteServices([id]);
    },
  };

  return (
    <DropdownMenu
      aria-label={`Actions for ${id}`}
      trigger={<IconButton label={`Actions for ${id}`} icon={Ellipsis} size={size} variant="ghost" />}
      items={[
        {
          id: "pages",
          items: [
            { id: "logs", label: "Logs", href: href(`/services/${id}/logs`) },
            { id: "variables", label: "Variables", href: href(`/services/${id}/variables`) },
          ],
        },
        {
          id: "actions",
          items: [
            { id: "deploy", label: "Deploy" },
            { id: "restart", label: "Restart", disabled: !running },
            { id: "toggle", label: running ? "Stop" : "Start" },
            { id: "backup", label: "Back up now" },
          ],
        },
        { id: "danger", items: [{ id: "delete", label: "Delete", destructive: true }] },
      ]}
      onSelect={(item) => actions[item.id]?.()}
    />
  );
}
