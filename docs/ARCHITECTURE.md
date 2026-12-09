# Asset Guard — Technical Architecture & Operations Guide

This document details the internal architecture, AI agent pipeline, SPA RBAC model, data model, IAM model, end-to-end verification behavior, and operational guardrails of **Asset Guard** (`asset-guard-app`).

---

## 1. High-Level System Components

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Client PWA** | React 19, Vite 6, Tailwind CSS 4, TypeScript, Service Worker (`public/sw.js`), IndexedDB (`src/services/pwaStorage.ts`) | Mobile-friendly retail capture UX across 6 tabs (`Ingestão`, `Painel`, `BigQuery`, `Laudos`, `Guia`, `Admin`), offline upload queue, cached GCS media playback, interactive Bokeh/Bounding Box editor, BigQuery SQL console, CSV reporting, and Admin Governance UI. |
| **On-Device Edge AI** | Web Canvas / TypedArray / WASM (`src/lib/wasm/`) | Client-side quality gates prior to upload: Laplacian variance blur scoring (`DEFAULT_BLUR_THRESHOLD = 95`), LiteRT heuristic shelf/lighting check, scene-change video keyframe extraction (`sceneThreshold = 0.35`, `maxKeyframes = 8`), and client WebP compression (`imageCompressor.ts`). |
| **Backend API & Proxy** | Node.js 20, Express 4, Multer, TypeScript bundled to `dist/server.cjs` via `esbuild` | Serves compiled SPA assets, exposes `/api/*` REST endpoints, generates V4 GCS Signed URLs, normalizes BigQuery `TIMESTAMP` objects to ISO-8601 strings, streams GCS media through same-origin `/uploads/:filename`, and receives Eventarc CloudEvents at `POST /` and `POST /api/events`. |
| **Agentic Vision Engine** | Google ADK 2.0 (`@google/adk`), `@google/genai`, Vertex AI **Gemini 3.7 Flash** (`global` endpoint) | Structured multimodal fixture & shelf detection with `THINKING_BUDGET=2048`, Parallel Box Decoding (bounding box coordinates emitted first), foreground/background depth isolation, safety filters, and vector embeddings (`text-embedding-004`). |
| **Media Lake** | Google Cloud Storage (`gs://asset-guard-media-<project>/auditoria_pdv/`) | Immutable object storage with versioning, uniform bucket-level access, enforced public access prevention, and CORS configured for V4 Signed URL browser uploads. |
| **Analytical Warehouse** | Google BigQuery (`<project>.gcp_auditoria.gondolas_inventario`) | Partitioned (`DAY` on `timestamp`) and clustered (`store_id, sku_category, brand`) canonical inventory table supporting streaming inserts, DML `UPDATE`, and deduplicated reads. |
| **Operational State** | Cloud Firestore Native (`(default)`) | Opt-in (`ENABLE_FIRESTORE=true`) persistence for the approved product/fixture dictionary (`asset_dictionary`) and corporate operator sessions (`user_sessions`). |
| **Async Orchestration** | Eventarc (`gcs-media-finalized-trigger`) + Pub/Sub | Listens for `google.cloud.storage.object.v1.finalized` events on the media bucket and invokes Cloud Run with OIDC authentication using `asset-guard-sa`. |

---

## 2. End-to-End Request Flows

