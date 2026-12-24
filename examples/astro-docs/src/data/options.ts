export interface Option {
  /** Key in relay.json. A dot separates the levels. */
  name: string;
  type: string;
  initial: string;
  description: string;
  since?: string;
}

/** Options of relay.json for the table and the search. */
export const options: Option[] = [
  {
    name: "target",
    type: "URL",
    initial: "none",
    description: "Address that receives the webhooks. Required.",
  },
  { name: "host", type: "string", initial: "127.0.0.1", description: "Address on which the relay listens." },
  { name: "port", type: "number", initial: "8080", description: "Port for webhooks, from 1 to 65535." },
  {
    name: "timeout",
    type: "number",
    initial: "10",
    description: "Seconds to wait for a response of the target.",
  },
  {
    name: "retries.count",
    type: "number",
    initial: "3",
    description: "Attempts after the first failed request, from 0 to 10.",
  },
  {
    name: "retries.delay",
    type: "number",
    initial: "1",
    description: "Seconds before the first retry. Each next delay is two times longer.",
  },
  {
    name: "routes",
    type: "array",
    initial: "[]",
    description: "Other targets for some webhooks. The first route that matches is used.",
    since: "2.1",
  },
  {
    name: "routes[].path",
    type: "string",
    initial: "none",
    description: "Path that must match. A star at the end matches any text.",
    since: "2.1",
  },
  {
    name: "routes[].header",
    type: "object",
    initial: "none",
    description: "Name and value of a header that must match.",
    since: "2.3",
  },
  {
    name: "routes[].target",
    type: "URL",
    initial: "none",
    description: "Address for the webhooks of this route.",
    since: "2.1",
  },
  {
    name: "signature.header",
    type: "string",
    initial: "none",
    description: "Header that contains the signature.",
    since: "2.2",
  },
  {
    name: "signature.secretEnv",
    type: "string",
    initial: "none",
    description: "Environment variable that contains the secret.",
    since: "2.2",
  },
  { name: "store.path", type: "string", initial: "relay.db", description: "SQLite file for the webhooks." },
  {
    name: "store.days",
    type: "number",
    initial: "30",
    description: "Days to keep a webhook. 0 keeps all webhooks.",
  },
  { name: "log.level", type: "string", initial: "info", description: "debug, info, warn, or error." },
  { name: "log.format", type: "string", initial: "text", description: "text or json.", since: "2.3" },
  {
    name: "api.port",
    type: "number",
    initial: "8081",
    description: "Port of the HTTP API. 0 turns the API off.",
  },
];
