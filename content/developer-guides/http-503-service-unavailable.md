A **503 Service Unavailable** response means the service cannot handle the request right now. The response might come from your application, a reverse proxy or a CDN. A maintenance page, too few healthy backends and an exhausted database connection pool can all produce the same status.

## If you are visiting the site

Wait and retry a normal page load, or check the site's status page. If the response includes a `Retry-After` header, use its delay. A value of `120` means two minutes. The other accepted form is an HTTP date. If a payment or form submission failed, check whether it already went through before submitting again. An error displayed after a write can leave its outcome uncertain.

## Capture one failing request

Run a GET against the failing public URL if it is safe to repeat. Replace the placeholder with an address you are authorized to check.

```sh
curl -sS -D - -o /dev/null --max-time 15 'https://example.org/status'
```

Record the URL, method, UTC time, status, and any request or trace ID in the response. Check for `Retry-After` and cache headers. Use the [Redirect Checker](/tools/redirect-checker/) for public redirect chains. Where safe, choose GET when a HEAD response behaves differently from the browser request. For a private endpoint, diagnose it from your own network and keep credentials out of public tools.

## Match the symptom to the layer

| What you observe | What to check next |
| --- | --- |
| The edge logs show a 503 with no healthy upstream | Check the load balancer's target health, readiness probes and port mapping. See which targets fail and whether the failures started with a rollout. |
| The application logs show the 503 and requests wait on a busy pool | Check queue depth, connection waits and query latency. Restore database or downstream capacity, or reduce optional traffic until the backlog clears. |
| Only the new release returns 503 | Compare routing, readiness and dependencies with a healthy release. Pause the rollout and use your established rollback process if the new release is the cause. |
| A planned maintenance page is still served | Verify that maintenance mode is off at the origin and inspect edge cache headers. Clear a cached error page if your CDN stored one. |

Use the recorded trace ID or timestamp to line up application logs and proxy logs. Response branding and headers can provide hints about the layer, so corroborate them with the logs before changing settings. If each client is limited by a request quota, check whether the response should be `429 Too Many Requests`.

## Restore service and verify the same request

Fix the underlying bottleneck or reroute to a healthy deployment. For planned downtime, return 503 with a reasonable `Retry-After` and make sure clients and caches stop seeing the error after recovery. For automated clients, bound retries and use backoff to avoid piling more requests onto an already busy service.

Repeat the same safe request from the same public path. Confirm the expected response and check that the error rate and latency return to normal. A healthy readiness endpoint alone cannot confirm that a failing user route has recovered.

See the [HTTP Status Codes reference](/tools/http-status-codes/#work) for adjacent codes, [RFC 9110 on 503](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.4) for its semantics and [MDN on Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After) for the header formats.
