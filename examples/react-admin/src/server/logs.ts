import type { LogLevel, LogLine, Service } from "../types";
import { createRandom } from "./random";

const INTERVAL = 1100;

function createLine(service: Service, id: number): LogLine {
  const random = createRandom(id * 7 + service.id.length * 131);
  random.next();
  const value = random.next();
  const level: LogLevel = value < 0.2 ? "debug" : value < 0.88 ? "info" : value < 0.96 ? "warn" : "error";
  const path = random.pick(["/", "/login", "/api/items", "/api/items/4812", "/api/search?q=lamp", "/export"]);
  const messages: Record<LogLevel, string[]> = {
    debug: [`cache hit key=${random.hex(8)}`, "pool: 4 of 20 connections in use"],
    info: [
      `GET ${path} 200 ${random.integer(4, 240)} ms`,
      `POST ${path} 201 ${random.integer(20, 400)} ms`,
      `job ${random.hex(6)} finished in ${random.integer(1, 40)} s`,
    ],
    warn: [
      `GET ${path} took ${random.integer(1100, 4800)} ms`,
      "retry 1 of 2: upstream closed the connection",
    ],
    error: [
      `GET ${path} 500: connection to db.internal timed out`,
      `job ${random.hex(6)} failed: out of memory`,
    ],
  };
  return { id, time: id * INTERVAL, level, text: random.pick(messages[level]) };
}

/** Returns the lines after `after`, or the last 120 lines. A line depends only on its number. */
export function readLog(service: Service, after: number | undefined): LogLine[] {
  if (service.status !== "running") return [];
  const last = Math.floor(Date.now() / INTERVAL);
  const first = Math.max(after === undefined ? 0 : after + 1, last - 119);
  return Array.from({ length: last - first + 1 }, (_, index) => createLine(service, first + index));
}
