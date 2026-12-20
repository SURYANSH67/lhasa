# Hostinger KVM4 rollout

These are templates for a Linux host with systemd. No live server has been changed. Confirm the hostname, domain, existing process manager, database, TLS and backup location before installing anything. Integrate with the existing website release process if one is in place.

1. Provision a dedicated lhasa user with a writable home for PaddleOCR, Node available on the service PATH, a compatible Python environment and MySQL. Use the app's existing versions where possible. The development environment used Node 24 and Python 3.13. Prepare a new release directory under /srv/lhasa. Exclude local environment files, node_modules, .next, virtual environments, private_storage, test files with customer data and local databases from release copies.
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
6. Check the local API health response on port 8000 for database and model availability. Test PNG and PDF upload, status, geometry, scale, version save, reopen, report review, narrow screens and WebGL on staging. Monitor worker memory and latency. If checks fail, restore the prior release link and services and verify the prior site. Retain the database backup and uploaded plans.

## Local operation

Start from the project root. With dependencies installed, run `sh backend/build-vector.sh` after changes to the TypeScript vectorizer. Start `cd backend && .venv/bin/python -m uvicorn app.main:app --port 8000` and `cd frontend && npm run dev` in separate terminals. The local backend uses private SQLite storage. Website report submission still requires MySQL.

Local projects persist in the browser profile that created them. Private server projects also store the original upload, recognition and saved scenes on the backend. Forgetting a project locally removes the browser's access reference. It does not delete server data. JSON exports exclude plan access tokens. Server jobs interrupted by a service restart may need a fresh upload.

## Phase 8 release checks

- Keep the existing domain and release process. Record the previous release path, backup location and rollback owner before switching. Never copy .private-vastu, browser data or local AI samples into a release.
- Run `node tests/placement.cjs`, `node tests/vastu-checkout.cjs` and `npm run build` in frontend with isolated test settings. Run the backend tests above. The checkout test uses simulated payments.
- Set MYSQL_URL and STUDIO_VASTU_REVIEW_KEY on the production web service. Verify a consented staging enquiry reaches the intended studio account. Check database persistence after restarting staging.
- For consultation, configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET together. Point the provider at the HTTPS path /api/vastu-consultation/webhook. Test ₹99 capture, cancellation, reload, duplicate notification and WhatsApp handoff in test mode. Confirm live credentials separately before opening paid bookings.
- Enable UPI and cards in the Razorpay dashboard and show UPI QR and credit/debit cards in Checkout Payment Configuration. Standard Checkout presents the methods available to the merchant and device. Verify QR and UPI intent availability with Razorpay before launch.
- For AI makeovers, configure OPENAI_API_KEY and optionally OPENAI_MAKEOVER_MODEL. Confirm consent and cost controls before a real test. The existing three requests per minute limit is per process. Check the proxy timeout accommodates the 110-second upstream timeout.
- For the website assistant, set OPENAI_API_KEY in the web service environment and optionally OPENAI_CHAT_MODEL to a Responses API model available to your project. Enable API billing and restart the web service. Test the chat on the public HTTPS domain. The built-in studio guide handles common questions when AI is unavailable. Chat limits are per process, so configure a trusted reverse proxy and shared rate limiting before public launch. Monitor provider errors and usage without logging visitor messages.
- Test /vastu-planner, /interior-designer, /my-projects and /room-makeover on iOS Safari and Android Chrome. Check the 3D toolbar scrolls horizontally, room switching, touch rotation, walking and returning to 2D. Verify the quote form receives the selected style and item allowance without adding it to the full estimate. Reopen and delete a locally saved concept. Browser projects do not sync between devices.
