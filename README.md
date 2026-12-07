# Asset Guard — AI Retail Gondola & Store Asset Auditing Platform

> [!IMPORTANT]
> **Temporary Customer Shared Repository (CSR) Notice**
> This repository is provided as a temporary customer collaboration workspace under `cloud-gtm` and is scheduled to expire on **2026-12-26** (see `METADATA.json`). Please clone or mirror the codebase into your organization's own version control system before the expiration date.

> [!NOTE]
> **Reference Implementation Disclaimer (`AS-IS`)**
> This software is provided **AS-IS** under the [Apache 2.0 License](LICENSE) for reference, prototyping, and acceleration purposes. Before deploying to production, review authentication, Firestore security rules (`firestore.rules`), IAM policies, and operational hardening in accordance with your organization's security standards.

---

## Overview

**Asset Guard** (`asset-guard-app`) is a full-stack, multimodal AI auditing platform built for physical retail store operations (fixture inventory, gondola compliance, and Share-of-Shelf analytics) running on **Google Cloud Run**, **Vertex AI (Gemini 3.7 Flash)**, **Google ADK 2.0**, **Cloud Storage**, **Eventarc**, **BigQuery**, and **Firestore**.

### Core Capabilities

- **Offline-First Retail PWA (React 19 + Vite + Tailwind + TypeScript):** Captures store photos and aisle walkthrough videos from mobile or desktop browsers with IndexedDB (`pwaStorage.ts`) and Service Worker (`public/sw.js`) media caching and automatic background synchronization.
- **On-Device Edge Pre-Processing (`src/lib/wasm/`):** Runs low-latency client-side quality checks and compression before cloud upload:
  - **Laplacian Variance Blur Detector** (`blurDetector.ts`, `focusBlurProcessor.ts`) to reject motion-blurred captures.
  - **LiteRT Heuristic Shelf Detector** (`liteRtShelfDetector.ts`) to validate framing and lighting.
  - **Scene-Change Video Keyframe Extractor** (`videoKeyframeExtractor.ts`) to extract up to 8 sharp frames from store aisle videos.
  - **Client WebP Image Compressor** (`imageCompressor.ts`) to optimize uploads before transferring to Cloud Storage.
- **Google ADK 2.0 Multimodal Auditor (`src/server/agent/`):** Uses `@google/adk` (`LlmAgent` + `InMemoryRunner`) with **Gemini 3.7 Flash** (`gemini-3.7-flash`, `THINKING_BUDGET=2048` on Vertex AI `global` endpoint) and three analytical `FunctionTool`s:
  - `lookup_product_dictionary` — validates detected fixtures (`Gôndola Alta`, `Gôndola Média`, `Gôndola Baixa`, `Arara Cruz`, `Cestão Aramado`, `Prateleiras`, `Tablado de Pilhas e Promoções`) against the approved catalog (`data/dictionary.json` / Firestore).
  - `evaluate_compliance` — enforces auditing rules including **RN-02 (minimum 30% visibility threshold)**, AI confidence thresholds (`>= 60%`), and automatic **foreground vs. background isolation** (`APROVADO` vs. `DESCARTE_FUNDO` / `REJEITADO_IA`).
  - `calculate_share_of_shelf` — computes linear shelf area occupancy (`Share of Shelf %`) by brand and category from normalized bounding boxes (`[ymin, xmin, ymax, xmax]`).
- **Interactive Calibration Canvas & Human-in-the-Loop ("Prova Real"):** Immediately after capture (or when selecting any card), opens `AssetDetailModal` with **Bokeh Focus mode** (`Foco Bokeh`), interactive **Bounding Box calibration** (`Calibrar Caixa` / `BoundingBoxEditor.tsx`), full technical metadata, and one-click HITL approval, re-upload request, or discard controls.
- **Direct GCS V4 Signed URL Uploads & Eventarc Async Pipeline:** Uploads compressed WebP media directly from the browser to `gs://<GCS_BUCKET_NAME>/auditoria_pdv/` via 15-minute V4 Signed URLs (`/api/uploads/sign-url` → `PUT` → `/api/uploads/confirm`), and also supports asynchronous Eventarc triggers (`google.cloud.storage.object.v1.finalized` delivered to `POST /` and `POST /api/events`), plus an optional standalone worker (`cloud-run/audit-worker/`).
- **BigQuery Analytics Console & Admin Governance:** Embeds a live deduplicated BigQuery inventory explorer (`QUALIFY ROW_NUMBER() OVER (PARTITION BY asset_id ORDER BY timestamp DESC) = 1`), read-only `SELECT` SQL playground with preset queries, Admin inline editing (DML `UPDATE` with automatic append-only fallback for streaming buffer rows), semantic vector search (`text-embedding-004`), CSV export, and RBAC governance for stores, profiles, and operators.

