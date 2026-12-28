# Security Policy

## Reporting a Vulnerability

Please report security vulnerabilities responsibly by emailing **security@radious.io** rather than opening a public GitHub issue.

Include a clear description of the issue, steps to reproduce, and any affected package versions. We acknowledge reports within 48 hours and coordinate a fix before public disclosure.

## API Key Best Practices

- Keep secret keys (`rad_sk_...`) strictly in server-side environment variables or a secret manager — never commit them to source control or expose them in browser bundles.
- Use read-only publishable keys (`rad_pk_...`) with Allowed Origins for browser reads, and short-lived scoped client tokens (`rad_tok_...`) for mobile or end-user writes.
