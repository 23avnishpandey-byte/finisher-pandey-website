# Finisher Pandey Admin Studio & Dynamic Website CMS

Upgrade the Paradise Fight Club website into an easily editable coaching platform with a full-screen Admin Studio, hide the Weekly Batch Timetable for now while keeping it toggleable for later, and replace Google-only admin sign-in with Username/Password setup plus device Fingerprint passkey unlock.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Directions from Your Answers:**
> - **Full Website Editing Scope**: The Admin Studio will let you edit hero copy, coach profile & contacts, KPI stats, training programs, fighting styles, FAQs, verified member stories, and section visibility toggles.
> - **Full-Screen Admin Studio Layout**: Opens as a full-viewport workspace with simple left-hand category tabs on desktop and thumb-friendly horizontal tabs on mobile.
> - **Username, Password & Fingerprint Login**: Uses an inline first-time account setup form when no admin account is configured yet, followed by standard username/password sign-in and one-tap device fingerprint/biometric passkey registration and unlock.
> - **Batch Schedule Hidden for Now & Dock Updated**: The Weekly Batch Timetable section and schedule nav links will be turned off by default (kept ready in CMS settings if you want to turn them back on later), and the mobile bottom bar's Schedule slot becomes a quick link to **Training Programs**.

---

## 1. Overview & Core Concept

- **What It Does**: Transforms the existing coach modal into a dedicated **Admin Studio** where Coach Avinash Pandey can manage inbound leads, moderate member stories, and edit every visible section of the Finisher Pandey website through clean, guided forms—all without touching code. At the same time, it cleans up the public site by hiding the weekly batch timetable until needed later.
- **Target Audience / Persona**: Coach Avinash Pandey and academy staff operating primarily from mobile phones or laptops between coaching sessions in Nashik.
- **Key Value**: Full ownership of website messaging, pricing labels, contact numbers, programs, and fighting disciplines in seconds, paired with fast biometric fingerprint unlock and immediate access to qualified leads.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Public Website Adjustments**:
   - **Streamlined Navigation**: Top bar stays strictly single-row (`Brand — 4 clean links (Credentials, Highlights, Programs, Tools) — Contact CTA`), with `Schedule` removed from desktop nav, mobile drawer, and mobile bottom dock.
   - **Mobile Bottom Bar**: Updated to four balanced quick-action buttons (`Programs`, `Call`, `AI Coach`, `WhatsApp`) within the compact sticky bar height budget.
   - **Contact Form Adaptation**: Since batch slots are hidden for now, the preferred timing selector offers simple flexible options (`Flexible / Ask Coach`, `Morning Session`, `Evening Session`) unless the schedule section is explicitly re-enabled later.
2. **Admin Authentication Flow (First-Time Setup → Sign In → Fingerprint)**:
   - **First-Time Setup**: On the first visit when no admin credentials exist yet (and no server environment override is set), opening the Admin Studio shows a clean **"Create Coach Admin Account"** form (Username, Password, Confirm Password). Submitting saves credentials securely and signs the coach right in.
   - **Daily Unlock**: Returning sessions display a focused Username & Password sign-in card plus a prominent **"Unlock with Fingerprint / Biometrics"** button whenever a passkey has been enrolled on that device.
   - **Biometric Enrollment Inside Studio**: Once signed in, the **Security & Fingerprint** tab lets the coach tap **"Enable Fingerprint on This Device"** to register Android fingerprint, Touch ID, Face ID, or Windows Hello, and manage enrolled passkeys. *(Note: If an embedded browser preview frame restricts biometric hardware access, a clear prompt explains how to open in a standalone browser tab while keeping Username & Password available.)*
3. **Full-Screen Admin Studio Editing Flow**:
   - **Desktop Workspace**: Clean 250px left sidebar listing plain-language modules (`Leads CRM`, `Hero & Brand`, `Contacts & Club`, `Programs`, `Fighting Styles`, `Reviews & Stories`, `FAQs`, `Security & Biometrics`) paired with a top action header (`Publish Live Changes`, `Discard`, `Sign Out`, `Back to Site`).
   - **Mobile Operation**: Sidebar collapses into an easy thumb-scrollable horizontal tab strip above the form so every field remains `>= 44px` tall with comfortable `16px` input sizing.
   - **Unsaved Change Guard**: Editing any text field, list item, or section switch displays a clear save bar at the top and triggers an instant confirmation toast once published live to the public site and AI Coach.

### Visual Identity & Theme

- **Aesthetic Direction**: Utilitarian editorial SaaS studio matching the existing obsidian (`#07080C`) and warm gold (`#E5BE7D`) palette, with full Light/Dark/Auto theme support synced to the main site.
- **Hierarchy & Typography**: Retains the existing `Bricolage Grotesque` display headings, `Plus Jakarta Sans` form labels and body copy, and `JetBrains Mono` with tabular numerals (`tabular-nums`) for timestamps, lead counts, and counters.
- **Layout Discipline**: Flat single-elevation panels with subtle `1px` borders, generous whitespace margins over nested card-in-card clutter, single-line controls, and complete empty/loading/error states for leads and review queues.

