import type { Hour, Service } from "../types";

/** Adds the hours of all services. All services have the same hours. */
export function sumHours(services: readonly Service[]): Hour[] {
  const [first] = services;
  if (!first) return [];
  return first.hours.map(({ time }, index) => {
    let requests = 0;
    let errors = 0;
    for (const { hours } of services) {
      requests += hours[index]?.requests ?? 0;
      errors += hours[index]?.errors ?? 0;
    }
    return { time, requests, errors };
  });
}

export const errorRate = ({ requests, errors }: Pick<Hour, "requests" | "errors">) =>
  requests ? errors / requests : 0;

export function total(hours: readonly Hour[]) {
  const requests = hours.reduce((sum, hour) => sum + hour.requests, 0);
  const errors = hours.reduce((sum, hour) => sum + hour.errors, 0);
  return { requests, errors, errorRate: errorRate({ requests, errors }) };
}

export const requestsPerDay = (service: Service) => total(service.hours.slice(-24)).requests;
