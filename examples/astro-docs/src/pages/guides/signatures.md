---
layout: ../../layouts/Docs.astro
---

::since{version="2.2"}

Any person who knows your address can send a request to it. Many senders sign the body with a shared secret. The relay calculates the same HMAC-SHA256 signature and rejects a request if the signatures are different.

## Configure the signature

:::steps

1. Create a secret

   ```sh
   openssl rand -hex 32
   ```

   Enter the same secret on the settings page of the sender.

2. Put the secret in the environment

   ```sh title=".env"
   HOOK_SECRET=3f9a…
   ```

   The relay reads `.env` from the current folder. Do not write the secret to `relay.json`.

3. Name the header

   ```json title="relay.json" {4-5}
   {
     "target": "http://localhost:3000",
     "signature": {
       "header": "X-Signature-256",
       "secretEnv": "HOOK_SECRET"
     }
   }
   ```

4. Restart the relay

   The first line of the log must contain `signature on`.
   :::

## Rejected requests

The relay answers `401` and does not store the request. The log has the reason:

| Reason              | Cause                                                   |
| ------------------- | ------------------------------------------------------- |
| `missing signature` | The request does not have the header.                   |
| `wrong signature`   | The secrets are different, or a proxy changed the body. |

:::note
The relay accepts the signature as hexadecimal text, with or without `sha256=` before it.
:::

## Change the secret

Write two secrets with a comma between them. The relay accepts both:

```sh title=".env"
HOOK_SECRET=new-secret,old-secret
```

Change the secret of the sender, wait for the next webhook, and then remove the old one.
