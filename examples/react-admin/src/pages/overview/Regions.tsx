import { Meter, Stack } from "@cofob/design-system-react";
import { useFormat } from "../../components/format";
import { requestsPerDay } from "../../components/traffic";
import { regions, type Service } from "../../types";

export function Regions({ services }: { services: readonly Service[] }) {
  const format = useFormat();
  const all = services.reduce((sum, service) => sum + requestsPerDay(service), 0);
  return (
    <Stack>
      {regions.map((region) => {
        const requests = services
          .filter((service) => service.region === region)
          .reduce((sum, service) => sum + requestsPerDay(service), 0);
        return (
          <Meter
            key={region}
            label={region}
            value={requests}
            max={all || 1}
            valueLabel={format.number(requests)}
          />
        );
      })}
    </Stack>
  );
}