---

## 3. Key Product Decisions & Trade-Offs

- **Unified Custom Admin Auth + Dual Lead/Review Persistence**:
  - *Chosen Approach*: Authenticate the Admin Studio via server-verified Username/Password and WebAuthn biometric passkeys, backed by persistent server storage for CMS content, leads, and reviews alongside non-blocking Firestore public cloud backup.
  - *Why*: Switching from Google Sign-In to custom Username/Password + Fingerprint means the browser no longer holds a Google-verified Firebase Admin session. Serving Leads, Reviews, and CMS edits through the authenticated server API ensures Coach Avinash unlocks everything in one login without broken database permissions, while keeping public visitor submissions working smoothly.
  - *Alternatives Considered*: Requiring a second Google Sign-In inside the panel for Leads (rejected because it creates double-login friction).
- **Toggleable Schedule Visibility Rather Than Permanent Deletion**:
  - *Chosen Approach*: Default the `Weekly Batch Schedule` visibility setting to **Off** so it does not appear anywhere on the public site, nav, or mobile dock, while keeping a simple switch inside **Hero & Brand -> Section Visibility** to restore it later.
  - *Why*: Satisfies removing batch timings right now while making it effortless to bring back in one tap whenever Coach Avinash wants to publish schedules again.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture & Data Flow

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    PUBLIC SITE & MOBILE DOCK (LIVE CMS)                 │
│  Reads dynamic CMS config (Hero, Contacts, Programs, Styles, FAQs,      │
│  Stories, Section Toggles with Schedule OFF) + submits Leads & Reviews  │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │                                         │
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│   BACKEND SERVER API ROUTES   │         │   CLOUD FIRESTORE (BACKUP)    │
│ • Public CMS & Lead/Review In │         │ • Public Lead Dropbox         │
│ • Auth: scrypt + Bearer Token │         │ • Published Stories Sync      │
│ • Biometric WebAuthn Verifier │         └───────────────────────────────┘
│ • Admin CMS & CRM Endpoints   │
└───────────────┬───────────────┘
                ▲  (Authorized via in-memory Bearer token)
┌───────────────┴─────────────────────────────────────────────────────────┐
│                 FULL-SCREEN ADMIN STUDIO (RESPONSIVE SHELL)             │
│ ┌─────────────────┐ ┌─────────────────────────────────────────────────┐ │
│ │ Left Tabs       │ │ Active Workspace View                           │ │
│ │ • Leads CRM     │ │ • First-Run Setup / Login / Fingerprint Unlock  │ │
│ │ • Hero & Brand  │ │ • Structured Edit Forms + Unsaved Save Banner   │ │
│ │ • Contacts/Club │ │ • Live Search, Status Filters & CSV Export      │ │
│ │ • Programs      │ │ • Passkey Device Enrollment & Password Change   │ │
│ │ • Styles & FAQs │ │                                                 │ │
│ │ • Security      │ │                                                 │ │
│ └─────────────────┘ └─────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State Mapping

- **Admin Auth Store (Server)**: Stores the claimed admin username, `scrypt` password hash with random per-user salt, and enrolled WebAuthn biometric credentials (credential ID, public key, signature counter, device label, creation date). Server environment variables override claimed fallback credentials when configured.
- **Website Content Store (Server CMS)**: Holds editable objects for Coach Profile & Contacts, Hero & About Copy, 4 KPI Counters, Fighting Styles array, Academy Programs array, FAQs array, Curated Member Stories array, and Section Visibility flags (`showSchedule: false` by default). Also feeds live context into the Gemini AI Coach system prompt so AI replies always match edited programs, contacts, and hidden-schedule status.
- **Leads & Reviews Store**: Captures visitor inquiries (`entry_gate`, `ai_coach`, `contact_form`, `program_card`) and member testimonials cleanly via server endpoints with full status transitions (`new`, `contacted`, `enrolled`, `archived`), private coach notes, CSV export, and review moderation (`pending`, `published`, `rejected`).
- **Interactive Handler Coverage**:
  - *First-Run Claim & Login*: Validates username/password length, blocks setup once claimed, verifies hashes timing-safely, and stores the signed session token strictly in React memory.
  - *Fingerprint Passkey Flow*: Generates single-use short-lived server challenges for WebAuthn platform authenticators (`navigator.credentials.create` / `get`), verifies cryptographic assertions server-side, and handles unsupported or iframe-restricted browsers cleanly.
  - *CMS Form Editing*: Supports inline field edits, adding/removing programs, styles, highlights, and FAQs, switching section toggles, and instant state refresh back into the main app and AI assistant.

### Security Safeguards

- Passwords and optional admin passcodes are salted and hashed with `scrypt` on the server and never stored or compared in plaintext or exposed to client bundles.
- Admin sessions use HMAC-signed `Authorization: Bearer` tokens kept exclusively in client memory (no browser storage tokens), with server-side authentication checks enforced on every admin read and mutation route.
- WebAuthn fingerprint challenges are single-use, cryptographically random, short-lived, and verified strictly server-side alongside input sanitization and size bounds across all CMS and lead forms.
