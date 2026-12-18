# Asset Guard — Guia de Arquitetura Técnica e Operação

Este documento detalha a arquitetura interna, o pipeline do agente de IA, o modelo de RBAC da SPA, o modelo de dados, o modelo de IAM, o comportamento de verificação ponta a ponta e as proteções operacionais do **Asset Guard** (`asset-guard-app`).

---

## 1. Componentes de Alto Nível do Sistema

| Camada | Tecnologia | Responsabilidade |
| :--- | :--- | :--- |
| **PWA do Cliente** | React 19, Vite 6, Tailwind CSS 4, TypeScript, Service Worker (`public/sw.js`), IndexedDB (`src/services/pwaStorage.ts`) | Experiência de captura para varejo, otimizada para celular, em 6 abas (`Ingestão`, `Painel`, `BigQuery`, `Laudos`, `Guia`, `Admin`). Inclui fila de upload offline, reprodução de mídia do GCS em cache, editor interativo de Bokeh/Bounding Box, console SQL do BigQuery, relatórios em CSV e interface de Governança do Admin. |
| **IA de Borda no Dispositivo** | Web Canvas / TypedArray / WASM (`src/lib/wasm/`) | Verificações de qualidade no cliente antes do upload: pontuação de desfoque por variância do Laplaciano (`DEFAULT_BLUR_THRESHOLD = 95`), verificação heurística de gôndola/iluminação com LiteRT, extração de keyframes de vídeo por mudança de cena (`sceneThreshold = 0.35`, `maxKeyframes = 8`) e compressão WebP no cliente (`imageCompressor.ts`). |
| **API de Backend e Proxy** | Node.js 20, Express 4, Multer, TypeScript empacotado em `dist/server.cjs` via `esbuild` | Serve os assets compilados da SPA, expõe os endpoints REST `/api/*`, gera Signed URLs V4 do GCS, normaliza objetos `TIMESTAMP` do BigQuery para strings ISO-8601, transmite mídia do GCS pelo mesmo domínio em `/uploads/:filename` e recebe CloudEvents do Eventarc em `POST /` e `POST /api/events`. |
| **Motor de Visão Agêntica** | Google ADK 2.0 (`@google/adk`), `@google/genai`, Vertex AI **Gemini 3.7 Flash** (endpoint `global`) | Detecção multimodal estruturada de móveis expositores e gôndolas com `THINKING_BUDGET=2048`, Parallel Box Decoding (coordenadas do bounding box emitidas primeiro), isolamento de primeiro plano/fundo por profundidade, filtros de segurança e embeddings vetoriais (`text-embedding-004`). |
| **Data Lake de Mídia** | Google Cloud Storage (`gs://asset-guard-media-<projeto>/auditoria_pdv/`) | Armazenamento de objetos imutável, com versionamento, acesso uniforme no nível do bucket, bloqueio de acesso público imposto e CORS configurado para uploads no navegador via Signed URL V4. |
| **Data Warehouse Analítico** | Google BigQuery (`<projeto>.gcp_auditoria.gondolas_inventario`) | Tabela canônica de inventário particionada (`DAY` em `timestamp`) e clusterizada (`store_id, sku_category, brand`), com suporte a streaming inserts, `UPDATE` via DML e leituras deduplicadas. |
| **Estado Operacional** | Cloud Firestore Native (`(default)`) | Persistência opcional (`ENABLE_FIRESTORE=true`) do dicionário aprovado de produtos/móveis (`asset_dictionary`) e das sessões de operadores corporativos (`user_sessions`). |
| **Orquestração Assíncrona** | Eventarc (`gcs-media-finalized-trigger`) + Pub/Sub | Escuta eventos `google.cloud.storage.object.v1.finalized` no bucket de mídia e invoca o Cloud Run com autenticação OIDC usando a `asset-guard-sa`. |

---

## 2. Fluxos de Requisição Ponta a Ponta

