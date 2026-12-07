# Roadmap de Evolução do Produto e Estratégia Go-To-Market — Asset Guard
**Plano Diretor de Lançamento Comercial, Marcos de Evolução (Horizontes H1, H2, H3) e Estratégia de Adoção no Varejo**

* **Versão do Documento:** 1.0.0
* **Autor:** Sênior Product Manager & Head de Go-To-Market (AI/Retail)
* **Público-alvo:** Diretoria Executiva, Vendas Corporativas (B2B), Trade Marketing e Engenharia de Produto
* **Horizonte de Planejamento:** 12 a 24 Meses

---

## 1. Visão Estratégica do Produto

O **Asset Guard** não é apenas um utilitário de reconhecimento óptico de caracteres; é uma plataforma corporativa de Inteligência de Trade Marketing concebida para redefinir o relacionamento comercial entre indústrias de bens de consumo (CPG) e redes supermercadistas. A evolução do produto segue o modelo de **Três Horizontes da McKinsey**, mitigando riscos técnicos iniciais e pavimentando a transição de uma ferramenta operacional de campo para uma plataforma preditiva de automação de gôndolas em tempo real.

```mermaid
timeline
    title Roadmap Evolutivo — Asset Guard (Horizontes H1 a H3)
    section H1 : Fundações Cognitivas & MVP (Mês 1 a 4)
        Ingestão Multimodal (Foto / Webcam / Drag & Drop)
        IA em Cascata (Vertex AutoML + Gemini JSON OCR)
        Prova Real com Intervenção Humana (Human-in-the-Loop)
        Segurança AI Antitoixicidade & Controle RBAC
        Persistência Atômica Dual (GCS + BigQuery)
    section H2 : Resiliência Mobile & Analytics (Mês 5 a 8)
        Dashboard de Share of Shelf em Tempo Real
        SLA HUD & Alerta de Latência Degradação (>3000ms)
        PWA Sync Bar com Fila Offline no IndexedDB
        Console SQL BigQuery para Analistas de BI
        Exportação de CSV Operacional em Memória
    section H3 : Escala Preditiva & Automação (Mês 9 a 18+)
        Calibração Espacial Centimétrica (Etiqueta Referência)
        Retreinamento Contínuo MLOps com Amostras da Prova Real
        Integração com ERP (SAP / Oracle / Vtex) para Ruptura
        Alerta Preditivo de Esgotamento para Gerentes de Loja
        Reconstrução Volumétrica 3D Assistida por Câmera
```

---

## 2. Detalhamento dos Horizontes de Lançamento

### Horizonte 1 (H1) — Fundações Cognitivas e Lançamento do MVP (Mês 1 a 4)
* **Foco Estratégico:** Validar a precisão preditiva do pipeline em cascata e garantir a segurança do pipeline de dados corporativos.
* **Entregáveis de Produto:**
  * Implementação da tela de Ingestão (`AssetUploadSection`) com suporte a arquivos locais e câmera móvel (limite de 12 MB).
  * Proxy Express (`server.ts`) conectado ao Vertex AI e Google GenAI SDK (`@google/genai`).
  * Modal de Prova Real (`AssetDetailModal`) com edição de caixas delimitadoras e rastreio de correção manual (`manualCorrectionFlag`).
  * Bloqueio antitoixicidade via Gemini Safety Settings com gravação de auditoria em `/data/safety_logs.json`.
  * Roteiros de deploy e Terraform no Guia do Engenheiro GCP (`guide`).
* **Marco de Sucesso (Milestone):** Acurácia preditiva $\ge 85\%$ nas gôndolas de bebidas piloto e 0% de vazamento de mídias hostis no bucket GCS.

