# Plano de Métricas, Telemetria e KPIs de Negócio — Asset Guard
**Especificação de Business Intelligence, Funil Operacional e Fórmulas de Trade Marketing**

* **Versão do Documento:** 1.0.0
* **Autor:** Sênior Product Manager & Lead de Product Analytics
* **Público-alvo:** Data Scientists, Engenheiros de Dados (BigQuery/GCP), Analistas de BI e Trade Marketing
* **Metodologia:** Funil AARRR Adaptado para Varejo (Aquisição de Foto -> Processamento -> Validação -> Persistência -> Insights)

---

## 1. Visão Geral da Telemetria e Funil Operacional

A instrumentação analítica do **Asset Guard** foi desenhada para rastrear o ciclo de vida completo de cada tomada fotográfica desde o chão de loja até a consolidação em relatórios executivos no *Google BigQuery*.

O funil de conversão operacional é composto por 6 etapas instrumentadas. A perda de conversão (*drop-off*) em cada etapa é monitorada em tempo real para identificar gargalos de campo ou degradação de modelos cognitivos:

```
[ 1. Iniciação da Captura ] (100% - Base da Amostra)
          │
          ▼
[ 2. Aprovação Antitoxicidade (Safety AI) ] (Meta: > 99.9% Aprovadas / Bloqueio de Hostilidade)
          │
          ▼
[ 3. Conclusão da Inferência IA em Cascata ] (Meta: 100% Sem Erros 5xx no Vertex/Gemini)
          │
          ▼
[ 4. Validação de Visibilidade Útil (>30%) ] (Meta: > 85% Aprovadas sem Alerta de Captura Ruim)
          │
          ▼
[ 5. Prova Real e Auditoria Humana ] (Meta: > 92% Aprovadas / < 8% Descartadas no PDV)
          │
          ▼
[ 6. Persistência Dual Atômica (GCS + BQ) ] (Meta: > 99.5% Sincronizadas com Nuvem)
```

---

## 2. Esquema de Eventos de Telemetria (Event Schema)

Para padronizar a ingestão no barramento analítico do BigQuery e ferramentas de *Product Analytics* (ex: Google Analytics 4 / Mixpanel / Looker), todos os eventos emitidos pelo frontend React (`server.ts` proxy e client-side) devem seguir o esquema estruturado abaixo em formato JSON.

### 2.1. Nomenclatura Padrão de Eventos
* `upload_initiated`: Disparado quando o usuário arrasta um arquivo ou tira uma foto pela câmera.
* `safety_check_completed`: Disparado após verificação no Gemini Safety Settings.
* `ai_inference_completed`: Disparado após a resposta unificada do AutoML Vision e Gemini Proxy.
* `visibility_evaluated`: Disparado após o cálculo do percentual de visibilidade útil da gôndola.
* `audit_reviewed_by_human`: Disparado quando o auditor conclui a Prova Real (Aprovação ou Descarte).
* `gcp_persistence_synced`: Disparado após gravação de sucesso no Cloud Storage e BigQuery.

### 2.2. Estrutura do Payload JSON Canônico
```json
{
  "event_id": "evt-77a8-4b21-99c0-1234567890ab",
  "event_name": "audit_reviewed_by_human",
  "event_timestamp": "2026-07-27T21:54:00.000Z",
  "user_context": {
    "user_id": "usr-carlos-silva-09",
    "role": "AUDITOR_ROLE",
    "client_device": "Mobile Tablet / Android 14",
    "app_version": "1.0.0-pwa",
    "network_status_at_capture": "online"
  },
  "store_context": {
    "store_id": "loja-101-barra-shopping",
    "store_section": "Bebidas & Refrigerantes",
    "gondola_id": "gnd-sec-04-prat-02"
  },
  "inference_metrics": {
    "automl_latency_ms": 340,
    "gemini_latency_ms": 410,
    "total_pipeline_latency_ms": 750,
    "model_confidence_score": 94.5,
    "visibility_percentage": 88.2,
    "visibility_rejected": false,
    "safety_violation_flag": false
  },
  "audit_outcome": {
    "status": "aprovado",
    "manual_correction_flag": true,
    "fields_corrected": ["quantity", "condition"],
    "discarded_flag": false,
    "discard_reason": null,
    "total_skus_detected": 14
  },
  "gcp_sync": {
    "storage_uri": "gs://auditoria-ativos-bucket/uploads/as-98213-9a8.jpg",
    "bigquery_row_id": "65ab-12de-98df",
    "sync_latency_ms": 190
  }
}
```

