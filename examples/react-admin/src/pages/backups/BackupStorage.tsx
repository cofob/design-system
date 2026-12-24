import { DescriptionList, Meter, Stack } from "@cofob/design-system-react";
import { Bytes, Num, useFormat } from "../../components/format";
import { Panel } from "../../components/Panel";
import { backupKinds, type Backup } from "../../types";

const COUNT = 10;

const sizeOf = (backups: readonly Backup[]) => backups.reduce((sum, { size }) => sum + size, 0);

export function BackupStorage({ backups }: { backups: readonly Backup[] }) {
  const format = useFormat();
  const services = [...new Set(backups.map(({ serviceId }) => serviceId))]
    .map((id) => ({ id, size: sizeOf(backups.filter(({ serviceId }) => serviceId === id)) }))
    .sort((a, b) => b.size - a.size)
    .slice(0, COUNT);

  return (
    <>
      <Panel title="Largest services">
        <Stack gap="sm">
          {services.map(({ id, size }) => (
            <Meter key={id} label={id} value={size} max={services[0]!.size} valueLabel={format.bytes(size)} />
          ))}
        </Stack>
      </Panel>
      <Panel title="Kinds">
        <DescriptionList
          layout="side-by-side"
          divided
          termWidth="8rem"
          items={backupKinds.map((kind) => {
            const items = backups.filter((backup) => backup.kind === kind);
            return {
              term: kind,
              description: (
                <>
                  <Num value={items.length} />, <Bytes value={sizeOf(items)} />
                </>
              ),
            };
          })}
        />
      </Panel>
    </>
  );
}
