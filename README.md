## 0. Transição, Handover e Deployment

* [Guia de Handover e Transferência (HANDOVER.pdf)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/HANDOVER.pdf)
   * Guia mestre para times de Negócio e Tecnologia: visão geral operacional, alavancas de valor no varejo e catálogo dos componentes Google Cloud.
* [Guia de Implantação e Deployment (DEPLOYMENT.pdf)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/DEPLOYMENT.pdf)
   * Instruções de provisionamento no GCP com Terraform e CI/CD.
   * ⚠️ Documento anterior à versão atual do código. Para o passo a passo vigente, use o [README da raiz](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/README.md) e o [ARCHITECTURE.md](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/ARCHITECTURE.md).

## 1. Produto e Requisitos Funcionais

* [PRD — Product Requirements Document (PRD.pdf)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/PRD.pdf)
   * Problema, metas, não-metas, requisitos MoSCoW (P0, P1, P2), métricas de sucesso e matriz de riscos.
* [Backlog Ágil e Histórias de Usuário (USER_STORIES_BACKLOG.md)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/USER_STORIES_BACKLOG.md)
   * 5 Épicos com histórias de usuário e critérios de aceitação BDD (Given / When / Then).
* [Personas, Perfis RBAC e Regras de Negócio (PERSONAS_E_REGRAS_DE_NEGOCIO.md)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/PERSONAS_E_REGRAS_DE_NEGOCIO.md)
   * 3 personas (Carlos/Auditor, Mariana/Gerente de Trade, Roberto/Engenheiro GCP), matriz RBAC e regras de negócio RN-01 a RN-08.

## 2. Analítica, Telemetria e Go-To-Market

* [Plano de Métricas, Telemetria e KPIs (PRODUCT_METRICS_AND_KPIs.md)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/PRODUCT_METRICS_AND_KPIs.md)
   * Funil operacional, esquema de eventos, fórmulas (Share of Shelf %, Out of Stock %, Zero-Touch Rate) e SLAs.
* [Roadmap e Estratégia Go-To-Market (PRODUCT_ROADMAP_AND_GTM.md)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/PRODUCT_ROADMAP_AND_GTM.md)
   * Três Horizontes (H1 a H3), funil de expansão em 3 fases e modelo de precificação.

## 3. Custos (FinOps)

* [Dashboard Executivo de Custos GCP (EXECUTIVE_COST_DASHBOARD.pdf)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/EXECUTIVE_COST_DASHBOARD.pdf)
   * Estimativa por escala de operação (10 a 1.500 lojas) e decomposição por serviço GCP.
* [Apresentação Executiva de Custos (apresentacao_custos_executivos.pdf)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/apresentacao_custos_executivos.pdf)
   * Versão resumida para liderança.

## 4. Arquitetura Técnica e Integração GCP

* [Arquitetura e Operação (ARCHITECTURE.md)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/ARCHITECTURE.md)
   * Documento técnico atual do repositório: fluxos, agente ADK, modelo de dados, IAM e hardening.
* [Documentação Técnica Inicial do Sistema (DOC.md)](https://github.com/leonardocandido-max/POC_Mobiliario/blob/main/docs/DOC.md)
   * Manual da primeira versão: monólito Express + Vite + React, API REST, moderação antitoxicidade e modelo de dados.
