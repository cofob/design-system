import { Button, IconButton, Inline, Link, Progress, Text } from "@cofob/design-system-react";
import { Trash2 } from "lucide-react";
import { Ago, Bytes, useFormat } from "../../components/format";
import { href } from "../../router";
import { deleteBackup } from "../../store/backups";
import type { Backup } from "../../types";

interface BackupRowProps {
  backup: Backup;
  serviceExists: boolean;
  onRestore: () => void;
}

export function BackupRow({ backup, serviceExists, onRestore }: BackupRowProps) {
  const format = useFormat();
  const { serviceId, createdAt, kind, size, restore } = backup;
  const name = `${serviceId}, ${format.dateTime(createdAt)}`;

  return (
    <tr>
      <th scope="row">
        {serviceExists ? <Link href={href(`/services/${serviceId}`)}>{serviceId}</Link> : serviceId}
        {!serviceExists && (
          <Text size="sm" tone="muted">
            deleted
          </Text>
        )}
      </th>
      <td>
        <Ago value={createdAt} />
      </td>
      <td>{kind}</td>
      <td data-numeric>
        <Bytes value={size} />
      </td>
      <td data-controls>
        {restore ? (
          <Progress value={restore.progress} label={`Restoring ${restore.targetId}`} showValue />
        ) : (
          <Inline gap="sm" wrap={false}>
            <Button size="sm" variant="secondary" aria-label={`Restore ${name}`} onClick={onRestore}>
              Restore
            </Button>
            <IconButton
              label={`Delete ${name}`}
              icon={Trash2}
              size="sm"
              variant="ghost"
              onClick={() => void deleteBackup(backup)}
            />
          </Inline>
        )}
      </td>
    </tr>
  );
}
