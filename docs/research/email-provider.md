# Choosing the email provider

Research for issue #63. Date: 2026-11-30. Every claim cites the first-party page it came from. Claims I could not confirm from a primary page are marked **unverified**.

## Recommendation

- **Provider: Brevo (French company) over SMTP relay**, with **Amazon SES in Paris (eu-west-3)** as the fallback if Brevo's EU hosting or deliverability disappoints. Brevo's EU hosting is **unverified** from the pages fetched (see Open points), so confirm it before committing.
- **Transport: SMTP with Nodemailer, for every environment.** Dev points Nodemailer at Mailpit (`localhost:1025`, no TLS, no auth); production points the same code at the provider's SMTP host. The provider becomes configuration (host, user, password), not code, so the choice cannot block dev work and stays cheap to change.
- **Templates: React Email**, rendered to an HTML string (and plain text) on the server, then passed as `html` to Nodemailer. No provider-side templates, so nothing is locked in.
- **Effect shape: a `Mailer` service** (`Context.Service`) with one operation, `send(message)`. The live Layer wraps a Nodemailer transport; a test Layer is an in-memory fake that records messages. Template rendering sits outside the transport, so tests assert on the rendered message without any network.

## Comparison

|  | Resend | Postmark | Amazon SES | Brevo |
| --- | --- | --- | --- | --- |
| EU sending | Ireland (eu-west-1) is one of 4 regions | No EU servers, none planned | Paris, Ireland, Frankfurt, Stockholm and more | Unverified (see Open points) |
| EU data residency | No: account data, logs and API records stay in the US whatever the region | No: US data centers, SCCs in the DPA | Region-scoped (Paris available) | Unverified |
| Free tier | 100/day, 3,000/month, 3 domains | 100/month, no overages | No per-email free tier on the pricing page; up to $200 credits for new accounts, 12 months | 300/day on the free plan (secondary sources, see below) |
| Price at small volume | Free; Pro $20/mo for 50k | Basic $15/mo for 10k | $0.10 per 1,000 emails | Free; paid from about $9/mo |
| SMTP | Yes, `smtp.resend.com` | Yes | Yes, in Paris, Ireland, Frankfurt, Stockholm | Yes (SMTP relay) |
| Node SDK | `resend`, MIT, accepts `react` directly | Not assessed | AWS SDK (not assessed in depth) | Not assessed |
| Setup friction | Verify a domain | Not assessed | Sandbox: only verified recipients, 200/day, 1/s; production access request answered within 96 hours | Not assessed |

### Resend

- Free: 100 emails per day, 3,000 per month, 3 domains. Pro is $20/month for 50,000 emails. Source: <https://resend.com/pricing>.
- Sending regions: us-east-1, eu-west-1 (Ireland), sa-east-1, ap-northeast-1. The region decides where mail is dispatched from, not where data lives: "All account data, including email metadata, logs, and API records, is stored in the United States". Source: <https://resend.com/docs/dashboard/domains/regions>.
- API: `https://api.resend.com`, Bearer key, 10 requests per second per team, a `User-Agent` header is mandatory. Source: <https://resend.com/docs/api-reference/introduction>.
- Send endpoint: optional `Idempotency-Key` header (24 hour expiry), `react` field in the Node SDK only, provider-side `template` option. Source: <https://resend.com/docs/api-reference/emails/send-email>.
- SMTP: host `smtp.resend.com`, user `resend`, password is the API key, ports 25/465/587/2465/2587. Source: <https://resend.com/docs/send-with-smtp>.
- SDK: MIT, calls return `{ data, error }`. Source: <https://github.com/resend/resend-node>.
- Verdict: best developer experience, but the US-resident account data is the weak point for a France-based team that cares about EU residency.

### Postmark

- Free: 100 emails per month, no overages. Basic $15/month for 10,000. Source: <https://postmarkapp.com/pricing>.
- Data is hosted in the US (Deft outside Chicago, and AWS); "We currently don't have plans to add servers in the EU." Transfers are covered by SCCs in the DPA. Source: <https://postmarkapp.com/eu-privacy>.
- Verdict: no EU residency and the lowest free tier. Ruled out.

