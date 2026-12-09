# Personas, Perfis de Acesso (RBAC) e Regras de Negócio — Asset Guard
**Matriz de Especificação Comportamental, Segregação de Funções e Diretrizes Operacionais**

* **Versão do Documento:** 1.0.0
* **Autor:** Sênior Product Manager & UX Lead
* **Público-alvo:** Times de Engenharia, UX/UI Designers, Analistas de Negócios e Equipe de Implementação
* **Conformidade:** LGPD / GDPR, Normas Operacionais de Varejo e Políticas IAM do Google Cloud

---

## 1. Mapeamento de Personas do Produto

A interface do **Asset Guard** foi projetada sob o paradigma de *Design Orientado a Personas*, atendendo às necessidades contrastantes de quem opera fisicamente nas lojas e de quem consome inteligência analítica nos escritórios corporativos.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ECOSSISTEMA ASSET GUARD                         │
├──────────────────────────┬──────────────────────────┬──────────────────┤
│    CARLOS (Operacional)  │   MARIANA (Estratégico)  │ ROBERTO (Técnico)│
│  Auditor de Chão de Loja │ Gerente de Trade Mkt     │ Admin TI / GCP   │
│  [Mobile / Offline PWA]  │ [Desktop BI / Dashboards]│ [Console / Logs] │
└──────────────────────────┴──────────────────────────┴──────────────────┘
```

---

### 1.1. Persona 1: Carlos Silva — O Auditor de Campo / Repositor
* **Perfil Demográfico:** 28 anos, Ensino Médio completo / Técnico em Logística, trabalha como repositor de trade marketing para agências terceirizadas ou diretamente para marcas CPG.
* **Contexto Ambiental:** Passa 8 horas por dia dentro de supermercados, hipermercados e atacarejos. O ambiente é barulhento, a iluminação das gôndolas é irregular e o sinal de internet móvel (4G/5G) nos corredores ou subsolos é quase inexistente.
* **Dispositivo de Uso:** Smartphone Android intermediário (Samsung Galaxy A / Motorola G) ou Tablet Android fornecido pela empresa, operando através do navegador web móvel em modo PWA.
* **Principais Dores:**
  * Perde muito tempo digitando códigos de barras de centenas de produtos em pranchetas de papel ou planilhas no celular.
  * O aplicativo antigo travava ou perdia todas as fotos quando o celular ficava sem sinal no fundo da loja.
  * Fotos tiradas com pressa ficavam embaçadas e o gerente só reclamava dois dias depois, obrigando-o a voltar no supermercado para refazer o serviço.
* **O que Espera do Asset Guard:**
  * **Velocidade:** Tirar a foto da gôndola e ver as caixas coloridas marcando os refrigerantes em menos de 2 segundos.
  * **Tolerância Offline:** Saber que pode continuar fotografando mesmo sem internet, com a barra de progresso (`PwaSyncBar`) avisando que os arquivos serão enviados quando ele sair da loja.
  * **Feedback na Hora:** Se a foto ficou ruim ou escura, quer ser avisado imediatamente pelo alerta na tela para tirar outra foto antes de guardar a escada ou ir para o próximo corredor.

---

### 1.2. Persona 2: Mariana Souza — A Gerente de Trade Marketing & BI
* **Perfil Demográfico:** 35 anos, Pós-graduada em Marketing / Gestão Comercial, responsável pela estratégia de posicionamento da marca em 400 lojas de redes varejistas na região Sul/Sudeste.
* **Contexto Ambiental:** Escritório corporativo ou *home office*, trabalhando em notebook de alta performance acoplado a dois monitores. Participa diariamente de reuniões de diretoria e negociações comerciais pesadas com compradores de hipermercados.
* **Dispositivo de Uso:** Desktop / Laptop (Google Chrome ou Microsoft Edge em tela cheia), consumindo dashboards visuais e relatórios analíticos no BigQuery.
* **Principais Dores:**
  * Contrata acordos milionários de *Share of Shelf* (ex: 50% da prateleira para sua marca), mas os relatórios manuais dos promotores demoram 10 dias para chegar e são imprecisos, impedindo a auditoria de cumprimento do contrato.
  * Frequentes rupturas de estoque (*Out of Stock*) em lojas de alto faturamento durante finais de semana promocionais que só são descobertas na segunda-feira.
* **O que Espera do Asset Guard:**
  * **Dados Executivos em Tempo Real:** Ver no *DashboardStatsPanel* o gráfico de ocupação da sua marca contra a concorrência ser atualizado segundos após o promotor salvar a auditoria na loja.
  * **Acurácia Comprovada:** Ter certeza de que os números de presença de produto foram validados pela IA em conjunto com a Prova Real humana, sem viés do promotor.
  * **Exportação Rápida:** Capacidade de gerar arquivos CSV instantâneos em memória para apresentar em reuniões executivas ou integrar com o Power BI / Looker Studio da empresa.

---

### 1.3. Persona 3: Roberto Mendes — O Arquiteto GCP & Admin de Segurança
* **Perfil Demográfico:** 41 anos, Bacharel em Ciência da Computação, Certificado Google Cloud Professional Cloud Architect e especialista em Segurança de TI / MLOps.
* **Contexto Ambiental:** Centro de Operações de TI (NOC), focado na governança de infraestrutura de nuvem, controle de custos financeiros (*FinOps*) e conformidade com leis de proteção de dados (LGPD).
* **Dispositivo de Uso:** Terminal Linux / macOS e Console Web (acessando a aba de Governança e Guia Técnico GCP do sistema).
* **Principais Dores:**
  * Preocupação constante com custos surpresa de APIs de Inteligência Artificial (Vertex AI e Gemini) gerados por requisições descontroladas de clientes ou *loops* infinitos no frontend.
  * Risco de segurança e violação de *compliance* se promotores de campo enviarem fotos de brincadeiras, conteúdo ofensivo, vandalismo ou dados pessoais indevidos para os *buckets* de nuvem da empresa.
* **O que Espera do Asset Guard:**
  * **Blindagem na Borda:** Que o backend em Node.js (`server.ts`) atue como proxy seguro, usando os moderadores inteligentes do Gemini para barrar mídias hostis *antes* de gastar recursos de processamento ou salvar no Cloud Storage.
  * **Controle de Acesso Estrito (RBAC):** Garantir que usuários com perfil operacional de campo não tenham permissão técnica de leitura no BigQuery ou alteração na tabela de logs de segurança `/data/safety_logs.json`.
  * **Visibilidade do SLA Tecnológico:** Monitorar o indicador de latência do AutoML no painel de KPIs para escalar recursos e prevenir gargalos na arquitetura de nuvem.

---

## 2. Matriz de Controle de Acesso Baseado em Papéis (RBAC)

O controle de permissões no Asset Guard é regulado pela identidade do usuário logado na sessão e aplicado na renderização de componentes React e na validação de middlewares de segurança do backend Express.

| Módulo / Funcionalidade do Sistema | `ADMIN_ROLE` (Administrador TI) | `AUDITOR_ROLE` (Auditor de Campo) | `ANALISTA_ROLE` (Gerente / BI) | Justificativa de Segurança |
| :--- | :---: | :---: | :---: | :--- |
| **Ingestão de Ativos (`AssetUploadSection`)** | **Total** (Leitura / Escrita / Deletar) | **Escrita** (Upload e Prova Real) | **Bloqueado** | Analistas de BI não operam em campo; evitar envios de testes no escritório que poluam o banco de dados. |
| **Prova Real (`AssetDetailModal`)** | **Total** (Aprovar / Corrigir / Descartar) | **Total** (Aprovar / Corrigir / Descartar) | **Somente Leitura** | Apenas quem executou a foto ou o Admin podem validar e justificar a alteração da cena física. |
| **Painel Dashboard (`DashboardStatsPanel`)** | **Total** (Visão Global da Rede) | **Parcial** (Apenas suas próprias auditorias) | **Total** (Visão Global da Rede) | Preservar o foco operacional do repositor e garantir inteligência macro para a gerência de Trade Marketing. |
| **Console BigQuery (`BigQueryConsole`)** | **Total** (SQL Execution & Schema) | **Bloqueado** | **Total** (SQL Execution & Schema) | Proteger o *data warehouse* contra consultas SQL acidentais ou não otimizadas que gerem custos computacionais. |
| **Relatórios e Exportação CSV (`reports`)** | **Total** | **Bloqueado** | **Total** | Resguardar o vazamento em lote de dados estratégicos de estoque por equipes operacionais externas. |
| **Governança & Logs de Segurança (`safety_logs`)**| **Total** (Gestão de Alertas de Toxicidade)| **Bloqueado** | **Bloqueado** | Dados de moderação ética e IP contêm informações sensíveis de auditoria corporativa e governança de TI. |
| **Guia do Engenheiro GCP (`guide`)** | **Total** (Edição de Roteiros Terraform) | **Leitura** | **Leitura** | Compartilhamento de conhecimento arquitetural sem risco de modificação na infraestrutura. |

---

## 3. Catálogo Geral de Regras de Negócio (RN)

As Regras de Negócio abaixo definem as restrições comportamentais inegociáveis do Asset Guard no frontend, backend Express e serviços de IA na nuvem Google.

### RN-01: Formatos, Resolução e Tamanho Admissível de Mídia
* **Descrição:** A plataforma aceita unicamente arquivos de imagem estática provenientes de upload local ou feed de webcam nos formatos canônicos `JPEG`, `PNG` e `WEBP`.
* **Restrição Paramétrica:** O tamanho máximo do arquivo fotográfico em buffer é estritamente limitado a **12 MB** (`12 * 1024 * 1024 bytes`).
* **Tratamento de Exceção:** Rejeitar a requisição imediatamente no frontend com o alerta visual padrão antes do envio da rede se o tamanho for > 12 MB ou formato incompatível.

### RN-02: Barreira Ética e Moderação AI (Anti-Toxicidade)
* **Descrição:** Nenhuma foto de gôndola será submetida aos endpoints de detecção visual (Vertex AI) ou persistida no Google Cloud Storage sem antes passar pela verificação determinística do Gemini Safety Settings no proxy `server.ts`.
* **Critério de Bloqueio:** Se a IA de segurança retornar pontuação média ou alta em qualquer uma das 4 categorias restritas (*Harassment, Hate Speech, Sexually Explicit, Dangerous Content*), a requisição é interceptada.
* **Ação Sistêmica:** Bloquear o processamento, emitir status HTTP `422 Unprocessable Entity`, exibir notificação de segurança e registrar um evento de infração imutável em `/data/safety_logs.json` contendo timestamp, IP de origem e categoria violada.

### RN-03: Limite Nominal de Conformidade e Acurácia Preditiva
* **Descrição:** Para fins de exibição de indicadores de conformidade de execução de loja no painel gerencial, um produto auditado só é contabilizado como **"Em Conformidade Preditiva Nominal"** se a taxa de confiança preditiva (`confidence`) combinada pelo pipeline de IA for $\ge 75\%$.
* **Marcação de Item Desconhecido:** Se a IA tentar classificar uma embalagem na prateleira mas a confiança for $< 50\%$, o item deve ter sua tag alterada obrigatoriamente para `unidentified: true`, gerando um card laranja de advertência na Prova Real para preenchimento manual obrigatório pelo promotor.

### RN-04: Filtro de Rejeição por Baixa Visibilidade Útil (< 30%)
* **Descrição:** O sistema calcula a área da foto efetivamente preenchida por gôndolas e produtos úteis em relação a fundos vazios, teto, chão ou obstruções físicas, gerando o indicador `visibilityPercentage`.
* **Regra de Bloqueio:** Se `visibilityPercentage < 30%`, o sistema marca automaticamente a propriedade `visibilityRejected: true` e injeta a mensagem no atributo `poorCaptureAlert`.
* **Consequência Operacional:** Imagens com `visibilityRejected: true` **não podem ser aprovadas na Prova Real** nem enviadas ao BigQuery. O botão de aprovação é substituído pelo botão obrigatório de *"Refazer Foto da Prateleira"*.

### RN-05: Rastreabilidade da Intervenção Humana (Prova Real)
* **Descrição:** O modelo permite a colaboração entre IA e operador no chão de loja (*Human-in-the-Loop*). O auditor tem autoridade para editar campos preditos (ex: alterar categoria de *Refrigerante* para *Suco*, ou mudar contagem de 8 para 10 unidades).
* **Regra de Auditoria:** Qualquer alteração em qualquer atributo durante o modal de Prova Real aciona instantaneamente e irreversivelmente a flag `manualCorrectionFlag = true` no JSON de metadados. O status geral muda de `Aprovado` para `Aprovado com Correção Manual`. Essa marcação é sagrada para indicar ao time de MLOps quais amostras devem ser usadas no retreinamento do Vertex AI.

### RN-06: Sincronização Assíncrona e Tolerância Offline (PWA)
* **Descrição:** O aplicativo funciona continuamente em ambientes sem sinal de rede móvel (subsolos e galpões), utilizando o componente `PwaSyncBar` e armazenamento no IndexedDB do navegador.
* **Comportamento da Fila:** No modo offline, a aprovação de uma auditoria salva o payload na memória móvel com a flag `syncStatus = 'pending'`, exibindo a mensagem visual *"Modo Offline: X auditorias pendentes"*.
* **Reconexão Atômica:** Assim que o ouvinte de rede do navegador detectar conexão restaurada, o cliente inicia o despacho sequencial em fila para a API Express (`/api/assets`), alterando o status local para `syncStatus = 'synced'` assim que receber o código HTTP `200 OK` do backend com a confirmação de gravação no BigQuery e GCS.

### RN-07: Isolamento de Dados Descartados no BI
* **Descrição:** O auditor tem o direito de descartar uma foto tomada por motivo operacional de loja (ex: *prateleira em manutenção, produto em quebra de lote, gôndola isolada pela limpeza*), preenchendo uma justificativa obrigatória (`justification`).
* **Regra de Exclusão Analytics:** Registros salvos com status `descartado` ou flag `discarded = true` **devem ser excluídos de todos os cálculos somatórios de Share of Shelf e Indicadores de Ruptura** no módulo de Dashboard e nas consultas consolidadas do BigQuery, evitando distorcer as estatísticas de vendas da loja.

### RN-08: Calibração Espacial e Uso do Dicionário Offline
* **Descrição:** O sistema empacota nativamente em tempo de compilação um acervo local de marcas conhecidas e SKUs padrão no arquivo `pretrained-dictionary.ts`.
* **Otimização de Latência:** Durante a Prova Real offline ou em redes lentas, a validação de nomes de marcas digitadas pelo usuário consulta primeiramente o dicionário local em memória antes de tentar requisições de consulta remota, garantindo que o autocompletar e a padronização de nomenclatura (ex: transformar *"coca 350"* em *"Coca-Cola Lata 350ml"*) ocorram instantaneamente no celular do auditor.
