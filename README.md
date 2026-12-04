# CertiScholar Admin Console (`certischolar-admin`)

[![Portal Role](https://img.shields.io/badge/Role-University_Admin_&_Ops-b91c1c?style=for-the-badge)](https://admin.certischolar.company)
[![React 19](https://img.shields.io/badge/React-19-087ea4?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Governance](https://img.shields.io/badge/Spec-CS--SRS--002_v3.2-2563eb?style=for-the-badge)](https://github.com/SekhSujonHaque2005/certischolar-core/blob/main/BACKEND_ACCEPTANCE.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

`certischolar-admin` is the operational control plane for **University Registrars, Scholarship Administrators, and SREs**. It governs identity verification approvals (including email-triggered document re-upload grants), university staff invitations with 8-character activation codes, scholarship scheme authoring and dual-admin approval (`SchemeLaunchWizard`), policy simulations, cohort ranking seals, CSR agency moderation, and funnel reporting.

---

## Table of Contents

- [Why This Portal Exists](#why-this-portal-exists)
- [Administrative Architecture](#administrative-architecture)
- [Key Capabilities](#key-capabilities)
- [Technology Stack](#technology-stack)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [End-User Manual](#end-user-manual)
- [Project Structure](#project-structure)
- [Verification and Contract Sync](#verification-and-contract-sync)
- [Contributing](#contributing)
- [License](#license)

---

## Why This Portal Exists

University administrators cannot afford silent edits to live scholarship rules or unverified accounts entering review desks. `certischolar-admin` enforces maker-checker governance on scheme changes and eligibility policies, audits every staff invitation and identity approval, and gives operators one dashboard to oversee reviewers, committee panels, and external CSR partners.

---

## Administrative Architecture

```mermaid
flowchart TD
    Admin["University Administrator"] --> Verify["VerificationsQueue (Approve or Request Re-upload Mail)"]
    Admin --> Staff["UsersDirectory (Invite Reviewer / Committee + Send/Resend Code Mail)"]
    Admin --> Launch["SchemeLaunchWizard (proposeSchemeChange + ETag)"]
    Launch --> Gov{"Dual-Admin Approval (or Self-Approval Env)"}
    Gov -->|Published| Catalog["Live Student & Public Catalog"]
    Admin --> Ops["Assign Reviewers & Committee / Seal Policy Rankings / Moderate CSR Agencies"]
```

---

## Key Capabilities

- **Identity Verification Queue (`VerificationsQueue`)**: Inspect uploaded student/staff/agency verification files, view dynamic OCR confidence and calibrated ML risk assessments, approve accounts, or grant one-time re-upload access (automatically queuing a `PRIORITY_CRITICAL` re-upload notification email).
- **Staff Invitations & Resend (`UsersDirectory`, `Resources`)**: Invite university reviewers or committee members with an auto-generated 8-character verification code and one-click `Send / Resend invite mail` action (`resendStaffInvitation`).
- **4-Step `SchemeLaunchWizard`**: Create or repeatedly edit seeded and custom scholarship schemes (`proposeSchemeChange` with ETag locking), upload cover banners (`uploadSchemeBanner`), configure required document checklists, and define custom application steps.
- **Policy Intelligence, Appeals & Funnel Analytics**: Draft eligibility/merit JSON rules, run synthetic fixture simulations, seal cohort rankings (`sealPolicyRanking`), assign cases to review panels, resolve appeals, and moderate external CSR agency listings.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React 19, Vite, Bun |
| UI Components & Charts | Radix UI (`dialog`, `dropdown-menu`, `progress`, `switch`, `tabs`, `tooltip`), Recharts, Lucide React |
| Document Viewer & Styling | `pdfjs-dist`, Framer Motion, Tailwind CSS v4 |
| Code Quality | Oxlint (`oxlint`), OpenAPI-derived `src/workspace/config.json` |

---

## Quick Start

### Prerequisites
- [Bun](https://bun.sh/) (`>= 1.1`)
- Running `certischolar-core` (`http://127.0.0.1:8000`) and `certischolar-auth` (`http://127.0.0.1:8080`)

### Run Locally
```bash
cp .env.example .env
bun install
bun run dev
```
Open `http://localhost:3004`. Vite proxies `/api/v1/` requests to `http://127.0.0.1:8000` (override with `CERTISCHOLAR_CORE_DEV_ORIGIN`).

---

## Environment Variables

| Variable | Description |
| :--- | :--- |
| `VITE_AUTH_PORTAL_URL` | HTTPS Auth gateway origin (`https://auth.certischolar.company`) |
| `VITE_CORE_API_URL` | HTTPS Core REST API origin (`https://...`) in connected deployments |
| `CERTISCHOLAR_CORE_DEV_ORIGIN` | Optional local Core API target for Vite dev proxy |

Dual-admin governance on `certischolar-core` rejects self-approval (`HTTP 403`) on `SchemeChange` proposals unless a second administrator (such as `approver.pilot@certischolar.company`) approves or `SCHEME_SELF_APPROVAL_ALLOWED=true` is configured on Core.

---

## End-User Manual

1. **Approve Onboarding Requests**: Open **Verifications**, inspect the uploaded document and AI risk badge, and click **Approve** or **Request Re-upload** (which unlocks re-upload and sends an email to the user).
2. **Invite University Staff**: Under **Staff and departments**, run **Invite staff member & send email**; use **Send / Resend invite mail** on any `PENDING` invite to deliver or refresh the 8-character verification code.
3. **Launch or Edit Scholarships**: Open the **Scheme Launch Wizard**, select an existing seeded scheme (or start a new code), configure benefits, eligibility rules, required documents, and custom questions, and submit via **Scholarship governance**.
4. **Assign & Govern Applications**: Open **Application operations** to assign reviewers and two committee members per case, or manage rankings under **Policy intelligence**.

---

## Project Structure

```text
certischolar-admin/
├── public/                 # Favicon and static assets
├── src/
│   ├── workspace/
│   │   ├── SchemeLaunchWizard.jsx  # 4-step scholarship authoring & ETag edit wizard
│   │   ├── VerificationsQueue.jsx  # Identity verification review & re-upload grants
│   │   ├── UsersDirectory.jsx      # Staff directory and access controls
│   │   ├── Overview.jsx            # Institutional KPIs and funnel telemetry
│   │   ├── Resources.jsx           # Governance actions, invites, rankings, reports
│   │   ├── config.json             # Admin-scoped OpenAPI schema & navigation
│   │   └── ui/                     # AgentProgress, DropUploadField, RadixUI
├── .env.example            # Runtime origin config template
├── package.json            # dev (--port 3004), build, lint, preview
└── vite.config.js          # Vite + /api/v1 proxy config
```

---

## Verification and Contract Sync

```bash
bun run lint
bun run build
```

When backend admin endpoints change in [certischolar-api.yaml](https://github.com/SekhSujonHaque2005/certischolar-core/blob/main/contracts/openapi/v1/certischolar-api.yaml), synchronize from the root workspace:

```bash
python scripts/portals/sync.py
bun test scripts/portals/tests
```

---

## Contributing

1. Ensure `SchemeLaunchWizard.jsx` calls `proposeSchemeChange` (with current `ETag` when editing) and keeps required document normalization aligned with Core validators.
2. Validate every `call('<operationId>', ...)` call against `src/workspace/config.json`.
3. Run `bun run lint` and `bun run build` before committing.

---

## License

Released under the [MIT License](LICENSE). See the root [CertiScholar Workspace README](https://github.com/SekhSujonHaque2005/workspace-CertiScholar-) for sibling services.
