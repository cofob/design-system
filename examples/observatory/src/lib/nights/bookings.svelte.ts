import { createContext } from "svelte";
import { PLACES, type Session } from "./nights";

export interface Booking {
  id: string;
  sessionId: string;
  start: number;
  persons: number;
  name: string;
  email: string;
  loans: string[];
  notes: string;
}

const KEY = "stang-fell-bookings";

/** Stands for a server. The bookings are in the storage of the browser. */
export class Bookings {
  items = $state.raw<readonly Booking[]>([]);

  load() {
    try {
      const items: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(items)) this.items = items as Booking[];
    } catch {
      // A private window can have no storage. The bookings then stay until the page closes.
    }
  }

  getFree(session: Session) {
    const own = this.items.filter(({ sessionId }) => sessionId === session.id);
    return PLACES - session.taken - own.reduce((sum, { persons }) => sum + persons, 0);
  }

  async add(booking: Omit<Booking, "id">) {
    await this.send();
    const numbers = this.items.map(({ id }) => Number(id.slice(3)));
    const id = `SF-${Math.max(4120, ...numbers) + 7}`;
    this.save([...this.items, { ...booking, id }]);
    return id;
  }

  async cancel(id: string) {
    await this.send();
    this.save(this.items.filter((booking) => booking.id !== id));
  }

  private async send() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (!navigator.onLine) throw new Error("No connection");
  }

  private save(items: readonly Booking[]) {
    this.items = items;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // See `load`.
    }
  }
}

export const [getBookings, setBookings] = createContext<Bookings>();
