import { saveOrder, type Order } from "./orderStore";

/** Stands for the request to a server. */
export async function sendOrder(order: Omit<Order, "number">): Promise<Order> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (!navigator.onLine) throw new Error("There is no internet connection.");
  const number = `SK-${String(Date.parse(order.date) % 100_000).padStart(5, "0")}`;
  const sent = { ...order, number };
  saveOrder(sent);
  return sent;
}