---

## Application Views & Navigation (6 Tabs)

The SPA uses role-based tab visibility (`UserProfile.allowedTabs`) across six primary modules:

| Tab (UI Label) | Primary Audience | Key Functionality |
| :--- | :--- | :--- |
| **Ingestão** (`ingestao`) | Field Operators, Auditors, Managers | Operator/store/sector binding, live device camera capture, drag-and-drop photo/video upload, client-side Edge quality checks & WebP compression, and automatic post-upload AI audit modal. |
| **Painel** (`dashboard`) | Auditors, Managers, Admins | KPI summary cards (total units, average AI confidence, pending calibration count, GCP sync rate), category distribution bars, exact & semantic vector search, multi-facet filters (store, operator, profile, date, condition, sector), and asset gallery with Bokeh bounding-box previews. |
| **BigQuery** (`bigquery`) | Engineers, Admins | Live view of `<project>.gcp_auditoria.gondolas_inventario` with canonical schema/DDL drawer, interactive read-only SQL `SELECT` runner (`1º Plano ≥30%`, `Agrupar Categorias`, `Filtrar Descartes`), Table/JSON toggle, and inline Admin Edit Mode (`DML UPDATE` + streaming-buffer append fallback). |
| **Laudos** (`reports`) | Auditors, Managers, Engineers | Consolidated audit table filtered by store, operator, or date, one-click UTF-8 BOM **CSV Export**, and the embedded **Approved Fixture Dictionary** viewer. |
| **Guia** (`guide`) | All Store Roles | Quick operational 3-step guide, acceptance & precision rules (video sampling, capture alerts, RN-02 `>= 30%` visibility rule, human calibration), and operator FAQ (including Parallel Box Decoding explanation). |
| **Admin** (`admin`) | Administrators (`isAdmin`) | Real-time PWA & IndexedDB sync status (`Conexão & PWA`), physical store CRUD (`Lojas`), RBAC profile management (`Perfis`), user registry (`Usuários`), and system safety logs. |

---

## Architecture

```mermaid
flowchart LR
    PWA["Retail PWA<br/>(React 19 + Edge WASM/LiteRT)<br/>WebP Compression & Offline Queue"]

    subgraph GCP["Google Cloud Platform"]
        IAP["Identity-Aware Proxy (IAP)<br/>or IAM Auth"]
        CR["Cloud Run v2<br/>asset-guard-app<br/>(Express + TypeScript + ADK 2.0)"]
        GCS["Cloud Storage<br/>gs://asset-guard-media-&lt;project&gt;<br/>(auditoria_pdv/*)"]
        EA["Eventarc Trigger<br/>storage.object.v1.finalized"]
        VAI["Vertex AI (global)<br/>Gemini 3.7 Flash<br/>+ text-embedding-004"]
        BQ["BigQuery<br/>gcp_auditoria.gondolas_inventario<br/>(DAY partitioned, clustered)"]
        FS["Firestore Native<br/>(Dictionary & Sessions)"]
    end

    PWA -- "HTTPS (UI, API & V4 Signed URL req)" --> IAP --> CR
    PWA -- "Direct PUT (V4 Signed URL)" --> GCS
    CR -- "Stream / Store Media" --> GCS
    GCS -- "CloudEvent" --> EA -- "POST / (OIDC)" --> CR
    CR -- "ADK 2.0 Multimodal Inference" --> VAI
    CR -- "Streaming Insert / DML UPDATE / SQL" --> BQ
    CR -- "Catalog & Session Sync (opt-in)" --> FS
```

For a deeper technical breakdown of request flows, ADK tools, BigQuery schema, RBAC permissions, IAM model, and security hardening, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Repository Structure