### Flow A: Direct Browser WebP Compression + V4 Signed URL Upload (Default PWA Flow)
1. Operator captures a photo or video in **Ingestão** (`AssetUploadSection.tsx`).
2. Edge processors run in-browser: Laplacian sharpness check (`blurDetector.ts`), LiteRT heuristic framing check (`liteRtShelfDetector.ts`), and WebP compression (`imageCompressor.ts`).
3. Client requests a 15-minute V4 Signed URL via `POST /api/uploads/sign-url` (signed via IAM Credentials API using `asset-guard-sa`).
4. Client uploads the `.webp` media directly to `gs://<GCS_BUCKET_NAME>/auditoria_pdv/<hash>.webp` via HTTP `PUT` (bypassing Cloud Run payload limits).
5. Client calls `POST /api/uploads/confirm`. The server downloads the GCS object, tags metadata `auditedBy=direct_upload` (preventing duplicate Eventarc execution), runs Vertex AI **Gemini 3.7 Flash** (`global` endpoint) with the approved fixture dictionary, and persists each detected unit (`AST-GCS-*`) to BigQuery (`gondolas_inventario`).
6. Foreground units meeting visibility `>= 30%` are marked `APROVADO`; distant background aisle shelves (`isForeground === false` or visibility `< 30%`, rule **RN-02**) are automatically isolated as `DESCARTE_FUNDO` so they do not pollute primary store counts.
7. The SPA immediately opens `AssetDetailModal`, rendering color-coded bounding boxes, `Foco Bokeh` isolation, interactive `Calibrar Caixa` editing, and one-click HITL actions (`Aprovar`, `Solicitar Re-upload`, `Descartar`).

### Flow B: Multipart Direct Upload (`POST /api/upload-and-identify`)
Used as a fallback when direct GCS V4 Signed URLs are unavailable (e.g., local offline emulation): Express accepts multipart uploads via Multer, persists to GCS (with `auditedBy=app`) or local `uploads/`, invokes Gemini 3.7 Flash + embeddings (`text-embedding-004`), and writes to BigQuery / local JSON cache.

### Flow C: Eventarc Autonomous Background Audit (`POST /` and `POST /api/events`)
When media is dropped directly into `gs://<GCS_BUCKET_NAME>/auditoria_pdv/` outside the web UI (e.g., batch ingestion or mobile sync tools):
1. Cloud Storage emits a `google.cloud.storage.object.v1.finalized` CloudEvent via Eventarc to Cloud Run (`POST /`).
2. `src/server/routes/eventarcRoutes.ts` enforces idempotency via an in-flight set, existing asset lookup, and GCS custom metadata (`auditedBy`).
3. It runs `runAuditAgent()` (Google ADK 2.0 `AssetGuardAuditor` + tools), tags the object `auditedBy=eventarc`, and inserts detected rows (`AST-EVT-*`) into BigQuery.
4. On HTTP `429` / `RESOURCE_EXHAUSTED`, the handler returns `202 Accepted` to prevent infinite Eventarc retry loops.

### Flow D: Admin Inline Edit & Hybrid BigQuery Synchronization (`PUT /api/bq-rows/:assetId`)
1. Admin edits any field inside the **BigQuery** Console UI (`BigQueryConsole.tsx`).
2. `src/server/services/bigQueryService.ts` attempts a parameterized BigQuery DML `UPDATE` against `gondolas_inventario`.
3. If the target row is still inside the BigQuery Streaming Buffer (where DML `UPDATE` is temporarily disallowed), the service automatically falls back to inserting an append-only revision row with a newer `timestamp`.
4. Read endpoints (`GET /api/bq-rows` and `POST /api/bq-query`) apply `QUALIFY ROW_NUMBER() OVER (PARTITION BY asset_id ORDER BY timestamp DESC) = 1` and normalize `@google-cloud/bigquery` `BigQueryTimestamp` wrapper objects (`{ value: "..." }`) into standard ISO-8601 strings so frontend date filters and tables never encounter `Invalid Date`.

### Optional Standalone Worker (`cloud-run/audit-worker/`)
The repository also includes a minimal standalone Eventarc worker under `cloud-run/audit-worker/` (`worker.ts`, `Dockerfile`, `package.json`) if your architecture requires decoupling asynchronous Eventarc processing into a separate Cloud Run service from the main web/API container. By default, `terraform/eventarc.tf` routes Eventarc events directly to `asset-guard-app` (`POST /`) to minimize operational footprint.

---

## 3. Google ADK 2.0 Agent & Tools (`src/server/agent/`)

