import type { Person } from "../types";

export const ME = "me";

const list: Person[] = [
  { id: ME, name: "Robin Vale", username: "robin", phone: "+00 555 0100", about: "", online: true },
  {
    id: "ada",
    name: "Ada Reyes",
    username: "ada",
    phone: "+00 555 0112",
    about: "Maps, trails, and tea.",
    online: true,
  },
  {
    id: "tomas",
    name: "Tomas Lind",
    username: "tomas",
    phone: "+00 555 0127",
    about: "Carpenter. I answer in the evening.",
    online: false,
    lastSeen: 25,
  },
  {
    id: "mei",
    name: "Mei Okafor",
    username: "mei",
    phone: "+00 555 0134",
    about: "Frontend developer.",
    online: true,
  },
  {
    id: "jonas",
    name: "Jonas Weir",
    username: "jonas",
    phone: "+00 555 0148",
    about: "Away until Monday.",
    online: false,
    lastSeen: 1500,
  },
  {
    id: "priya",
    name: "Priya Sand",
    username: "priya",
    phone: "+00 555 0153",
    about: "Designer.",
    online: true,
  },
  {
    id: "leo",
    name: "Leo Marsh",
    username: "leo",
    phone: "+00 555 0166",
    about: "",
    online: false,
    lastSeen: 190,
  },
  {
    id: "nora",
    name: "Nora Quist",
    username: "nora",
    phone: "+00 555 0171",
    about: "Reads two books at the same time.",
    online: false,
    lastSeen: 4400,
  },
  {
    id: "sam",
    name: "Sam Oduya",
    username: "sam",
    phone: "+00 555 0189",
    about: "Backend developer.",
    online: true,
  },
];

export const people: Readonly<Record<string, Person>> = Object.fromEntries(
  list.map((person) => [person.id, person]),
);
export const contacts = list.filter(({ id }) => id !== ME);
export const personName = (id: string) => people[id]?.name ?? "Deleted account";
export const firstName = (id: string) => (id === ME ? "You" : personName(id).split(" ")[0]!);
export const findUsername = (username: string) => list.find((person) => person.username === username);