### Horizonte 2 (H2) — Resiliência Mobile e Inteligência Analítica (Mês 5 a 8)
* **Foco Estratégico:** Empoderar a gerência de Trade Marketing com visibilidade imediata e blindar a experiência de campo contra falhas de internet.
* **Entregáveis de Produto:**
  * Lançamento do painel principal (`DashboardStatsPanel`) exibindo gráficos interativos de *Share of Shelf* em tempo real.
  * Ativação da `PwaSyncBar` para enfileiramento offline no IndexedDB e envio em lote pós-reconexão (`syncStatus: 'pending' -> 'synced'`).
  * Implementação do console de consultas SQL pré-otimizadas (`BigQueryConsole`) para agilizar o trabalho de analistas de BI.
  * Utilitário de exportação em lote para formato CSV processado inteiramente em memória na sessão do usuário (`reports`).
* **Marco de Sucesso (Milestone):** Redução do tempo médio de auditoria de loja para $< 3 \text{ minutos}$ por gôndola e adoção orgânica por 100% dos analistas de trade sem necessidade de planilhas intermediárias.

### Horizonte 3 (H3) — Escala Preditiva e Automação Cognitiva (Mês 9 a 18+)
* **Foco Estratégico:** Transformar o histórico cumulativo do BigQuery em predições de ruptura de estoque e automatizar o retreinamento dos modelos cognitivos.
* **Entregáveis de Produto:**
  * Calibração espacial centimétrica de gôndolas: cálculo de largura real ocupada em centímetros linear a partir de etiqueta de referência na foto.
  * Pipeline MLOps automatizado: envio semanal de todas as imagens marcadas com `manualCorrectionFlag: true` para retreinamento contínuo do Vertex AI AutoML Vision.
  * Webhooks e conectores nativos para ERPs varejistas (SAP SD, Oracle Retail) disparando ordens automáticas de reposição do fundo de loja quando OOS % > 10%.
* **Marco de Sucesso (Milestone):** Redução comprovada de 18% no índice geral de ruptura de estoque na rede varejista parceira e ROI operacional comprovado de 400% no primeiro ano.

---

## 3. Estratégia Go-To-Market (GTM) e Adoção Comercial

