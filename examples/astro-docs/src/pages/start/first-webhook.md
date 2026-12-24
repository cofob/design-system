---
layout: ../../layouts/Docs.astro
---

You need the [installed command](/) and a service that listens on your computer. The examples use port 3000.

::recording[Start the relay and replay a webhook]{file="first-webhook.cast"}

:::steps

1. Start the relay

   ```sh
   relay start --target http://localhost:3000
   ```

   The relay listens on port 8080. It prints its address and waits.

2. Send a request

   Open a second terminal:

   ```sh
   curl --json '{"event":"order.created"}' http://localhost:8080/orders
   ```

   The relay answers `202 Accepted` immediately. It does not wait for your service.

3. Read the result

   The first terminal shows one line for each webhook:

   ```console
   $ relay start --target http://localhost:3000
   Listening on http://127.0.0.1:8080
   #1  POST /orders  200  38 ms
   ```

4. Send the webhook again

   ```sh
   relay replay 1
   ```

   Your service gets the same method, path, headers, and body.
   :::

Press :kbd[Ctrl+C] to stop the relay. The webhooks stay in `relay.db`.

## Save the options

Write the options to a file, so that you do not repeat them:

```json title="relay.json"
{
  "target": "http://localhost:3000",
  "port": 8080
}
```

`relay start` reads this file from the current folder. The [configuration page](/reference/configuration/) has a form that writes it.

:::tip
Add `relay.db` to `.gitignore`. It contains the bodies of all webhooks.
:::