```text
.
├── server.ts                         # Express entry point (API, Eventarc receiver, GCS media proxy, SPA static server)
├── Dockerfile                        # Multi-stage production container build (Node 20 Alpine)
├── cloudbuild.yaml                   # Cloud Build pipeline for Artifact Registry
├── package.json                      # Frontend + backend scripts and dependencies
├── firebase-applet-config.json       # Placeholder Firebase Web config (replace with your project values if using Firestore/SSO)
├── firebase-applet-config.json.example
├── firebase-blueprint.json           # Firestore entity schema blueprint
├── firestore.rules                   # Firestore security rules (harden before production)
├── .env.sample                       # Environment variable template for local development
├── public/                           # PWA manifest, Service Worker (sw.js), and icons
├── data/                             # Local seed & fallback JSON data (dictionary, admin config, sample records)
├── src/
│   ├── App.tsx                       # Main React SPA shell (6 tabs + CSV export + modal orchestration)
│   ├── components/                   # UI views (Upload, AssetsGrid, AssetDetailModal, BoundingBoxEditor, BigQueryConsole, AdminGovernancePanel)
│   ├── lib/wasm/                     # On-device blur detection, LiteRT shelf heuristic, video keyframe extractor, WebP compressor
│   ├── services/                     # Offline IndexedDB storage, PWA sync, realtime audit sync
│   └── server/
│       ├── agent/                    # Google ADK 2.0 AssetGuardAuditor agent + FunctionTools
│       ├── config/                   # GCP SDK & path configuration
│       ├── controllers/              # REST & V4 Signed URL upload controllers
│       ├── middlewares/              # RBAC and Multer upload middleware
│       ├── routes/                   # Modular Express routers (API + Eventarc)
│       └── services/                 # Gemini, BigQuery, GCS, Firestore dictionary, asset & job services
├── cloud-run/audit-worker/           # Optional standalone Eventarc Cloud Run worker
├── terraform/                        # Complete IaC for GCP provisioning and teardown
│   ├── main.tf                       # Providers, local backend (GCS backend example included)
│   ├── variables.tf                  # Configurable parameters (project_id, region, security & teardown flags)
│   ├── apis.tf                       # Required Google Cloud APIs
│   ├── iam.tf                        # Least-privilege asset-guard-sa + IAM roles + token creator
│   ├── registry.tf                   # Artifact Registry Docker repository
│   ├── storage.tf                    # GCS media bucket (uniform access, public access prevention, versioning)
│   ├── bigquery.tf                   # BigQuery dataset + partitioned/clustered table
│   ├── firestore.tf                  # Optional Firestore Native (default) database
│   ├── services.tf                   # Cloud Build trigger + Cloud Run v2 service + opt-in public IAM
│   ├── eventarc.tf                   # GCS -> Cloud Run Eventarc trigger
│   ├── firebase_auth.tf              # Opt-in Identity Platform & Google/Microsoft SSO providers
│   ├── outputs.tf                    # Deployment outputs
│   ├── schemas/gondolas_inventario.json
│   └── terraform.tfvars.example
├── scripts/
│   ├── deploy.sh                     # Idempotent end-to-end Terraform provisioning script
│   └── destroy.sh                    # Safe Terraform teardown script (with stateless gcloud fallback)
└── docs/
    └── ARCHITECTURE.md               # Detailed system architecture, schema, E2E verification, and security guide
```

---

## API Reference

