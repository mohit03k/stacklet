
## Forgot password

`POST /user/forgot-password` accepts `{ "channel": "email", "contact": "your@email.com" }`.
`POST /user/reset-password` accepts the same fields plus `code` (six digits) and `password` (12–72 characters).
Both routes are public because users recovering accounts cannot log in first. Use `phone` and an existing registered international phone number for SMS.

Reset challenges have a separate purpose from contact verification. Only one request per account per UTC calendar day is allowed, across email and phone. Failed delivery still uses that request. Codes expire after five minutes and allow five attempts. A reset increments the user's token version, invalidating existing login tokens. The frontend password generator produces 20 cryptographically random letters.

The `/forgot-password` page uses the same delivery credentials or explicit development console mode described above. A phone number must already exist on the account; phone collection has not been added here.

Additional reset checks: `node tests/password.test.mjs`.
