# Lhasa Interiors launch audit

**Decision** — Keep the full booking and estimate website in local testing until the following checks pass on staging. No production host was inspected.

## Current blockers

The deployment check covers both service files. Blank templates identify required settings without inspecting any provider accounts. Supply credentials privately in the target environment. Verify that the Python service uses MySQL, the website origin matches CORS_ORIGINS and the upload directory persists outside the release.

| Area | Required evidence |
| --- | --- |
| Infrastructure | Public HTTPS URL and separate MySQL connection |
| Studio | Separate policy, Vastu review and scheduler secrets |
| Customer communication | Verified email sender and WhatsApp settings with approved estimate, design consultation and Vastu templates |
| Payments | Live Razorpay keys and webhook secret after staging sign-off |
| Reviews | Google Places key and the correct business listing ID for live reviews |

The estimate wizard and submission handler now support Twilio. Missing settings route visitors to the contact form. A live staging receipt and successful end-to-end estimate are still required.

The dispatcher claims one message at a time. The next dispatch holds sends older than five minutes for review. Timeouts and missing receipts also require review. Studio Admin shows held references first. Match each reference to the private queue record and check the recipient, time and template against provider records. Leave uncertain cases on hold. Only arrange a manual retry after confirming non-delivery and current consent. Provider reconciliation is manual. Test this procedure on staging before enabling the scheduler.

Local tests verified concurrent dispatch, interrupted and active jobs, retry delays and duplicate prevention using simulated delivery.

## Release gates in order

1. Verify the locally tested Next.js 16 build on staging with Node 24. Check the [support policy](https://nextjs.org/support-policy). Retest server-side Studio access, cookies, redirects, image processing and uploads after upgrading.
2. Configure the Twilio Messaging Service, approved template and independent verification secret. The local preview displays a code and never establishes genuine phone ownership. On staging verify expiry, resend limits, replay rejection and phone changes against the chosen SMS provider. If deferred, disable the estimate wizard and offer an enquiry form.
3. Set up domain, HTTPS, VPS, private MySQL, private plan storage and encrypted off-host backups. Configure the Node and Python services separately using deploy/README.md. Verify login through the HTTPS proxy, shared request limits, maximum upload size, restore and rollback. Never deploy development credentials, data directories or backups.
4. Provision a named administrator privately. The local account script deliberately refuses production databases. Verify password recovery, deactivation, least privilege and staff access boundaries. All signed-in staff currently have shared lead access. Test accounts are removed after checks.
5. Confirm appointment hours, capacity, expert availability, fees and refund rules. Design bookings use one shared calendar and five fixed IST slots. Vastu uses separately managed slots. Verify cancellation, rescheduling and late payment handling. Refunds are manual. Configure Razorpay live keys and webhook only after sandbox sign-off.
6. Configure a verified email sender, approved WhatsApp templates, consent handling and a private scheduled dispatch job. Test actual receipts, failures and recovery of interrupted jobs. No live delivery was tested. Verify Google review source and business listing, map loading, policies and contact destinations.
7. Perform browser walkthroughs on Android, iPhone and desktop with a staging database. Include keyboard navigation, footer links, estimate totals, booking refresh, file downloads, payment outcomes, staff edits, logout and mobile performance. Confirm real-world map and review loading separately.

## Storage boundaries

| Area | Current behaviour |
| --- | --- |
| New enquiries, estimates, design bookings, paid Vastu leads, pricing, staff sessions | MySQL |
| Admin catalogue, team directory, consultation preferences, automation settings | Shared MySQL drafts. Changes here do not configure live schedules, user access or published catalogue content. |
| Older leads | Browser records can appear alongside shared records. Review individually before migration, especially on shared computers. |
| My Projects and designer | Uploaded plans may persist locally. New designer edits are temporary. |
| Chat prompt and Vastu checkout reference | Temporary tab state. Payment reconciliation uses server records. |
| Backups | Local snapshots only. The daily check runs with the updated development launcher. |

## Current local checks

| Check | Result |
| --- | --- |
| Production build, TypeScript and npm production dependency audit | Passed. No known npm advisories reported for runtime dependencies |
| Public pages | 33 sitemap routes and 62 referenced local assets checked before and after the quote fallback change. Repeat with the live wizard and intended public origin |
| Frontend | 15 tests passed. The optional MySQL payment, CRM and upload test also passed separately with simulated payment |
| Backend | Nine tests passed with five dependency warnings. Local health used SQLite |
| CRM | Disposable staff and admin tests passed for login, logout, permissions, duplicate enquiries, stale edits, calendar conflicts and recovery |
| Messaging | Mock SMS transport, local code expiry and replay, simulated queue retries and interrupted sends passed. No live receipts |
| Designer | Synthetic four-room plan, edit history, navigation, watermark and print checks in Chrome. Balcony and lobby spelling tests cover OCR substitutions only |
| Manual inspection | Chrome previews of contact, estimate, bedroom and Studio login. Real devices, provider dashboards and staging remain unverified |

## Earlier evidence

Local HTTP crawl checked 35 public routes and 102 linked assets. The old Vastu Planner route intentionally redirects. Review, policy and Vastu availability endpoints responded. HTTP success alone cannot confirm Google data freshness, interactive layout or payment readiness.

The production build passed locally on Node 24.8.0. The npm production dependency audit reported zero known vulnerabilities. All 18 frontend tests and 8 Python tests passed. The latter emitted five dependency deprecation warnings. Local integration checks covered contact persistence, role restrictions, shared edits, concurrent bookings, rescheduling, OTP replay, simulated message retries and Vastu administration. Payments were simulated. The latest isolated restore drill recovered 43 tables and 18 files. It contained no booking plans. A separate MySQL integration test verified a temporary PNG upload.

Use the two-file configuration check in [the rollout guide](README.md). It does not read .env.local. Treat it as a preliminary checklist, not certification. Run the local integration scripts documented in frontend/README.md only against the disposable development environment.

## Enquiry controls

With MySQL configured, each public flow (contact, design booking and estimate) allows five successful submissions per phone and per supplied email in a ten-minute window. Failed transactions roll back quota changes. The contact form also suppresses matching enquiries for ten minutes and includes a hidden spam field. The email-only fallback lacks database protection. Staff edits are exempt.

At staging, configure the reverse proxy to overwrite forwarded client addresses, enforce request size and rate limits, and verify multiple customers behind one shared address can submit. The contact route still has a separate five-attempt in-memory IP limit. These controls do not verify phone ownership.