Para garantir uma penetração sem fricção no mercado varejista B2B (Supermercados, Hipermercados e Indústrias CPG), a estratégia Go-To-Market do Asset Guard é dividida em três fases operacionais de escalabilidade controlada.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FUNIL DE ESCALA GTM (B2B)                       │
├──────────────────────────┬──────────────────────────┬──────────────────┤
│    FASE 1: POC PILOTO    │   FASE 2: EXPANSÃO REG.  │ FASE 3: ROLL-OUT │
│    10 Lojas / 25 Rep.    │   150 Lojas / 300 Rep.   │ 1.000+ Lojas/Nac.│
│    [Validação de IA]     │   [SLA 3s & BI Looker]   │ [ERP & MLOps Auto│
└──────────────────────────┴──────────────────────────┴──────────────────┘
```

---

### 3.1. Fase 1: Prova de Conceito (PoC) Piloto — "Aferição da Verdade" (Mês 1 a 3)
* **Objetivo:** Demonstrar superioridade esmagadora da IA em relação ao método manual em uma amostra controlada.
* **Escopo Operacional:** Seleção de 10 lojas hipermercadistas de alto tráfego na Região Metropolitana e treinamento de 25 promotores de trade marketing da categoria de Bebidas e Matinais.
* **Mecânica de Execução:**
  * Durante 4 semanas, os promotores realizam a auditoria tradicional na planilha/prancheta e, imediatamente na sequência, tiram a foto da mesma prateleira no aplicativo Asset Guard (modo PWA).
  * O comitê técnico compara os tempos de execução, a acurácia dos preçários e a disparidade no cálculo de *Share of Shelf*.
* **Critério de Go/No-Go para Fase 2:** Redução mínima de 75% no tempo gasto por gôndola e acerto de IA $\ge 88\%$ após validação na Prova Real.

### 3.2. Fase 2: Expansão Regional Comercial (Mês 4 a 6)
* **Objetivo:** Escalar a plataforma para 150 lojas e integrar os dados ao dia a dia do setor de Trade Marketing e BI da diretoria.
* **Escopo Operacional:** Expansão para 300 promotores e abertura dos acessos `ANALISTA_ROLE` e `ADMIN_ROLE` para gerentes regionais de trade marketing.
* **Mecânica de Execução:**
  * Ativação completa do `DashboardStatsPanel` e exportação rotineira do `BigQueryConsole` para alimentar os relatórios executivos no Looker Studio da empresa.
  * Acionamento do monitoramento rigoroso de SLA no painel de KPIs (alerta de degradação > 3.000 ms).
  * Substituição oficial dos relatórios em papel ou planilhas pelo upload via Asset Guard como critério para pagamento de bonificação de promotores terceirizados.

### 3.3. Fase 3: Roll-out Nacional e Automação Integrada (Mês 7+)
* **Objetivo:** Consolidação como padrão ouro em 1.000+ pontos de venda e ativação da esteira MLOps preditiva.
* **Escopo Operacional:** Toda a frota nacional de auditores (1.500+ usuários ativos diários), cobrindo 100% das categorias de produtos da rede.
* **Mecânica de Execução:**
  * Sincronização automática do dicionário pré-treinado (`pretrained-dictionary.ts`) com o cadastro de produtos corporativo.
  * Ativação dos alertas preditivos de ruptura para gerentes de loja em tempo real.

---

## 4. Modelo de Comercialização e Precificação Sugerida (Pricing & Packaging)

A estrutura de monetização B2B recomendada para o Asset Guard baseia-se em um modelo híbrido de **SaaS de Infraestrutura por PDV** e **Consumo por Volume de IA**, alinhando o custo do serviço ao valor comercial gerado para o cliente.

| Camada de Plano | Público-Alvo | Modelo de Precificação | Limites e Capacidades Incluídas |
| :--- | :--- | :--- | :--- |
| **Asset Guard Starter** | Redes Regionais (Até 30 Lojas) | **R$ 450 / Loja / Mês** (Fixo) | Até 1.500 inferências fotográficas/mês por loja. Acesso padrão ao módulo Ingestão, Prova Real e Exportação CSV em Memória. 2 Perfis de Administrador. |
| **Asset Guard Enterprise** | Grandes Redes e Indústrias CPG | **R$ 790 / Loja / Mês** (Fixo) + Tarifação GCP Repassada | Inferências ilimitadas. Acesso integral ao Dashboard em Tempo Real, Console SQL BigQuery, SLA Monitor (<1500ms) e PWA Offline Sync. Perfis ilimitados com RBAC completo. |
| **Add-On: MLOps Custom** | Marcas Exclusivas com Novas Embalagens | **R$ 15.000 / Retreinamento** | Esteira automatizada para ingestão das fotos com Correção Manual (`manualCorrectionFlag`) e retreinamento personalizado do modelo Vertex AI AutoML Vision para SKUs exclusivos. |

---

## 5. Plano de Treinamento e Gestão de Mudança (Change Management)

A principal barreira para a adoção de tecnologias no chão de loja é a resistência cultural de auditores acostumados a processos analógicos. O plano de Gestão de Mudança prevê três ações essenciais:

1. **Onboarding Gamificado no Celular (Micro-learning):** Em vez de manuais em PDF extensos, o primeiro login do promotor no PWA exibe um tutorial interativo de 60 segundos com 3 passos simples (*1. Aponte para a gôndola inteira; 2. Veja as caixas coloridas; 3. Corrija o que precisar e clique em Aprovar*).
2. **Campanha "Fim da Prancheta" (Incentivo Operacional):** Demonstrar claramente aos repositores que o tempo economizado no supermercado (de 35m para 3m por gôndola) permite que eles concluam sua rota diária até 2 horas mais cedo, gerando qualidade de vida e menor cansaço físico.
3. **Canal Direto de Feedback na Prova Real:** Enfatizar que, quando o auditor edita uma quantidade e marca o card com correção manual, ele está "ensinando o robô a ficar mais inteligente", valorizando a expertise profissional do promotor como parte indispensável do ecossistema de inteligência artificial.