The `AssetGuardAuditor` (`LlmAgent` in `src/server/agent/auditAgent.ts`) wraps three Zod-validated `FunctionTool` definitions:

| Tool Name | Source File | Logic & Business Rules |
| :--- | :--- | :--- |
| `lookup_product_dictionary` | `src/server/agent/tools/dictionaryTool.ts` | Loads approved store fixture categories (`Gôndola Alta`, `Gôndola Média`, `Gôndola Baixa`, `Arara Cruz`, `Cestão Aramado`, `Prateleiras`, `Tablado de Pilhas e Promoções`), reference dimensions, typical aisles, and visual cues from Firestore (or `data/dictionary.json` fallback). |
| `evaluate_compliance` | `src/server/agent/tools/complianceTool.ts` | Enforces auditing compliance: rejects background objects (`isForeground === false` or `plane === "background"` → `DESCARTE_FUNDO`), rejects visibility `< 30%` (**RN-02** → `REJEITADO_IA`), flags confidence `< 60%` for human review, and routes compliant foreground items to BigQuery (`APROVADO`). |
| `calculate_share_of_shelf` | `src/server/agent/tools/shareOfShelfTool.ts` | Computes geometric bounding box areas `(ymax - ymin) * (xmax - xmin)` across compliant foreground items to produce brand and category `sharePercentage` breakdowns and identify the dominant brand. |

---

## 4. SPA Role-Based Access Control (RBAC Profiles)

Default system profiles defined in `src/types/user.ts` and `data/admin_config.json` control tab visibility:

| Profile ID | Role Label | `isAdmin` | Allowed Tabs |
| :--- | :--- | :---: | :--- |
| `admin` | `Administrador Geral` | `true` | `ingestao`, `dashboard`, `bigquery`, `reports`, `guide`, `admin` |
| `engenheiro` | `Engenheiro de Processos` | `false` | `ingestao`, `dashboard`, `bigquery`, `reports`, `guide` |
| `auditor` | `Auditor Patrimonial` | `false` | `ingestao`, `dashboard`, `reports`, `guide` |
| `gerente` | `Gerente de Loja` | `false` | `ingestao`, `dashboard`, `reports`, `guide` |
| `operador` | `Operador de Campo` | `false` | `ingestao`, `guide` |

---

## 5. Data Model

### BigQuery Canonical Table (`gondolas_inventario`)
Defined in `terraform/schemas/gondolas_inventario.json`, partitioned by `DAY(timestamp)` and clustered by `store_id, sku_category, brand`:

| Column | Type | Mode | Description |
| :--- | :--- | :--- | :--- |
| `audit_id` | `STRING` | `REQUIRED` | Unique audit session identifier |
| `asset_id` | `STRING` | `REQUIRED` | Unique detected asset identifier (deduplication key) |
| `timestamp` | `TIMESTAMP` | `REQUIRED` | Partitioning timestamp (UTC; serialized to ISO-8601 by API controllers) |
| `store_id` | `STRING` | `NULLABLE` | Physical store code/name |
| `store_section` | `STRING` | `NULLABLE` | Store department / aisle |
| `sku_category` | `STRING` | `NULLABLE` | Approved fixture or SKU category |
| `brand` | `STRING` | `NULLABLE` | Detected brand name |
| `quantity` | `INTEGER` | `NULLABLE` | Volumetric count |
| `condition_status` | `STRING` | `NULLABLE` | Physical condition (`excelente`, `bom`, `regular`, `ruim`) |
| `visibility_percentage` | `NUMERIC` | `NULLABLE` | Visibility score (`0`–`100`) |
| `bounding_box` | `STRING` | `NULLABLE` | JSON array `[ymin, xmin, ymax, xmax]` (0–1000) |
| `gcs_image_uri` | `STRING` | `NULLABLE` | Immutable GCS URI (`gs://...`) |
| `manual_correction_flag` | `BOOLEAN` | `NULLABLE` | `true` if adjusted by a human reviewer (HITL) |
| `poor_capture_alert` | `STRING` | `NULLABLE` | Quality warning if blurred/dark/occluded |
| `spatial_calibration` | `STRING` | `NULLABLE` | Dimensional estimation rationale |
| `audited_by` | `STRING` | `NULLABLE` | AI model ID or human auditor identifier |
| `audit_status` | `STRING` | `NULLABLE` | Final status (`aprovado`, `descartado`, `pendente`) |

