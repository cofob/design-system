import type { Channel, Person } from "$lib/types";

/** ID of the person who uses the application. */
export const YOU = "you";

export const samplePeople: Person[] = [
  { id: YOU, name: "Alex Morgan", role: "Coordination", presence: "online" },
  { id: "mira", name: "Mira Holt", role: "Electronics", presence: "online" },
  { id: "jonas", name: "Jonas Adler", role: "Firmware", presence: "online" },
  { id: "priya", name: "Priya Nair", role: "Website", presence: "away" },
  { id: "tomas", name: "Tomas Rey", role: "Field tests", presence: "offline" },
  { id: "lena", name: "Lena Brandt", role: "Case", presence: "online" },
];

export const channels: Channel[] = [
  { id: "general", topic: "Plans and dates", owner: "mira" },
  { id: "hardware", topic: "Board, sensors, and case", owner: "lena" },
  { id: "firmware", topic: "Code on the station", owner: "jonas" },
  { id: "website", topic: "Page with the measurements", owner: "priya" },
  { id: "field-tests", topic: "Stations at the river", owner: "tomas" },
];