---

## 3. Fórmulas Matemáticas e KPIs de Trade Marketing

As métricas analíticas de negócio do Asset Guard representam a principal alavanca de valor para indústrias de bens de consumo (CPG) e redes varejistas. Abaixo estão as metodologias exatas de cálculo implementadas nas *views* consolidadas do BigQuery.

### 3.1. *Share of Shelf* Percentual por Marca (SoS %)
O *Share of Shelf* (Participação em Gôndola) mede a porcentagem de espaço visual e físico que uma marca ocupa em relação à categoria inteira na prateleira auditada. No Asset Guard, o cálculo é derivado da somatória das áreas dos polígonos/retângulos delimitadores (*Bounding Boxes*) identificados pela IA e validados pela Prova Real.

$$\text{SoS}_{\%}(\text{Marca } X) = \left( \frac{\sum_{i=1}^{n} \text{Área do Bounding Box}_{i} (\text{Marca } X)}{\sum_{j=1}^{m} \text{Área Total dos Bounding Boxes}_{j} (\text{Categoria Total})} \right) \times 100$$

* *Onde:*  
  $\text{Área do Bounding Box} = (ymax - ymin) \times (xmax - xmin)$ em coordenadas normalizadas de 0 a 1000.
* *Regra de Negócio BI:* Se o contrato comercial da indústria estipula um SoS de 45% na gôndola e o cálculo do Asset Guard retornar 38%, o sistema dispara um alerta de "Violação de Acordo de Visibilidade" para a equipe de Trade Marketing.

---

### 3.2. Índice de Ruptura de Gôndola (*Out of Stock Rate* — OOS %)
Mede a proporção de SKUs que deveriam estar presentes na prateleira segundo o sortimento obrigatório do supermercado, mas que foram dados como ausentes (contagem volumétrica zero) na auditoria daquela gôndola.

$$\text{OOS}_{\%} = \left( \frac{\text{Total de SKUs Esperados no Sortimento} - \text{Total de SKUs Únicos Identificados (IA + Humano)}}{\text{Total de SKUs Esperados no Sortimento}} \right) \times 100$$

* *Meta Operacional:* Manter o índice de ruptura global da rede em nível inferior a **5%**.
* *Ação Gerada:* Quando OOS % > 10% em uma prateleira, o backend aciona uma notificação prioritária para o gerente da loja reabastecer o ponto de venda a partir do estoque de fundo (*backroom*).

---

### 3.3. Taxa de Acurácia Preditiva da IA (*Zero-Touch AI Accuracy Rate*)
Indica a precisão crua do modelo preditivo em cascata, medindo qual porcentagem das auditorias é tão assertiva que não exige nenhuma edição ou correção manual por parte do auditor de campo durante a Prova Real.

$$\text{Acurácia IA Zero-Touch}_{\%} = \left( \frac{\text{Total de Auditorias Aprovadas com } (\text{manualCorrectionFlag} = \text{false})}{\text{Total Geral de Auditorias Aprovadas na Loja}} \right) \times 100$$

* *Meta de Inteligência Cognitiva:* $> 85\%$ de zero-touch.
* *Uso em MLOps:* Se esse indicador cair abaixo de 75% para uma categoria específica, o pipeline de MLOps isola as fotos com `manualCorrectionFlag: true` daquela categoria para retreinamento supervisionado do Vertex AI AutoML Vision.

