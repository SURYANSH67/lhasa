# Lhasa Interiors — Digital Platform Frontend

An editorial, architectural web platform and studio management suite designed for **Lhasa Interiors** (Greater Noida West, Delhi NCR). Built according to the **Lhasa Interiors Full Project Blueprint & Execution Plan**.

---

## 🏛️ Design Identity & Visual Tokens

- **Warm Ivory (`#F4F0E9`)**: Primary natural background tone
- **Deep Espresso (`#302722`)**: Architectural contrast, high-contrast headings, and navigation
- **Muted Bronze (`#B08B70`)**: Warm metallic accent, selected states, and brand buttons
- **Sand (`#E4D9CC`)**: Borders, subtle cards, and surfaces
- **White (`#FFFFFF`)**: Elevated cards and clean surfaces
- **Muted Olive (`#6E7766`)**: Secondary natural accent
- **Typography**:
  - Headings / Display: *Playfair Display* (Editorial Serif)
  - Body & Data UI: *DM Sans* (Clean Modern Sans-serif)

---

## 🚀 Key Modules Implemented

### 1. Editorial Public Website
- **Homepage (`/`)**:
  - Hero carousel with video background (`hero-video.mp4`), high-res stills, slide controls, and autoplay pause/play.
  - Studio legacy story with verified metrics: established in 2009, 2,000+ completed homes, Delhi NCR on-site consultations, and end-to-end execution.
  - Interactive services showcase with hover depth and room navigation.
  - "The Lhasa Difference" (146-point quality assurance protocols).
  - Selected portfolio showcase with category filtering & lightbox view.
  - Interactive Project Brief builder with direct formatted WhatsApp dispatch (`https://wa.me/918448333561`).
  - Client testimonial carousel & interactive FAQ accordion.
  - Global responsive navigation with mobile drawer, Services dropdown, Cities dropdown (Noida, Delhi, Gurugram, Ghaziabad, Faridabad), and floating WhatsApp shortcut.
- **Projects & Portfolio (`/projects`)**:
  - Filterable portfolio gallery by Residential, Kitchen, Bedroom, Wardrobes, and Renovations.
  - Deep case studies (`/projects/[slug]`) with room-by-room architectural execution details, area metrics, material palettes, and quotation CTAs.
- **Services Directory (`/services`)**:
  - Dedicated service breakdowns (`/services/[slug]`) covering Full Home, Modular Kitchen Architecture, Master Suites, Turnkey Renovations, and Commercial Workspaces.
- **Studio Consultation Booking (`/consultation`)**:
  - Studio Visit (Greater Noida West), Virtual Video Session, or On-Site Laser Measurement Visit selector.
  - Interactive calendar & slot booking engine with instant booking reference ID and WhatsApp confirmation link.
- **About Lhasa (`/about`)**:
  - Design philosophy, craftsmanship standards, and leadership profiles (SPA Delhi architects).
- **Contact & Store (`/contact`)**:
  - Contact form, store address at *Golden I, T3-841, Greater Noida West*, interactive Google Maps embed, phone and WhatsApp links.
- **Compliance (`/privacy-policy`, `/terms`)**:
  - Data protection, floor plan confidentiality, and 10-year structural warranty terms.

### 2. Smart Interior Quotation Suite (`/get-a-quote`)
- **7-Step Estimation Wizard**:
  - **Step 1**: Requirement, budget range, city, and PIN code.
  - **Step 2**: Property configuration (BHK, carpet area sq.ft, possession status).
  - **Step 3**: Project type (New Possession, Full Renovation, Resale Refresh).
  - **Step 4**: Service scope selection (Living, Kitchen, Master Bedroom, Bathrooms, Vastu).
  - **Step 5**: Finish tiers (Classic 1.0x, Premium 1.35x, Luxury Architectural 1.75x) & aesthetic moods.
  - **Step 6**: Floor plan upload (JPG, PNG, PDF up to 10MB) with preview and remove/replace.
  - **Step 7**: Customer contact verification with a temporary local preview code in development or Twilio SMS when configured in production.
- **Room-Based Pricing Engine (`src/lib/pricingEngine.ts`)**:
  - Real-time calculation based on Blueprint formula:
    `room_base = area_sqft × base_rate`
    `finish_adjusted = room_base × finish_factor`
    `location_adjusted = finish_adjusted × location_factor`
    `total = location_adjusted + material_additions + labour_additions + 18% GST`
  - Itemized room breakdown table with area, rate/sqft, material cost (68%), and labour (32%).
  - One-click print/save PDF summary and studio WhatsApp dispatch.