| Method & Endpoint | Auth / Role | Description |
| :--- | :--- | :--- |
| `GET /api/gcp-config` | Authenticated | Returns active GCP project, GCS bucket, BigQuery dataset/table, and Vertex AI auth mode. |
| `GET /api/assets` | Authenticated | Lists audited assets and triggers background cloud sync for pending items. |
| `GET /api/assets/:id` | Authenticated | Fetches a single asset record by ID. |
| `DELETE /api/assets/:id` | Authenticated | Deletes an asset record (idempotent). |
| `POST /api/upload-and-identify` | Authenticated | Accepts multipart media upload (`file`), uploads to GCS, runs ADK/Gemini audit, and persists to BigQuery. |
| `POST /api/uploads/sign-url` | Authenticated | Generates a 15-minute V4 GCS Signed URL (`PUT`) for direct browser uploads. |
| `POST /api/uploads/confirm` | Authenticated | Confirms a direct GCS upload (`AST-GCS-*`), runs Gemini 3.7 Flash multimodal auditing, and inserts rows into BigQuery. |
| `GET /api/jobs/:jobId` | Authenticated | Polls asynchronous upload/audit job status. |
| `POST /api/assets/:id/update-metadata` | Authenticated | Updates asset metadata and calibrated bounding boxes from HITL review. |
| `POST /api/assets/:id/prova-real/manual` | Authenticated | Records manual human-in-the-loop audit approval, re-upload request, or discard decision. |
| `POST /api/assets/:id/sync-cloud` | Authenticated | Syncs a single asset's media and analytics row to GCS/BigQuery. |
| `POST /api/assets/sync-all-cloud` | Authenticated | Batch-syncs all pending local assets to GCS/BigQuery. |
| `POST /api/semantic-search` | Authenticated | Runs vector similarity search over assets using `text-embedding-004`. |
| `GET /api/bq-rows` | Authenticated | Queries deduplicated rows from BigQuery (`QUALIFY ROW_NUMBER()`) with normalized ISO timestamps. |
| `PUT /api/bq-rows/:assetId` | Admin | Updates a BigQuery row via DML `UPDATE` (with append-only fallback for streaming buffer rows). |
| `POST /api/bq-query` | Authenticated | Executes read-only `SELECT` SQL queries against the canonical inventory table with normalized timestamp serialization. |
| `GET /api/pretrained-dictionary` | Authenticated | Lists approved retail fixture/asset categories and calibration rules. |
| `POST /api/pretrained-dictionary` | Authenticated | Creates or updates a dictionary category. |
| `DELETE /api/pretrained-dictionary/:category` | Authenticated | Deletes a dictionary category. |
| `GET /api/admin/stores` | Authenticated | Lists registered physical store units. |
| `GET /api/admin/config` | Authenticated | Returns governance configuration (filtered by role). |
| `POST /api/admin/stores\|profiles\|users` | `adminOnly` | Creates stores, RBAC profiles, or operator records. |
| `DELETE /api/admin/stores\|profiles\|users/:id` | `adminOnly` | Deletes stores, RBAC profiles, or operator records. |
| `POST /api/reset` | `adminOnly` | Resets local runtime datasets. |
| `GET /uploads/:filename` | Authenticated | Serves local media or transparently streams from `gs://<GCS_BUCKET_NAME>/auditoria_pdv/`. |
| `POST /` & `POST /api/events` | Eventarc OIDC | Receives `google.cloud.storage.object.v1.finalized` CloudEvents for autonomous background audits (`AST-EVT-*`). |

---

## Provisioning & Teardown (Terraform)

### Prerequisites

