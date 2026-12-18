A report that a JWT is "expired but not expired" usually compares two different clocks, units or acceptance rules. I start with a fixed timestamp experiment and record the verifier's UTC time. Looking only at the token's remaining lifetime in a browser can miss a server clock difference or a not-before claim that has not yet become active.

## Put all time values on one scale

JWT NumericDate values use seconds since the Unix epoch. JavaScript Date accepts milliseconds. Multiplying by 1000 is appropriate when displaying a numeric exp as a Date, but the token claim itself remains seconds. I keep that distinction visible in the test settings.

```js
const exp = 2000000000;
new Date(exp * 1000).toISOString();
// "2033-05-18T03:33:20.000Z"
```

The local verifier's `now` setting also uses integer Unix seconds. When it is omitted, the current device time is used. Public samples deliberately set a fixed now value so that the same test can be repeated later. The output displays the validation clock in UTC.

## Cross the expiration boundary deliberately

The signed sample contains exp equal to `2000000000`. At `now: 2000000001` with zero clock tolerance, the verifier rejects it. With the same token, issuer, audience and secret, a five-second tolerance accepts that near-boundary case. The automated suite checks both outcomes.

That experiment explains what leeway changes: it changes the acceptance window around a time claim. It does not refresh a session or issue a replacement token. A very large tolerance can keep a genuinely expired credential acceptable for longer than the application intends, so a production value should follow a documented clock policy.

## Check nbf separately from exp

The sample also contains nbf equal to `1700000000`. Set now to `1699999999` and leave tolerance at zero. It fails before its allowed start time, even though exp is far in the future. This reproduces an `nbf token not active` failure without changing expiration.

For a real report I compare nbf, exp and the validator's current UTC time together. Iat records issuance time; it is not a universal instruction to expire a token after an arbitrary interval. Some applications impose a maximum age from iat, while others follow a different contract. Those rules must be explicit in the validator policy.

## Compare the server that actually rejects the request

A browser's clock, a developer laptop and an API instance can disagree. Record the server's timestamp at the failing request, then compare it with a trusted time source and other instances. A token that fails on only one machine may indicate a host or container timing problem, but that observation still needs measurement.

I use the workbench for a controlled reproduction, then return to the service's own logs and verification library. A successful browser test at a manually chosen time says nothing about the server's actual clock. The displayed setting is part of the evidence and should accompany any screenshot.

## Handle renewal through the intended flow

If the token is genuinely expired, obtain a new token through the application's supported refresh or authentication flow. Editing exp in the signed token invalidates the signature. If it is too early for nbf, investigate why issuance and validation clocks or scheduling differ.

After the fix, retain tests immediately before and after both boundaries. Also keep wrong-audience and wrong-signature cases, since a time adjustment should not weaken those checks. This gives the phrase `jwt clock skew` a precise, testable meaning instead of treating every 401 as an expiration problem.

[RFC 7519 NumericDate and time claims](https://www.rfc-editor.org/rfc/rfc7519.html) · [MDN Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date)