### Fluxo A: Compressão WebP no Navegador + Upload com Signed URL V4 (Fluxo Padrão do PWA)
1. O operador captura uma foto ou vídeo em **Ingestão** (`AssetUploadSection.tsx`).
2. Os processadores de borda rodam no navegador: verificação de nitidez por Laplaciano (`blurDetector.ts`), verificação heurística de enquadramento com LiteRT (`liteRtShelfDetector.ts`) e compressão WebP (`imageCompressor.ts`).
3. O cliente solicita uma Signed URL V4 de 15 minutos via `POST /api/uploads/sign-url` (assinada pela IAM Credentials API usando a `asset-guard-sa`).
4. O cliente envia a mídia `.webp` diretamente para `gs://<GCS_BUCKET_NAME>/auditoria_pdv/<hash>.webp` via HTTP `PUT` (contornando os limites de payload do Cloud Run).
5. O cliente chama `POST /api/uploads/confirm`. O servidor baixa o objeto do GCS, marca o metadado `auditedBy=direct_upload` (evitando execução duplicada do Eventarc), executa o **Gemini 3.7 Flash** do Vertex AI (endpoint `global`) com o dicionário aprovado de móveis e grava cada unidade detectada (`AST-GCS-*`) no BigQuery (`gondolas_inventario`).
6. Unidades de primeiro plano com visibilidade `>= 30%` são marcadas como `APROVADO`. Gôndolas distantes do fundo do corredor (`isForeground === false` ou visibilidade `< 30%`, regra **RN-02**) são isoladas automaticamente como `DESCARTE_FUNDO`, para não poluir as contagens principais da loja.
7. A SPA abre imediatamente o `AssetDetailModal`, exibindo bounding boxes coloridos, isolamento `Foco Bokeh`, edição interativa `Calibrar Caixa` e ações HITL de um clique (`Aprovar`, `Solicitar Re-upload`, `Descartar`).

### Fluxo B: Upload Multipart Direto (`POST /api/upload-and-identify`)
Usado como alternativa quando as Signed URLs V4 do GCS não estão disponíveis (por exemplo, em emulação offline local). O Express aceita uploads multipart via Multer, persiste no GCS (com `auditedBy=app`) ou no diretório local `uploads/`, invoca o Gemini 3.7 Flash + embeddings (`text-embedding-004`) e grava no BigQuery / cache JSON local.

### Fluxo C: Auditoria Autônoma em Segundo Plano via Eventarc (`POST /` e `POST /api/events`)
Quando uma mídia é colocada diretamente em `gs://<GCS_BUCKET_NAME>/auditoria_pdv/` fora da interface web (por exemplo, ingestão em lote ou ferramentas de sincronização móvel):
1. O Cloud Storage emite um CloudEvent `google.cloud.storage.object.v1.finalized` via Eventarc para o Cloud Run (`POST /`).
2. `src/server/routes/eventarcRoutes.ts` garante idempotência por meio de um conjunto de execuções em andamento, consulta de ativo existente e metadado customizado do GCS (`auditedBy`).
3. Executa `runAuditAgent()` (Google ADK 2.0, `AssetGuardAuditor` + ferramentas), marca o objeto com `auditedBy=eventarc` e insere as linhas detectadas (`AST-EVT-*`) no BigQuery.
4. Em caso de HTTP `429` / `RESOURCE_EXHAUSTED`, o handler retorna `202 Accepted` para evitar loops infinitos de retentativa do Eventarc.

### Fluxo D: Edição Inline pelo Admin e Sincronização Híbrida com o BigQuery (`PUT /api/bq-rows/:assetId`)
1. O Admin edita qualquer campo na interface do console **BigQuery** (`BigQueryConsole.tsx`).
2. `src/server/services/bigQueryService.ts` tenta executar um `UPDATE` via DML parametrizado em `gondolas_inventario`.
3. Se a linha ainda estiver no Streaming Buffer do BigQuery (onde o `UPDATE` via DML é temporariamente proibido), o serviço recorre automaticamente à inserção de uma linha de revisão (append-only) com `timestamp` mais recente.
4. Os endpoints de leitura (`GET /api/bq-rows` e `POST /api/bq-query`) aplicam `QUALIFY ROW_NUMBER() OVER (PARTITION BY asset_id ORDER BY timestamp DESC) = 1` e normalizam os objetos `BigQueryTimestamp` do `@google-cloud/bigquery` (`{ value: "..." }`) para strings ISO-8601 padrão, de modo que filtros de data e tabelas do frontend nunca encontrem `Invalid Date`.

### Worker Standalone Opcional (`cloud-run/audit-worker/`)
O repositório também inclui um worker Eventarc mínimo e independente em `cloud-run/audit-worker/` (`worker.ts`, `Dockerfile`, `package.json`), para o caso de a sua arquitetura exigir o desacoplamento do processamento assíncrono do Eventarc em um serviço Cloud Run separado do contêiner principal de web/API. Por padrão, `terraform/eventarc.tf` roteia os eventos do Eventarc diretamente para o `asset-guard-app` (`POST /`), para minimizar a pegada operacional.

