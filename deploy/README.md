# Hostinger KVM4 rollout

These are templates for a Linux host with systemd. No live server has been changed. Confirm the hostname, domain, existing process manager, database, TLS and backup location before installing anything. Integrate with the existing website release process if one is in place.

Start with [the launch audit](LAUNCH-AUDIT.md). The quote page offers a contact link until SMS settings are supplied.

## Configuration

Copy [web.env.example](web.env.example) and [floorplans.env.example](floorplans.env.example) to the private paths named inside each file on the server. Use separate staging and production accounts, database names, credentials and storage directories. Use simple KEY=value lines with URL-encoded database credentials. Keep the files outside the release and restrict permissions to the service administrator. Never paste keys into chat.

Run the following from the release root as an operator with access to the private files. These checks print missing setting names only. The staging flag requires test payment keys. Use a restricted staging SMS account and consenting test numbers. A configured production build can send real messages.

```sh
(cd frontend && npm run check:production -- --files /etc/lhasa/web.env /etc/lhasa/floorplans.env --staging)
(cd frontend && npm run check:production -- --files /etc/lhasa/web.env /etc/lhasa/floorplans.env)
```

Export only the public NEXT_PUBLIC_ settings into the build environment. Rebuild after changing them. The default floor-plan rewrite targets the local Python service. Keep provider keys in the runtime environment.

## Server setup

1. Provision a dedicated lhasa user with a writable home for PaddleOCR, Node available on the service PATH, a compatible Python environment and MySQL. Use Node 24 for the website. The development environment used Node 24 and Python 3.13. Prepare a new release directory under /srv/lhasa. Exclude local environment files, node_modules, .next, virtual environments, private_storage, test files with customer data and local databases from release copies.
2. Keep uploads persistent and private outside releases. Set STORAGE_PATH=/var/lib/lhasa/plans in /etc/lhasa/floorplans.env along with DATABASE_URL for MySQL, CORS_ORIGINS for the HTTPS origin, MAX_UPLOAD_MB=10 and the absolute MODEL_PATH to frontend/public/models/floorplannet-lite.onnx. Set MYSQL_URL and existing studio settings in /etc/lhasa/web.env. Keep the files readable only by the appropriate service and administrator. Recognition has no OpenAI dependency. Preserve the model license. Review licensing for the PDF engine and OCR assets before commercial rollout.
3. From the new release root, install and test before switching the current symlink. Build-time website settings must be available to Next. The default API rewrite uses loopback port 8000. Omit customer data and production database settings during tests.

```sh
(cd frontend && npm ci)
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
sh backend/build-vector.sh
(cd backend && .venv/bin/python -c 'from app.recognition import ocr; ocr()')
(cd backend && .venv/bin/python -m pytest -q)
(cd frontend && npm run build)
```

4. Back up MySQL, stored plans and the current release link. Review the supplied unit paths before installing. Use one recognition service process as jobs use an in-process executor. Drain jobs before restarting. Set the current symlink to the verified release, reload systemd and start the services.
5. Route the domain via the existing TLS reverse proxy to 127.0.0.1:3000. Allow 12 MB request bodies including multipart overhead. Disable proxy caching for /api/floorplans/ and limit uploads and concurrent recognition requests. Keep the database and service ports private. Agree on customer data retention and deletion before launch.
6. Run `node deploy/smoke.cjs` on the staging server after startup. This checks the local services including the database and model flags. The Python health request can initialise its schema. Separately verify the public domain, HTTPS and proxy limits. Test PNG and PDF upload, status, geometry, scale, version save, reopen, report review, narrow screens and WebGL on staging. Monitor worker memory and latency. If checks fail, restore the prior release link and services and verify the prior site. Retain the database backup and uploaded plans.

## Local operation

Start from the project root. With dependencies installed, run `sh backend/build-vector.sh` after changes to the TypeScript vectorizer. Start `cd backend && .venv/bin/python -m uvicorn app.main:app --port 8000` and `cd frontend && npm run dev` in separate terminals. Run `node deploy/smoke.cjs --local` from the project root to check both local services. The local backend uses private SQLite storage. The current consultation booking flow uses MySQL.

