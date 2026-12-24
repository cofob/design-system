---
layout: ../../layouts/Docs.astro
---

The relay has two parts. One part accepts requests and writes them to a file. The other part reads the file and sends the requests to your service.

::diagram[A webhook goes from the sender through the relay to the target]{name="flow"}

## Accept

1. The relay reads the request, up to 5 MB.
2. If a [signature](/guides/signatures/) is configured, it compares the signature.
3. It writes the method, path, headers, and body to `relay.db`.
4. It answers `202 Accepted`.

The sender gets the answer before your service sees the webhook. A slow service or a restart of your service is not an error for the sender.

## Deliver

The relay sends webhooks in the order in which they came. It sends up to 10 at the same time. Each webhook has one of three states:

| State       | Meaning                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| `delivered` | The target answered with a status from 200 to 299.                         |
| `waiting`   | The last attempt failed, and the relay will [try again](/guides/retries/). |
| `failed`    | All attempts failed. Only `relay replay` sends it again.                   |

:::note[The order can change]
A webhook that waits for a retry does not stop the webhooks after it. If the order is important, compare a time or a version in the body.
:::

## Headers

The relay keeps all headers of the sender except `Host` and `Connection`. It adds three headers:

| Header            | Example      |
| ----------------- | ------------ |
| `Relay-Id`        | `42`         |
| `Relay-Attempt`   | `1`          |
| `X-Forwarded-For` | `192.0.2.14` |

`Relay-Id` is the same for each attempt. Store it in your service to find a webhook that you have already processed.