---

## 3. Agente e Ferramentas do Google ADK 2.0 (`src/server/agent/`)

O `AssetGuardAuditor` (`LlmAgent` em `src/server/agent/auditAgent.ts`) encapsula três definições de `FunctionTool` validadas com Zod:

| Nome da Ferramenta | Arquivo de Origem | Lógica e Regras de Negócio |
| :--- | :--- | :--- |
| `lookup_product_dictionary` | `src/server/agent/tools/dictionaryTool.ts` | Carrega as categorias aprovadas de móveis de loja (`Gôndola Alta`, `Gôndola Média`, `Gôndola Baixa`, `Arara Cruz`, `Cestão Aramado`, `Prateleiras`, `Tablado de Pilhas e Promoções`), dimensões de referência, corredores típicos e pistas visuais, a partir do Firestore (ou do fallback `data/dictionary.json`). |
| `evaluate_compliance` | `src/server/agent/tools/complianceTool.ts` | Aplica a conformidade da auditoria: rejeita objetos de fundo (`isForeground === false` ou `plane === "background"` → `DESCARTE_FUNDO`), rejeita visibilidade `< 30%` (**RN-02** → `REJEITADO_IA`), sinaliza confiança `< 60%` para revisão humana e encaminha ao BigQuery os itens de primeiro plano conformes (`APROVADO`). |
| `calculate_share_of_shelf` | `src/server/agent/tools/shareOfShelfTool.ts` | Calcula as áreas geométricas dos bounding boxes `(ymax - ymin) * (xmax - xmin)` dos itens de primeiro plano conformes, gerando o detalhamento de `sharePercentage` por marca e categoria e identificando a marca dominante. |

---

## 4. Controle de Acesso Baseado em Papéis na SPA (Perfis RBAC)

Os perfis padrão do sistema, definidos em `src/types/user.ts` e `data/admin_config.json`, controlam a visibilidade das abas:

| ID do Perfil | Rótulo do Papel | `isAdmin` | Abas Permitidas |
| :--- | :--- | :---: | :--- |
| `admin` | `Administrador Geral` | `true` | `ingestao`, `dashboard`, `bigquery`, `reports`, `guide`, `admin` |
| `engenheiro` | `Engenheiro de Processos` | `false` | `ingestao`, `dashboard`, `bigquery`, `reports`, `guide` |
| `auditor` | `Auditor Patrimonial` | `false` | `ingestao`, `dashboard`, `reports`, `guide` |
| `gerente` | `Gerente de Loja` | `false` | `ingestao`, `dashboard`, `reports`, `guide` |
| `operador` | `Operador de Campo` | `false` | `ingestao`, `guide` |

---

## 5. Modelo de Dados

### Tabela Canônica do BigQuery (`gondolas_inventario`)
Definida em `terraform/schemas/gondolas_inventario.json`, particionada por `DAY(timestamp)` e clusterizada por `store_id, sku_category, brand`:

| Coluna | Tipo | Modo | Descrição |
| :--- | :--- | :--- | :--- |
| `audit_id` | `STRING` | `REQUIRED` | Identificador único da sessão de auditoria |
| `asset_id` | `STRING` | `REQUIRED` | Identificador único do ativo detectado (chave de deduplicação) |
| `timestamp` | `TIMESTAMP` | `REQUIRED` | Timestamp de particionamento (UTC; serializado em ISO-8601 pelos controllers da API) |
| `store_id` | `STRING` | `NULLABLE` | Código/nome da loja física |
| `store_section` | `STRING` | `NULLABLE` | Departamento / corredor da loja |
| `sku_category` | `STRING` | `NULLABLE` | Categoria aprovada de móvel ou SKU |
| `brand` | `STRING` | `NULLABLE` | Nome da marca detectada |
| `quantity` | `INTEGER` | `NULLABLE` | Contagem volumétrica |
| `condition_status` | `STRING` | `NULLABLE` | Condição física (`excelente`, `bom`, `regular`, `ruim`) |
| `visibility_percentage` | `NUMERIC` | `NULLABLE` | Pontuação de visibilidade (`0`–`100`) |
| `bounding_box` | `STRING` | `NULLABLE` | Array JSON `[ymin, xmin, ymax, xmax]` (0–1000) |
| `gcs_image_uri` | `STRING` | `NULLABLE` | URI imutável no GCS (`gs://...`) |
| `manual_correction_flag` | `BOOLEAN` | `NULLABLE` | `true` se ajustado por um revisor humano (HITL) |
| `poor_capture_alert` | `STRING` | `NULLABLE` | Alerta de qualidade se a imagem estiver desfocada, escura ou obstruída |
| `spatial_calibration` | `STRING` | `NULLABLE` | Justificativa da estimativa dimensional |
| `audited_by` | `STRING` | `NULLABLE` | ID do modelo de IA ou identificador do auditor humano |
| `audit_status` | `STRING` | `NULLABLE` | Status final (`aprovado`, `descartado`, `pendente`) |

