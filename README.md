# Central de Documentação do Produto e Arquitetura — Asset Guard

Bem-vindo à Central de Documentação da plataforma **Asset Guard**. Esta pasta reúne os documentos de produto, arquitetura, deploy e custos do projeto.

> [!NOTE]
> **Como usar:** coloque todos os arquivos listados abaixo na pasta `docs/` do repositório, com **exatamente** estes nomes. Os links são relativos e só abrem se o nome do arquivo bater.
> Para subir a aplicação, o guia atualizado é o [README da raiz](../README.md) (com `scripts/deploy.sh` e Terraform).

---

## 📚 Índice de Documentos

### 🤝 0. Transição, Handover e Deployment
* **[Guia de Handover e Transferência (HANDOVER.pdf)](HANDOVER.pdf)**
  * Guia mestre para times de Negócio e Tecnologia: visão geral operacional, alavancas de valor no varejo e catálogo dos componentes Google Cloud.
* **[Guia de Implantação e Deployment (DEPLOYMENT.pdf)](DEPLOYMENT.pdf)**
  * Instruções de provisionamento no GCP com Terraform e CI/CD.
  * ⚠️ Documento anterior à versão atual do código. Para o passo a passo vigente, use o [README da raiz](../README.md) e o [ARCHITECTURE.md](ARCHITECTURE.md).

### 🎯 1. Produto e Requisitos Funcionais
* **[PRD — Product Requirements Document (PRD.pdf)](PRD.pdf)**
  * Problema, metas, não-metas, requisitos MoSCoW (P0, P1, P2), métricas de sucesso e matriz de riscos.
* **[Backlog Ágil e Histórias de Usuário (USER_STORIES_BACKLOG.md)](USER_STORIES_BACKLOG.md)**
  * 5 Épicos com histórias de usuário e critérios de aceitação BDD (*Given / When / Then*).
* **[Personas, Perfis RBAC e Regras de Negócio (PERSONAS_E_REGRAS_DE_NEGOCIO.md)](PERSONAS_E_REGRAS_DE_NEGOCIO.md)**
  * 3 personas (Carlos/Auditor, Mariana/Gerente de Trade, Roberto/Engenheiro GCP), matriz RBAC e regras de negócio RN-01 a RN-08.

### 📈 2. Analítica, Telemetria e Go-To-Market
* **[Plano de Métricas, Telemetria e KPIs (PRODUCT_METRICS_AND_KPIs.md)](PRODUCT_METRICS_AND_KPIs.md)**
  * Funil operacional, esquema de eventos, fórmulas (*Share of Shelf %*, *Out of Stock %*, *Zero-Touch Rate*) e SLAs.
* **[Roadmap e Estratégia Go-To-Market (PRODUCT_ROADMAP_AND_GTM.md)](PRODUCT_ROADMAP_AND_GTM.md)**
  * Três Horizontes (H1 a H3), funil de expansão em 3 fases e modelo de precificação.

### 💰 3. Custos (FinOps)
* **[Dashboard Executivo de Custos GCP (EXECUTIVE_COST_DASHBOARD.pdf)](EXECUTIVE_COST_DASHBOARD.pdf)**
  * Estimativa por escala de operação (10 a 1.500 lojas) e decomposição por serviço GCP.
* **[Apresentação Executiva de Custos (apresentacao_custos_executivos.pdf)](apresentacao_custos_executivos.pdf)**
  * Versão resumida para liderança.

### ⚙️ 4. Arquitetura Técnica e Integração GCP
* **[Arquitetura e Operação (ARCHITECTURE.md)](ARCHITECTURE.md)**
  * Documento técnico atual do repositório: fluxos, agente ADK, modelo de dados, IAM e hardening.
* **[Documentação Técnica Inicial do Sistema (DOC.md)](DOC.md)**
  * Manual da primeira versão: monólito Express + Vite + React, API REST, moderação antitoxicidade e modelo de dados.

---

## 🗂️ Arquivos esperados nesta pasta

```
docs/
├── README.md
├── ARCHITECTURE.md
├── DOC.md
├── HANDOVER.pdf
├── DEPLOYMENT.pdf
├── PRD.pdf
├── USER_STORIES_BACKLOG.md
├── PERSONAS_E_REGRAS_DE_NEGOCIO.md
├── PRODUCT_METRICS_AND_KPIs.md
├── PRODUCT_ROADMAP_AND_GTM.md
├── EXECUTIVE_COST_DASHBOARD.pdf
└── apresentacao_custos_executivos.pdf
```

---

## 🗺️ Resumo Visual do Ecossistema

```
                     ┌─────────────────────────────────────────┐
                     │          ASSET GUARD PLATFORM           │
                     └────────────────────┬────────────────────┘
                                          │
            ┌─────────────────────────────┼─────────────────────────────┐
            ▼                             ▼                             ▼
 ┌─────────────────────┐       ┌─────────────────────┐       ┌─────────────────────┐
 │  CAMADA DO CLIENTE  │       │  CAMADA BACKEND API │       │ ECOSSISTEMA NUVEM   │
 │   React 19 + Vite   │ ────► │  Express + ADK 2.0  │ ────► │  Google Cloud GCP   │
 │  PWA Offline Sync   │       │  Auditor Gemini     │       │ Vertex AI + BigQuery│
 └─────────────────────┘       └─────────────────────┘       └─────────────────────┘
```

---
*Dúvidas arquiteturais ou propostas de evolução do backlog: consulte o responsável de produto ou o arquiteto da solução.*
