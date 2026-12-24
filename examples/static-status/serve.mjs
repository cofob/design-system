// Local preview only: node serve.mjs [directory] [port]
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const [directory = "dist", port = "4173"] = process.argv.slice(2);
const types = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

createServer(async (request, response) => {
  let path;
  try {
    path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }
  if (path.endsWith("/")) path += "index.html";
  const send = async (status, file) => {
    const body = await readFile(join(directory, file));
    response
      .writeHead(status, { "content-type": types[extname(file)] ?? "application/octet-stream" })
      .end(body);
  };
  await send(200, path)
    .catch(() => send(404, "404.html"))
    .catch(() => response.writeHead(404).end("Not found"));
}).listen(Number(port), "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