### 2a. Vastu Plan Review (`/vastu-planner`)
- Upload a JPG, PNG, or PDF plan, identify north on the page and entrance direction, and enter known room zones.
- Shows a transparent traditional rule-alignment indicator and a schematic zone map; neither reads the drawing automatically.
- Optional, separately consented AI visual draft uses the OpenAI API and never changes the rule score.
- Stores the plan, report, and an automatically linked Vastu lead in MySQL for the studio review page (`/studio/vastu`).
- Studio review requires `STUDIO_VASTU_REVIEW_KEY`, records architect notes, and supports plan download, report export, and WhatsApp sharing.
- MySQL tables are created on the first report submission. Configure `MYSQL_URL` and `STUDIO_VASTU_REVIEW_KEY`; `OPENAI_API_KEY` is needed only for optional AI interpretation. See `.env.example`.
- All findings are preliminary traditional guidance. AI output is an unverified visual draft. Architect approval of the scope and recommendations is required.

### 3. Studio CRM & Deal Pipeline (`/studio`)
- **CRM navigation**: Overview, Leads, Pipeline, Quotes, Follow-ups, Consultations, Projects, Customers, Analytics, Team, Settings, Vastu Reports, and Pricing.
- **Overview dashboard**: Enquiries and stage KPIs, overdue follow-ups, consultations this week, won projects, funnel, recent leads and activities, upcoming consultations, source summary, and pipeline valuation.
- **Leads**: Search by name/phone/ID; filter by status, date range, budget, city/PIN, property type, service, assigned teammate, and source. Record drawer includes Overview, Requirements, Floor Plan, Quotation, Design, Vastu, Consultations, and Activity tabs.
- **Pipeline**: Controlled stage changes across `New` → `Contacted` → `Requirement Reviewed` → `Quote Generated` → `Quote Sent` → `Consultation Scheduled` → `Negotiation` → `Won` / `Lost`. Status and assignment changes write an activity entry. Search and filters cover stage, city, and assignee.
- **Operational modules**: Quote versions, follow-up scheduling/completion, consultation rescheduling/cancellation, won projects, customer grouping, source analytics, team workload, and team directory settings.
- **Admin panel (`/studio/admin`)**: Shared MySQL draft editors for services, materials, finish tiers, projects, team/role records, Vastu scope, consultation rules, communication templates, follow-up triggers, quote defaults, and site settings. Older browser drafts are not imported automatically. Directory labels do not grant login permissions. Admins can disable staff access and revoke sessions under Employee Access. Pricing & Rates remains the live quote-engine configuration.
- **Communication outbox (`/api/automation/queue`, `/api/automation/dispatch`)**: Consent-gated, idempotent notification requests with provider status, bounded batches, and delivery logs. The dispatch route requires an `AUTOMATION_CRON_SECRET` bearer token and must be called by a private scheduler; it is not a public endpoint or an always-running background worker.
- **Studio MySQL schema**: First schema initialization creates CRM users/roles/permissions, customers/leads and activity, property/floor-plan, catalogue/pricing, quote versions/items, consultations/follow-ups, notifications, projects, design/Vastu links, message logs, analytics, and settings tables. CRM/admin browser-local data is not migrated automatically.
- **Consultation Schedule (`/studio/consultations`)**:
  - Tracking booked client sessions with assigned designers, slot times, and completion toggles.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 16 (App Router), React 19. Use Node 24.
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 3.4
- **Icons**: Lucide React
- **State & Persistence**: MySQL for Studio and bookings, browser storage for source plans and temporary in-memory design edits. Run `node scripts/local-staff.cjs test settings` against the local preview to check staff access and shared settings.

### Communication and durable storage setup

The website assistant uses `OPENAI_API_KEY` on the server and optionally `OPENAI_CHAT_MODEL`. Without a working key it answers common questions using the built-in Studio guide. Set up API billing and restart the web server after changing environment variables. Keep the key out of browser code and source control. The application rate limit is per process, so configure shared rate limiting at the hosting edge for production.

The contact page also offers **Continue on WhatsApp**, which opens a prefilled chat with the studio. Visitors review and send the message in WhatsApp themselves. This link needs no API token.