### Firestore Blueprint (`firebase-blueprint.json`)
- `asset_dictionary`: Approved fixture categories, height ranges, reference dimensions, visual cues, and visibility rules.
- `user_sessions`: Operator identity, assigned store context, role, and last login timestamp.

---

## 6. Security, IAM & Production Hardening

### Dedicated Service Account (`asset-guard-sa`)
Terraform provisions `asset-guard-sa@<project_id>.iam.gserviceaccount.com` with only the roles required by the runtime:
- `roles/aiplatform.user` — Invoke Vertex AI Gemini and embedding endpoints.
- `roles/bigquery.dataEditor` & `roles/bigquery.jobUser` — Insert rows, run DML updates, and execute queries.
- `roles/storage.objectAdmin` — Read/write audited media objects in the project bucket.
- `roles/datastore.user` — Read/write Firestore dictionary and sessions.
- `roles/eventarc.eventReceiver` — Receive Eventarc CloudEvents.
- `roles/logging.logWriter` — Emit structured HTTP/audit logs to Cloud Logging.
- `roles/iam.serviceAccountTokenCreator` (scoped to `asset-guard-sa` itself) — Sign V4 GCS Signed URLs without exporting static JSON keys.
- `roles/run.invoker` (on `asset-guard-app` only) — Allows Eventarc to deliver authenticated CloudEvents to Cloud Run.

### Pre-Production Security Checklist
1. **Keep Cloud Run Authenticated:** `allow_unauthenticated` defaults to `false`. Put **Identity-Aware Proxy (IAP)** in front of Cloud Run (via External HTTPS Load Balancer or Cloud Run IAP integration) for browser access.
2. **Harden Application RBAC (`src/server/middlewares/authMiddleware.ts`):** The reference middleware accepts role headers (`x-user-role` / simple Bearer role tags) for rapid prototyping. In production, verify cryptographically signed IAP JWTs (`x-goog-iap-jwt-assertion`) or Firebase Auth ID tokens (`firebase-admin`) server-side.
3. **Restrict Firestore Rules (`firestore.rules`):** The prototype ruleset allows open read/write (`allow read, write: if true;`). Before enabling Firestore in production, replace it with authenticated `request.auth != null` and custom-claim role checks.
4. **Restrict GCS Bucket CORS:** Narrow `cors.origin` in `terraform/storage.tf` from `["*"]` to your production application domain.
5. **Remote Terraform State:** Migrate `backend "local"` in `terraform/main.tf` to a versioned, CMEK/IAM-protected GCS bucket for multi-engineer CI/CD pipelines.

---

## 7. FinOps & Regional Guidance

- **Scale-to-Zero by Default:** `min_instances = 0` ensures zero idle Cloud Run compute cost during off-hours (store closing hours).
- **Regional Selection:** Default region is `us-central1` (matching the reference deployment). For lower compute/storage unit cost, pass `--region us-east1`; for Brazil data residency, pass `--region southamerica-east1` (note that Vertex AI `gemini-3.7-flash` still routes to `gemini_location = "global"`).
- **BigQuery Query Cost Control:** Daily partitioning on `timestamp` and clustering on `store_id, sku_category, brand` keeps analytical dashboard scans minimal.
- **Clean Teardown:** Run `./scripts/destroy.sh --project <PROJECT_ID>` whenever tearing down temporary proof-of-concept environments so no storage, Artifact Registry, or Firestore charges persist.
