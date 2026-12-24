import * as server from "./server/server";
import { ApiError } from "./server/errors";

export { ApiError, errorMessage } from "./server/errors";
export { MEMORY_LIMIT } from "./server/server";
export { currentMemberId } from "./server/seed";

const network = { delay: 400, failing: false };

/** The account page changes the network that the demo simulates. */
export function configureNetwork(changes: Partial<typeof network>) {
  Object.assign(network, changes);
}

export const wait = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds));

async function request<Value>(handler: () => Value): Promise<Value> {
  await wait(network.delay);
  if (network.failing) throw new ApiError("The server returned 503.");
  // Copies, because the server and the browser do not share objects.
  return structuredClone(handler());
}

type Server = typeof server;
type Endpoint = {
  [Name in keyof Server]: Server[Name] extends (...args: never[]) => unknown ? Name : never;
}[keyof Server];
type Api = {
  [Name in Endpoint]: Server[Name] extends (...args: infer Args) => infer Value
    ? (...args: Args) => Promise<Value>
    : never;
};

/** Every function of the server as a request. Replace it with calls to your API. */
export const api = Object.fromEntries(
  Object.entries(server)
    .filter(([, handler]) => typeof handler === "function")
    .map(([name, handler]) => [
      name,
      (...args: unknown[]) =>
        request(() => (handler as (...args: unknown[]) => unknown)(...structuredClone(args))),
    ]),
) as unknown as Api;

/** Uploads a file in parts and reports the percentage. */
export async function uploadBackup(serviceId: string, file: File, onProgress: (progress: number) => void) {
  for (let progress = 0; progress < 100; progress += 10) {
    await wait(120);
    if (network.failing && progress >= 40) throw new ApiError("The connection was lost at 40%.");
    onProgress(progress);
  }
  return api.createBackup(serviceId, "imported", file.size);
}
