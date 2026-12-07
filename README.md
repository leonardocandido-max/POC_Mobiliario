# Central de Documentação do Produto e Arquitetura — Asset Guard

Bem-vindo à Central Oficial de Documentação da plataforma **Asset Guard**. Esta documentação foi elaborada combinando diretrizes rigorosas de Engenharia de Software, Arquitetura de Nuvem Google (GCP) e as melhores práticas globais de **Product Management** e **Agile Delivery**.

---

## 📚 Índice de Documentos do Projeto

Abaixo estão listados os documentos oficiais que compõem a suíte técnica e de produto do Asset Guard. Todos os links utilizam esquemas diretos de navegação para consulta imediata:

### 🤝 0. Transição, Handover e Deployment
* **[Guia de Handover e Transferência (HANDOVER.md)](HANDOVER.md)**
  * Guia mestre em alto nível para times de Negócio e Tecnologia, descrevendo a "Big Picture" operacional, alavancas de valor no varejo e o catálogo detalhado dos 5 componentes Google Cloud Platform (Gemini, Vertex AI, GCS, BigQuery e Firestore).
* **[Guia Oficial de Implantação e Deployment (DEPLOYMENT.md)](DEPLOYMENT.md)**
  * Instruções completas para provisionamento e execução em produção no Google Cloud Platform (GCP) com Terraform e CI/CD.

### 🎯 1. Produto e Requisitos Funcionais
* **[PRD — Product Requirements Document](PRD.md)**
  * Especificação completa do produto, cobrindo a declaração do problema no varejo CPG, metas operacionais e de negócio, não-metas, requisitos classificados por MoSCoW (P0, P1, P2), métricas de sucesso e matriz de mitigação de riscos.
* **[Backlog Ágil e Histórias de Usuário](USER_STORIES_BACKLOG.md)**
  * Detalhamento estruturado em 5 Épicos estratégicos com histórias de usuário no formato ágil e critérios de aceitação rigorosos baseados em BDD (*Given / When / Then*).
* **[Personas, Perfis RBAC e Regras de Negócio](PERSONAS_E_REGRAS_DE_NEGOCIO.md)**
  * Mapeamento comportamental das 3 personas nucleares do ecossistema (Carlos/Auditor, Mariana/Gerente de Trade, Roberto/Engenheiro GCP), matriz de controle de acesso (RBAC) e catálogo de regras de negócio core (RN-01 a RN-08).

### 📈 2. Analítica, Telemetria e Go-To-Market
* **[Plano de Métricas, Telemetria e KPIs](PRODUCT_METRICS_AND_KPIs.md)**
  * Modelagem do funil de conversão operacional do PDV, esquema canônico JSON de eventos de telemetria, fórmulas matemáticas de Trade Marketing (*Share of Shelf %*, *Out of Stock %*, *Zero-Touch Rate*) e matriz de monitoramento de SLA de SRE/Nuvem.
* **[Roadmap de Evolução e Estratégia Go-To-Market](PRODUCT_ROADMAP_AND_GTM.md)**
  * Plano diretor visível com diagrama Mermaid demonstrando os Três Horizontes de Lançamento (H1 MVP, H2 Resiliência Mobile, H3 Automação Cognitiva), funil de expansão comercial B2B em 3 fases (PoC, Expansão Regional, Roll-out Nacional) e modelo sugerido de monetização/precificação.

### ⚙️ 3. Arquitetura Técnica e Integração GCP
* **[Documentação Técnica e de Arquitetura do Sistema (DOC.md)](DOC.md)**
  * Manual arquitetural profundo sobre o monólito modularizado Express + Vite + React 19, fluxo de dados assíncrono em cascata (AutoML Vision + Gemini Proxy), moderação antitoxicidade (`Safety Settings`), especificações RESTful da API e roteiros de infraestrutura na nuvem (Terraform/IAM).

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
 │   React 19 + Vite   │ ────► │  Express Proxy Srv  │ ────► │  Google Cloud GCP   │
 │  PWA Offline Sync   │       │  Safety Moderation  │       │ AutoML + Gemini + BQ│
 └─────────────────────┘       └─────────────────────┘       └─────────────────────┘
```

---
*Para dúvidas arquiteturais ou propostas de evolução de backlog, consulte o Head de Produto ou o Arquiteto de Soluções responsável pela conta.*
