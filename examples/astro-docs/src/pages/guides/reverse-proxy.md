---
layout: ../../layouts/Docs.astro
---

Most senders accept only HTTPS addresses. The relay has no TLS, so put a reverse proxy before it. The proxy also hides the port of the HTTP API.

::diagram[Only the proxy is open to the internet]{name="proxy"}

## Configure the proxy

:::files

```nginx title="nginx.conf" {6-8}
server {
  listen 443 ssl;
  server_name hooks.example.com;

  location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header X-Forwarded-For $remote_addr;
    client_max_body_size 5m;
  }
}
```

```txt title="Caddyfile" {2}
hooks.example.com {
  reverse_proxy 127.0.0.1:8080
}
```

:::

Caddy gets a certificate itself. For nginx, add `ssl_certificate` and `ssl_certificate_key`.

## Test the address

```console
$ curl -i --json '{"event":"test"}' https://hooks.example.com
HTTP/2 202
content-type: application/json

{"id":7}
```

If the status is 502, the proxy does not reach the relay. See [Troubleshooting](/help/troubleshooting/#the-proxy-returns-502).

:::danger[Do not publish port 8081]
The HTTP API has no password. Any person who can reach it can read all webhooks.
:::
