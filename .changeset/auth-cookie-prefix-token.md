---
"@slotform/auth": patch
---

`init` offers the app name as a slug for the cookie prefix (`my-app`, not `My App`), and `auth({ cookies: { prefix } })` refuses a prefix that is no cookie-name token. A prefix with a space named the session cookie `My App.session_token`, which RFC 6265 does not allow.