1. **Google Cloud Project** with Billing enabled and IAM permissions to enable APIs and create Cloud Run, Cloud Build, Artifact Registry, GCS, BigQuery, Firestore, Eventarc, and IAM resources (e.g., `roles/owner` or scoped admin roles).
2. **Installed CLIs:**
   - [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install)
   - [Terraform (`>= 1.5.0`)](https://developer.hashicorp.com/terraform/install)
3. **Authenticate both `gcloud` and Application Default Credentials (ADC):**

```bash
gcloud auth login
gcloud auth application-default login
gcloud config set project YOUR_PROJECT_ID
```

4. *(Optional — Only if enabling Firestore or Firebase SSO)* Copy `firebase-applet-config.json.example` values into `firebase-applet-config.json` and fill in your Firebase Web App credentials before building the container.

---

### Option 1: Automated One-Command Provisioning (`scripts/deploy.sh`)

Run the idempotent deployment script from the repository root. It initializes Terraform, builds and pushes the multi-stage Docker image via Cloud Build, and provisions every GCP resource:

```bash
chmod +x scripts/deploy.sh scripts/destroy.sh

# Preview the Terraform execution plan first (no changes applied)
./scripts/deploy.sh --project YOUR_PROJECT_ID --region us-central1 --plan-only

# Provision the complete environment (Cloud Run requires IAM/IAP auth by default)
./scripts/deploy.sh --project YOUR_PROJECT_ID --region us-central1
```

#### Useful Deployment Flags

- `--region us-east1` — Deploy in an alternative region (e.g., `us-east1` for lower compute/network costs or `southamerica-east1` for São Paulo data residency).
- `--skip-firestore-db` — Skip creating the `(default)` Firestore database if your project already has one.
- `--enable-firestore` — Set `ENABLE_FIRESTORE=true` on Cloud Run (requires valid `firebase-applet-config.json`).
- `--image-tag <TAG>` — Deploy a pre-built Artifact Registry image tag and skip the Cloud Build step.
- `--allow-unauthenticated` — Explicitly grant `roles/run.invoker` to `allUsers` (only for isolated non-production demos; **keep disabled in production** and front Cloud Run with IAP).
- `--auto-approve` — Apply without interactive confirmation (useful for CI/CD).

---

### Option 2: Direct Terraform Workflow

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars and set your project_id and desired options

terraform init
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```

---

### Accessing the Deployed Service Securely

By default (`allow_unauthenticated = false`), Cloud Run **blocks unauthenticated internet traffic**.

1. **Test via authenticated local proxy (recommended for browser verification):**

```bash
gcloud run services proxy asset-guard-app \
  --region=us-central1 \
  --project=YOUR_PROJECT_ID
# Opens http://127.0.0.1:8080 authenticated with your GCP identity
```

2. **Test the API via `curl` with an IAM identity token:**

```bash
SERVICE_URL="$(terraform -chdir=terraform output -raw cloud_run_url)"
curl -H "Authorization: Bearer $(gcloud auth print-identity-token)" \
  "${SERVICE_URL}/api/gcp-config"
```

3. **Production Browser Access:** Front the Cloud Run service with **Identity-Aware Proxy (IAP)** or an External HTTPS Load Balancer with IAP + Cloud Armor so only authorized corporate users can reach the SPA and APIs.

---

### Destroying the Environment (Clean Teardown)

To remove all provisioned resources and stop all ongoing charges:

#### Option 1: Automated Teardown Script (`scripts/destroy.sh`)

```bash
# Interactive teardown (prompts you to confirm the project ID)
./scripts/destroy.sh --project YOUR_PROJECT_ID --region us-central1

# Non-interactive CI teardown
./scripts/destroy.sh --project YOUR_PROJECT_ID --region us-central1 --auto-approve
```

**Data-preservation and fallback flags:**
- `--keep-bucket-contents` — Prevents deleting a non-empty Cloud Storage bucket (`force_destroy_bucket = false`).
- `--keep-bq-contents` — Prevents deleting BigQuery tables containing audit data (`delete_bq_contents_on_destroy = false`).
- `--keep-firestore` — Abandons the Firestore database in Terraform state instead of deleting it (`firestore_deletion_policy = "ABANDON"`).
- `--force-gcloud-cleanup` — Stateless fallback that removes resources directly via `gcloud` / `bq` if your local `terraform.tfstate` file was lost.

#### Option 2: Direct Terraform Destroy

```bash
cd terraform
terraform destroy -var-file=terraform.tfvars
```

> [!NOTE]
> Enabled Google Cloud APIs (`disable_on_destroy = false`) are intentionally left enabled during teardown so other workloads in the same GCP project are not disrupted.

---

## Local Development & Verification

```bash
# 1. Install dependencies (Node.js 20+ recommended)
npm ci

# 2. Configure local environment variables
cp .env.sample .env
# Edit .env with your GCP_PROJECT_ID, GCS_BUCKET_NAME, and optional settings

# 3. Start Express + Vite dev server (http://localhost:3000)
npm run dev

# 4. Type-check and produce production bundle (dist/ + dist/server.cjs)
npm run lint
npm run build
```

When running locally without GCP credentials configured, the backend gracefully falls back to local JSON fixtures in `data/` so you can inspect the UI, Bounding Box Editor, and BigQuery simulation console offline.

### CI & End-to-End Verification Checklist

Every pull request automatically validates:
1. **Secret Scanning:** Gitleaks OSS CLI (`guardrails/gitleaks`).
2. **Shell Scripts:** `shellcheck -x scripts/*.sh` (`guardrails/shellcheck`).
3. **Infrastructure as Code:** `terraform fmt -check -recursive`, `terraform init -backend=false`, and `terraform validate` (`guardrails/terraform`).
4. **Application Build & Type Safety:** `npm ci`, `npm run lint` (`tsc --noEmit`), and `npm run build` (`vite build` + `esbuild` bundle).
5. **Post-Deployment Browser Smoke Test:** Sign in via the operator modal, verify all 6 tabs (`Ingestão`, `Painel`, `BigQuery`, `Laudos`, `Guia`, `Admin`), run a read-only `SELECT` in the BigQuery Console, upload a sample retail aisle photo to validate WebP compression → GCS V4 Signed URL PUT → Gemini 3.7 Flash foreground/background segmentation (`APROVADO` vs. `DESCARTE_FUNDO`), and clean up the test record via `DELETE /api/assets/:id`.

---

## License

Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for full terms.