For automated customer updates, configure the existing WhatsApp Business outbox with `META_WHATSAPP_TOKEN`, `META_PHONE_NUMBER_ID`, and `META_GRAPH_API_VERSION`, plus MySQL and the private dispatch scheduler described above. Set `META_TEMPLATE_LANGUAGE` to the approved template language code, such as `en_US`. Configure approved templates matching the queued template names and language, and record customer consent before sending. See [Meta's WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/).

- Set `MYSQL_URL` to initialize the studio schema and persist the notification outbox.
- WhatsApp delivery requires `META_WHATSAPP_TOKEN`, `META_PHONE_NUMBER_ID`, and `META_GRAPH_API_VERSION`; approved templates and consent checks are still required by the provider. Meta documents template sends through the versioned Cloud API messages endpoint ([WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview)).
- Email delivery requires `RESEND_API_KEY` and `EMAIL_FROM`.
- The contact form sends enquiries through Resend. Set `EMAIL_FROM` to a sender on your verified Resend domain, and optionally set `CONTACT_EMAIL_TO` to the studio inbox. Replies go to the visitor's email address. Restart the server after changing environment variables. For production, configure a shared rate limit at your hosting edge because the application limit is per server instance.
- The queue endpoint deduplicates by idempotency key and refuses customer messages without explicit consent. No background sender is active until a deployment scheduler/worker and provider credentials are configured. CRM records are not migrated from browser localStorage automatically.

---

## 💻 Running Locally

```bash
cd frontend

# Install dependencies (already installed)
npm install

# Start local development server
npm run dev
# Server starts at http://localhost:3000

# Production build test
npm run build
```

### Local MySQL development

Run these commands from frontend with MySQL 8.0 (mysqld, mysql and mysqladmin), OpenSSL and Node on PATH.

1. Run `bash scripts/local-db.sh start`. The first run creates a separate loopback-only server on port 33316, database lhasa_dev and a restricted app user. It appends MYSQL_URL with the pinned server public key to .env.local. It refuses to overwrite an existing MYSQL_URL.
2. Run `npm run dev` on port 3000. Leave Resend credentials unset during local tests. Use synthetic data only.
3. In another terminal run `node scripts/check-contact.cjs`. The contact API creates the studio tables on first valid submission. The test checks validation and the customer, lead and activity transaction, then removes its own sample rows.
4. Run `bash scripts/local-db.sh stop` to shut down this instance. Start it again with step 1 after a reboot. Data persists in .local-mysql.

Keep .local-mysql and .env.local private. Do not copy them to a deployment. The development instance does not import existing browser records or SQLite bookings. Studio reads shared contact enquiries from MySQL and includes legacy estimates from this browser separately. Run `node scripts/local-staff.cjs test crm` with Resend disabled to verify shared edits, permissions and conflict detection. Email delivery is optional when MySQL is configured and a saved enquiry remains successful if the notification fails.

### Local staff access

With the development server on port 3000 and local MySQL running, use
`node scripts/local-staff.cjs create Admin admin@example.invalid "Local Administrator"`.
Use Staff in place of Admin for workspace-only access, with a different email.
The command prints the path of a private credentials file. Store the password privately and remove that file after saving it. Old browser accounts cannot sign in. Public registration is disabled.
Run `node scripts/local-staff.cjs test` to test with disposable users. Sessions last eight hours. Setting a user's active flag to zero blocks subsequent server checks. Studio policy and Vastu tools also retain their separate access keys. Before deployment configure shared login throttling, account recovery, HTTPS and staff provisioning.

### Local notifications and estimate verification

Run the dev server on localhost. Estimate verification displays a local six-digit test code. It expires in five minutes with five attempts and a one-minute resend interval. After a successful check the form has 30 minutes to submit once. Test verification never sets phone_verified. Production estimate submissions require a real SMS integration, which is still pending.

Estimate and design consultation submissions enqueue opted-in messages in MySQL. Studio Admin shows the latest 100 notifications and delivery attempts. Simulate delivery processes up to 20 due local messages without contacting providers. Local rows remain separate from live jobs. Simulated failures retry after 1, 5 and 25 minutes when dispatched again. Run `node scripts/local-staff.cjs test design` for disposable local checks.

Before deployment configure the SMS provider, approved WhatsApp templates, email sender and a private scheduled dispatch job. Provider acceptance is separate from confirmed delivery. Review ambiguous timeouts and interrupted sending jobs manually.

### Local backup and recovery

Start the dedicated local MySQL server before running `npm run dev`. The development launcher checks at startup and hourly while running. It creates a snapshot if the newest is at least 24 hours old. No system service is installed.

- `npm run db:backup` creates a private snapshot in .local-backups only after an isolated recovery test succeeds. The daily check replaces a failed checksum with a fresh snapshot and keeps older snapshots.
- `npm run db:verify` verifies checksums, restores the latest dump into a fresh temporary MySQL database, checks tables, customer links and stored booking plan sizes and signatures, tests copied SQLite files and removes the temporary restore. It never replaces the active database.
- The snapshot includes lhasa_dev tables (excluding session and OTP rows), backend/private_storage and frontend/.private-vastu. Custom storage paths and external databases need separate backups. Pause writes for a consistent cross-service snapshot. Before recovering into service, review pending notifications and disable dispatch until they are reconciled.
- Snapshots stay on the same disk, are not encrypted by the script and are retained until manually removed. Monitor disk usage. Keep separately encrypted off-site backups and schedule production backups independently.
- `npm run check:production` checks exported environment variables without loading .env.local or printing values. It cannot verify account activation, connectivity or actual delivery. Production SMS support is still outstanding.