---

### 3.4. Redução do Tempo de Ciclo de Auditoria ($\Delta \text{Tempo}_{\text{PDV}}$)
Mede o ganho de produtividade em campo, comparando o tempo de duração da sessão de auditoria visual com o *benchmark* histórico de auditoria manual com prancheta/planilha.

$$\Delta \text{Tempo}_{\text{PDV}} = 1 - \left( \frac{\text{Tempo Médio no App Asset Guard (Segundos por Gôndola)}}{\text{Benchmark Manual (2.100 Segundos / 35 Minutos)}} \right)$$

* *Resultado Alvo:* Redução de 85% a 90% (auditoria concluída em cerca de 180 a 210 segundos, incluindo tomada da foto, processamento visual e aprovação humana).

---

## 4. Indicadores de SLA Técnico e Engenharia de SRE (GCP Cloud)

O painel analítico (`DashboardStatsPanel`) monitora em tempo real a saúde técnica dos microsserviços e APIs da nuvem Google, aplicando limites rígidos de alerta e degradação.

| Indicador Técnico | Objetivo Nominal (Verde) | Limite de Alerta (Amarelo) | Degradação Crítica / SLA Breached (Vermelho) |
| :--- | :--- | :--- | :--- |
| **Latência de Inferência em Cascata (`automlLatencyMs`)** | $< 1.500 \text{ ms}$ | $1.501 \text{ ms a } 2.999 \text{ ms}$ | $\ge 3.000 \text{ ms}$ *(Dispara Alerta Visual no HUD do Dashboard)* |
| **Taxa de Disponibilidade API Express Proxy (`server.ts`)** | $99.95\%$ | $99.50\%$ | $< 99.00\%$ |
| **Precisão de Sincronização Dual (GCS + BigQuery)** | $99.90\%$ | $99.00\%$ | $< 98.50\%$ *(Indica perda de pacotes ou falha em esquema JSON)* |
| **Taxa de Rejeição por Toxicidade (Safety AI True-Positives)** | $< 0.10\%$ *(Em ambiente normal)* | $0.10\% \text{ a } 1.00\%$ | $> 1.00\%$ *(Indica ataque de spam de mídias ou vandalismo em massa)* |
| **Uso de Memória no PWA Offline (IndexedDB Queue)** | $< 50 \text{ MB por dispositivo}$ | $50 \text{ MB a } 150 \text{ MB}$ | $> 200 \text{ MB}$ *(Risco de lentidão no navegador móvel do repositor)* |

---

## 5. Matriz de Relatórios e Consultas Padrão no BigQuery

O módulo de Console BigQuery (`BigQueryConsole`) integra consultas prontas que traduzem os dados brutos de telemetria em tabelas acionáveis para a diretoria. 

### 5.1. Consulta Principal: Conformidade e Share of Shelf Agregado por Loja
```sql
-- Query Canônica: Mapeamento de Share of Shelf e Status de Conformidade
SELECT
  store_id,
  store_section,
  category,
  COUNT(DISTINCT id) AS total_auditorias_realizadas,
  ROUND(AVG(confidence), 2) AS confianca_preditiva_media,
  COUNTIF(metadata.manualCorrectionFlag = TRUE) AS total_correcoes_manuais,
  ROUND((COUNTIF(metadata.manualCorrectionFlag = TRUE) / COUNT(1)) * 100, 2) AS taxa_intervencao_humana_pct,
  ROUND(AVG(metadata.visibilityPercentage), 2) AS visibilidade_media_gondola_pct
FROM
  `gcp_auditoria.gondolas_inventario`
WHERE
  analyzed_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
  AND metadata.discarded = FALSE
GROUP BY
  1, 2, 3
ORDER BY
  confianca_preditiva_media ASC, total_auditorias_realizadas DESC;
```
