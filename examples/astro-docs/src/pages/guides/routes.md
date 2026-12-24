---
layout: ../../layouts/Docs.astro
---

::since{version="2.1"}

One relay can serve many services. A route has a condition and a target. The relay uses the first route that matches, and `target` if no route matches.

## Match a path

```json title="relay.json" {4-5}
{
  "target": "http://localhost:3000",
  "routes": [
    { "path": "/orders", "target": "http://localhost:4000/hooks" },
    { "path": "/mail/*", "target": "http://localhost:4100" }
  ]
}
```

| Request         | Target                               |
| --------------- | ------------------------------------ |
| `/orders`       | `http://localhost:4000/hooks`        |
| `/mail/bounced` | `http://localhost:4100/mail/bounced` |
| `/payments`     | `http://localhost:3000/payments`     |

If the target of a route has a path, the relay uses this path. If it has no path, the relay keeps the path of the request.

## Match a header

::since{version="2.3"}

Some senders use one address for all events and write the name of the event to a header:

```json title="relay.json" {4-5}
{
  "routes": [
    {
      "header": { "name": "X-Event", "value": "push" },
      "target": "http://localhost:4200"
    }
  ],
  "target": "http://localhost:3000"
}
```

A route can have `path` and `header`. Then both must match.

## Test the routes

`relay check` prints the target of a request and sends nothing:

```console
$ relay check --path /mail/bounced
relay.json is valid
/mail/bounced -> http://localhost:4100/mail/bounced (route 2)
```
