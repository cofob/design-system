import { hash } from "../map/random";
import { addDays } from "../sky/time";

/** The forecast ends after this number of days. */
export const FORECAST_DAYS = 8;

export interface Forecast {
  /** Clouds in percent. */
  clouds: number;
  /** Degrees Celsius at 21:00. */
  temperature: number;
  /** Kilometers in one hour. */
  wind: number;
}

/** Stands for a request to a weather service. Without a connection it fails. */
export async function loadForecast(today: string): Promise<Record<string, Forecast>> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (!navigator.onLine) throw new Error("No connection");
  const month = Number(today.slice(5, 7));
  const average = 7 - 6 * Math.cos(((month - 1) / 12) * 2 * Math.PI);
  return Object.fromEntries(
    Array.from({ length: FORECAST_DAYS }, (_, day) => {
      const date = addDays(today, day);
      return [
        date,
        {
          clouds: Math.round(hash(`clouds ${date}`) * 20) * 5,
          temperature: Math.round(average - 5 + hash(`temperature ${date}`) * 7),
          wind: Math.round(6 + hash(`wind ${date}`) * 24),
        },
      ];
    }),
  );
}

export function describeSky({ clouds }: Forecast) {
  if (clouds <= 25) return { tone: "success", label: "Clear" } as const;
  if (clouds <= 65) return { tone: "warning", label: "Some clouds" } as const;
  return { tone: "danger", label: "Cloudy" } as const;
}