### Blueprint do Firestore (`firebase-blueprint.json`)
- `asset_dictionary`: categorias aprovadas de móveis, faixas de altura, dimensões de referência, pistas visuais e regras de visibilidade.
- `user_sessions`: identidade do operador, contexto de loja atribuído, papel e timestamp do último login.

---

## 6. Segurança, IAM e Hardening para Produção

### Service Account Dedicada (`asset-guard-sa`)
O Terraform provisiona `asset-guard-sa@<project_id>.iam.gserviceaccount.com` apenas com os papéis exigidos pelo runtime:
- `roles/aiplatform.user` — Invocar os endpoints de Gemini e embeddings do Vertex AI.
- `roles/bigquery.dataEditor` e `roles/bigquery.jobUser` — Inserir linhas, executar atualizações DML e rodar consultas.
- `roles/storage.objectAdmin` — Ler/gravar objetos de mídia auditados no bucket do projeto.
- `roles/datastore.user` — Ler/gravar o dicionário e as sessões no Firestore.
- `roles/eventarc.eventReceiver` — Receber CloudEvents do Eventarc.
- `roles/logging.logWriter` — Emitir logs estruturados de HTTP/auditoria no Cloud Logging.
- `roles/iam.serviceAccountTokenCreator` (restrito à própria `asset-guard-sa`) — Assinar Signed URLs V4 do GCS sem exportar chaves JSON estáticas.
- `roles/run.invoker` (somente no `asset-guard-app`) — Permitir que o Eventarc entregue CloudEvents autenticados ao Cloud Run.

### Checklist de Segurança Pré-Produção
1. **Manter o Cloud Run autenticado:** `allow_unauthenticated` é `false` por padrão. Coloque o **Identity-Aware Proxy (IAP)** na frente do Cloud Run (via Load Balancer HTTPS externo ou integração do Cloud Run com IAP) para o acesso pelo navegador.
2. **Reforçar o RBAC da aplicação (`src/server/middlewares/authMiddleware.ts`):** O middleware de referência aceita headers de papel (`x-user-role` / tags simples de papel via Bearer) para prototipagem rápida. Em produção, verifique no servidor JWTs do IAP assinados criptograficamente (`x-goog-iap-jwt-assertion`) ou ID tokens do Firebase Auth (`firebase-admin`).
3. **Restringir as regras do Firestore (`firestore.rules`):** O conjunto de regras do protótipo permite leitura/escrita abertas (`allow read, write: if true;`). Antes de habilitar o Firestore em produção, substitua por `request.auth != null` e verificações de papel com custom claims.
4. **Restringir o CORS do bucket GCS:** Reduza `cors.origin` em `terraform/storage.tf` de `["*"]` para o domínio de produção da aplicação.
5. **State remoto do Terraform:** Migre o `backend "local"` em `terraform/main.tf` para um bucket GCS versionado e protegido por CMEK/IAM, para pipelines de CI/CD com vários engenheiros.

---

## 7. FinOps e Orientação Regional

- **Escala a zero por padrão:** `min_instances = 0` garante custo zero de computação ociosa no Cloud Run fora do horário comercial (loja fechada).
- **Seleção de região:** A região padrão é `us-central1` (a mesma do deployment de referência). Para menor custo unitário de computação/armazenamento, use `--region us-east1`. Para residência de dados no Brasil, use `--region southamerica-east1` (observe que o `gemini-3.7-flash` do Vertex AI continua roteado para `gemini_location = "global"`).
- **Controle de custo de consultas no BigQuery:** O particionamento diário em `timestamp` e a clusterização em `store_id, sku_category, brand` mantêm mínimas as varreduras dos dashboards analíticos.
- **Desmontagem limpa:** Execute `./scripts/destroy.sh --project <PROJECT_ID>` sempre que desmontar ambientes temporários de prova de conceito, para que não permaneçam cobranças de storage, Artifact Registry ou Firestore.
