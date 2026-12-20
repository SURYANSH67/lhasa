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
  - Studio legacy story with verified metrics: 12+ years experience, 2,000+ completed homes, Delhi NCR on-site consultations, and end-to-end execution.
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
  - **Step 7**: Customer contact verification with simulated OTP verification code (`7429`).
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
- **Admin panel (`/studio/admin`)**: Browser-local editors for services, materials, finish tiers, projects, team/role records, Vastu scope, consultation rules, communication templates, follow-up triggers, quote defaults, and site settings. Pricing & Rates remains the live quote-engine configuration.
- **Communication outbox (`/api/automation/queue`, `/api/automation/dispatch`)**: Consent-gated, idempotent notification requests with provider status, bounded batches, and delivery logs. The dispatch route requires an `AUTOMATION_CRON_SECRET` bearer token and must be called by a private scheduler; it is not a public endpoint or an always-running background worker.
- **Studio MySQL schema**: First schema initialization creates CRM users/roles/permissions, customers/leads and activity, property/floor-plan, catalogue/pricing, quote versions/items, consultations/follow-ups, notifications, projects, design/Vastu links, message logs, analytics, and settings tables. CRM/admin browser-local data is not migrated automatically.
- **Consultation Schedule (`/studio/consultations`)**:
  - Tracking booked client sessions with assigned designers, slot times, and completion toggles.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 14.2 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 3.4
- **Icons**: Lucide React
- **State & Persistence**: Browser `localStorage` with initial seed datasets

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
