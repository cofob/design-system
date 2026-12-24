import { Meter, Stack } from "@cofob/design-system-react";
import { MEMORY_LIMIT } from "../../api";
import { useFormat } from "../../components/format";
import { Loaded } from "../../components/Loaded";
import { load, useResource } from "../../store/store";

const STORAGE_LIMIT = 200_000_000_000;
const SERVICE_LIMIT = 60;
const MEMBER_LIMIT = 15;

export function Quotas() {
  const format = useFormat();
  const services = useResource("services");
  const members = useResource("members");
  const backups = useResource("backups");
  const meter = (label: string, value: number, max: number, text: (value: number) => string) => (
    <Meter
      label={label}
      value={value}
      max={max}
      low={max * 0.8}
      high={max * 0.95}
      optimum={0}
      showValue
      valueLabel={`${text(value)} of ${text(max)}`}
    />
  );

  return (
    <Stack>
      <Loaded name="services" resource={services} onRetry={() => void load("services")}>
        {(data) => (
          <>
            {meter("Services", data.length, SERVICE_LIMIT, format.number)}
            {meter(
              "Memory",
              data.reduce((sum, { instances, memory }) => sum + instances * memory, 0),
              MEMORY_LIMIT,
              format.memory,
            )}
          </>
        )}
      </Loaded>
      <Loaded name="backups" resource={backups} onRetry={() => void load("backups")}>
        {(data) =>
          meter(
            "Backups",
            data.reduce((sum, { size }) => sum + size, 0),
            STORAGE_LIMIT,
            format.bytes,
          )
        }
      </Loaded>
      <Loaded name="members" resource={members} onRetry={() => void load("members")}>
        {(data) => meter("Members", data.length, MEMBER_LIMIT, format.number)}
      </Loaded>
    </Stack>
  );
}