Local projects persist in the browser profile that created them. Private server projects also store the original upload, recognition and saved scenes on the backend. Forgetting a project locally removes the browser's access reference. It does not delete server data. JSON exports exclude plan access tokens. Server jobs interrupted by a service restart may need a fresh upload.

## Release checks

- Keep the existing domain and release process. Record the previous release path, backup location and rollback owner before switching. Never copy .private-vastu, browser data or local AI samples into a release.
- Run `node tests/placement.cjs`, `node tests/vastu-checkout.cjs` and `npm run build` in frontend with isolated test settings. Run the backend tests above. The checkout test uses simulated payments.
- Set MYSQL_URL and STUDIO_VASTU_REVIEW_KEY on the production web service. Verify a consented staging enquiry reaches the intended studio account. Check database persistence after restarting staging.
- For consultation, configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET together. Point the provider at the HTTPS path /api/vastu-bookings/webhook for payment.captured, order.paid, payment.failed and refund.processed. Verify the Payments page in Test mode with failed attempts, repeated callbacks and a partial refund. Only processed refunds received through this webhook appear. Reconcile earlier refunds with Razorpay before relying on net amounts. Test the configured booking fee, capture, cancellation, reload, duplicate notification and WhatsApp handoff in test mode. Confirm live credentials separately before opening paid bookings.
- Enable UPI and cards in the Razorpay dashboard and show UPI QR and credit/debit cards in Checkout Payment Configuration. Standard Checkout presents the methods available to the merchant and device. Verify QR and UPI intent availability with Razorpay before launch.
- For AI makeovers, configure OPENAI_API_KEY and optionally OPENAI_MAKEOVER_MODEL. Confirm consent and cost controls before a real test. The existing three requests per minute limit is per process. Check the proxy timeout accommodates the 110-second upstream timeout.
- For the website assistant, set OPENAI_API_KEY in the web service environment and optionally OPENAI_CHAT_MODEL to a Responses API model available to your project. Enable API billing and restart the web service. Test the chat on the public HTTPS domain. The built-in studio guide handles common questions when AI is unavailable. Chat limits are per process, so configure a trusted reverse proxy and shared rate limiting before public launch. Monitor provider errors and usage without logging visitor messages.
- Test /vastu-planner, /interior-designer, /my-projects and /room-makeover on iOS Safari and Android Chrome. Check the 3D toolbar scrolls horizontally, room switching, touch rotation, walking and returning to 2D. Verify the quote form receives the selected style and item allowance without adding it to the full estimate. Reopen and delete a locally saved concept. Browser projects do not sync between devices.

## Estimate verification and delivery

1. Configure a separate Twilio Messaging Service for each environment. Use the private credentials in web.env.example and an approved India sender and message template. The quoted OTP_SMS_TEMPLATE must contain exactly one {code} placeholder. Match the approved wording and mention the five-minute expiry. Set OTP_SECRET to a distinct random secret of at least 32 characters. Changing it invalidates pending codes and proofs.
2. Run the configuration check with the private files. Test a number you control on staging. Verify the message arrives, the response excludes preview, a second send waits 60 seconds and the proof works once for the same number. The database allows five sends per phone per hour and 100 total per hour, including failed attempts. Set proxy rate limits and provider spending alerts before opening access.
3. Set the approved Meta estimate and consultation template names separately. Each uses name, reference and detail in that order. Vastu uses name, type, time, reference and instructions. Verify Resend sender identity and the contact inbox. Check opt-out, delivery, receipts and failed delivery handling before scheduling dispatch. The queue records provider acceptance, not confirmed delivery.
4. Run node deploy/pages.cjs on the local production build for sitemap, metadata and asset checks. Run node deploy/smoke.cjs against the loopback services on the staging host. Check the public origin separately after DNS and TLS setup.