### Amazon SES

- $0.10 per 1,000 outbound emails; new accounts get up to $200 credits for 12 months. Source: <https://aws.amazon.com/ses/pricing/>.
- Regions with API and SMTP endpoints include Paris (eu-west-3), Ireland, Frankfurt, Stockholm. Source: <https://docs.aws.amazon.com/general/latest/gr/ses.html>.
- New accounts start in a sandbox per region: send only to verified addresses, 200 per 24 hours, 1 per second. Leaving it needs a production access request, first answer within 96 hours. Source: <https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html>.
- Verdict: cheapest at scale and EU-resident by region choice, but the AWS account, IAM and sandbox exit are heavy for a friends-and-family app. Good fallback, and the SMTP interface means the same Nodemailer code works.

### Brevo

- Free plan: 300 emails per day through SMTP relay, no time limit, paid plans from about $9/month. The figures come from Brevo's own pages as surfaced by search (<https://www.brevo.com/free-smtp-server>, <https://www.brevo.com/features/email-api/>, <https://help.brevo.com/hc/en-us/articles/208589409>); the pricing page itself did not render for my fetch tool, so re-check the numbers live.
- Transactional email through API or SMTP relay is a listed feature of the plans (same sources).
- **Unverified:** EU hosting and French incorporation. Brevo's privacy policy and feature page did not render for my fetch tool.
- Verdict: free at our volume, SMTP-first, and (to confirm) EU-based. Best fit if the EU claim holds.

## Template approach

- **React Email** renders a React component to an HTML string with `render`, which is passed as `html` to Nodemailer's `sendMail`. Source: <https://react.email/docs/integrations/nodemailer>.
- The repo is React and TypeScript already, so templates live next to the code, are unit-testable, and previewable. MJML would add a second templating language; provider-side templates would couple us to one provider (Resend's `template` option cannot be combined with `html` or `react`, per its send-email page).
- Because we send through SMTP rather than a provider SDK, Resend's `react` shortcut is not used; React Email's `render` covers it provider-independently.

## Local testing with Mailpit

- Mailpit listens for SMTP on port 1025 by default, with no encryption or authentication. Source: <https://mailpit.axllent.org/docs/configuration/smtp/>. Docker image `axllent/mailpit` (named on that page; the web UI port is not confirmed there, check the Web UI page).
- Nodemailer is a zero-dependency, MIT-0 library with SMTP transport, DKIM and TLS/STARTTLS handled. Source: <https://nodemailer.com/>.
- Dev wiring: add a `mailpit` service to `compose.yaml` and set the SMTP host/port in `src/env.ts` (the only place that reads env, per `apps/server/AGENTS.md`). Production later swaps host, port, credentials and TLS only.
- Using a provider HTTP API in dev would need real keys and a verified domain; SMTP to Mailpit needs neither. This is the main reason the transport is SMTP everywhere.

## Fit with an Effect 4 service

- A `Mailer` `Context.Service` exposes `send({ to, subject, html, text })` and fails with a tagged error on transport failure (the contract can map it, or treat it as a defect, per module conventions).
- Live Layer: builds a Nodemailer transporter once (Nodemailer recommends reusing it) from `Env`, and wraps `sendMail` with `Effect.tryPromise`.
- Test Layer: an in-memory `Ref` of sent messages, provided next to `TestDatabase` and `TestEnv` in module tests (`apps/server/AGENTS.md` step 5). Tests assert on recorded messages through the endpoints.
- Mailpit is for manual dev only; automated tests use the fake and never touch the network.

## Open points

1. Confirm Brevo EU hosting and legal entity from its DPA or privacy policy, and the live free-plan limits (the fetch tool could not render those pages).
2. Deliverability was not compared: none of the four providers publishes inbox-placement figures on a primary page, so any ranking would be secondary-source opinion. For a friends-and-family app, a verified domain with SPF, DKIM and DMARC matters more than the provider.
3. Production sending is a separate later effort; nothing here blocks V1 dev work.
