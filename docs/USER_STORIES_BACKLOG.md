# Backlog Ágil e Histórias de Usuário — Asset Guard
**Especificação de Requisitos Ágeis, Épicos e Critérios de Aceitação BDD (Given / When / Then)**

* **Versão do Documento:** 1.0.0
* **Metodologia:** Agile / Scrum com Especificação por Exemplo (BDD) e Priorização MoSCoW
* **Público-alvo:** Times de Desenvolvimento (Frontend / Backend / IA), QA / Engenheiros de Testes, Product Owners e Agile Coaches

---

## Visão Geral do Backlog e Estrutura de Épicos

O backlog do **Asset Guard** está estruturado em 5 Épicos estratégicos, concebidos para entregar incrementos contínuos de valor operacionais desde a captura física na loja até a inteligência analítica na diretoria:

```
[ ÉPICO 1: Captura e Inteligência Visual em Chão de Loja ]
[ ÉPICO 2: Prova Real e Auditoria Humana (Human-in-the-Loop) ]
[ ÉPICO 3: Governança, Segurança IA e Controle de Acesso (RBAC) ]
[ ÉPICO 4: Inteligência Analítica, Share of Shelf e BigQuery ]
[ ÉPICO 5: Mobilidade, Resiliência e Operação Offline (PWA) ]
```

---

## ÉPICO 1: Captura e Inteligência Visual em Chão de Loja

Focado na eliminação de digitação manual de preçários e contagens através de inferência multimodal instantânea no ponto de venda.

### US-101: Captura e Upload de Fotos de Gôndola
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Carlos (Auditor de Campo)
* **História de Usuário:**  
  > *Como um **Auditor de Campo no PDV**, eu quero **capturar fotos diretamente pela câmera do celular ou arrastar arquivos de auditoria para o sistema**, para que **a inteligência artificial inicie imediatamente a leitura dos produtos na prateleira sem que eu precise digitar códigos ou nomes manualmente**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Upload bem-sucedido de foto padrão**
  * **Dado** que o auditor está logado com permissão `AUDITOR_ROLE` na tela de Ingestão (`AssetUploadSection`),
  * **Quando** ele seleciona ou fotografa uma gôndola em formato `JPEG` com tamanho de 4.5 MB,
  * **Então** o frontend deve carregar a pré-visualização instantânea da foto e habilitar o botão de análise preditiva.
* **Cenário 2: Tentativa de upload de arquivo com formato inválido**
  * **Dado** que o auditor está na tela de Ingestão de Ativos,
  * **Quando** ele tenta fazer upload de um arquivo com extensão `.PDF` ou `.MP4`,
  * **Então** o sistema deve bloquear o envio imediatamente no cliente e exibir a mensagem de erro: *"Formato inválido. Por favor, envie imagens nos formatos JPEG, PNG ou WEBP"*.
* **Cenário 3: Excesso de tamanho de arquivo (Edge Case)**
  * **Dado** que o auditor capturou uma imagem em altíssima resolução com tamanho de 18 MB,
  * **Quando** ele tenta iniciar o processamento,
  * **Então** o sistema deve impedir o envio para o servidor Express, exibindo o alerta: *"O arquivo excede o limite máximo de 12 MB (Tamanho atual: 18 MB)"*.

---

### US-102: Processamento Cognitivo em Cascata (AutoML + Gemini JSON)
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Carlos (Auditor de Campo)
* **História de Usuário:**  
  > *Como um **Auditor de Campo**, eu quero **que o sistema desenhe retângulos de identificação (bounding boxes) sobre cada produto da foto e extraia seus metadados essenciais**, para que **eu possa visualizar rapidamente a contagem, marca e SKU de cada item**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Extração estruturada de atributos com alta confiança**
  * **Dado** que o auditor enviou uma foto nítida de uma gôndola de bebidas,
  * **Quando** o backend proxy completa a chamada combinada aos endpoints do Vertex AI e Google Gemini SDK (`@google/genai`),
  * **Então** o sistema deve retornar um objeto JSON estruturado e renderizar na tela caixas delimitadoras sobre cada garrafa, preenchendo automaticamente a tabela com: Categoria (*Refrigerantes*), Marca (*Coca-Cola*), SKU (*Lata 350ml*), Condição (*bom*) e Nível de Confiança preditiva (`> 90%`).
* **Cenário 2: Produto com embalagem não identificada (Edge Case)**
  * **Dado** que a prateleira contém uma lata amassada ou marca regional desconhecida pelo modelo,
  * **Quando** o pipeline cognitivo processa a imagem com confiança inferior a 50%,
  * **Então** o atributo `unidentified` deve ser marcado como `true`, destacando a caixa delimitadora com cor de alerta (laranja/amarelo) e solicitando preenchimento manual do auditor.

---

### US-103: Alerta e Bloqueio de Imagem com Baixa Visibilidade
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Carlos (Auditor de Campo) & Mariana (Gerente de Trade)
* **História de Usuário:**  
  > *Como uma **Gerente de Trade Marketing**, eu quero **que o sistema rejeite automaticamente fotos borradas, escuras ou que mostrem menos de 30% da gôndola**, para que **a base de dados de BI não seja poluída com amostras inúteis que distorçam o cálculo de visibilidade da marca**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Foto com visibilidade ideal (> 70%)**
  * **Dado** que a IA calculou o atributo de visibilidade `visibilityPercentage` em 85%,
  * **Quando** o retorno da inferência chega ao cliente,
  * **Então** a flag `visibilityRejected` deve ser `false`, e o fluxo prossegue normalmente para a etapa de Prova Real.
* **Cenário 2: Foto obstruída ou com visibilidade inaceitável (< 30%)**
  * **Dado** que o auditor tirou uma foto contra a luz ou cobrindo a lente onde `visibilityPercentage` é de apenas 18%,
  * **Quando** o serviço avalia a métrica de claridade visual,
  * **Então** o sistema deve marcar `visibilityRejected: true`, exibir um banner de erro impeditivo (`poorCaptureAlert: "Baixa iluminação/visibilidade detectada na prateleira (<30%)"`) e desabilitar o envio ao BigQuery, forçando o botão de *"Refazer Foto"*.

---

## ÉPICO 2: Prova Real e Auditoria Humana (Human-in-the-Loop)

Focado em garantir a veracidade absoluta dos dados enviados ao *data warehouse*, combinando a velocidade da IA com a expertise humana no PDV.

### US-201: Revisão e Correção Manual de Metadados (Prova Real)
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Carlos (Auditor de Campo)
* **História de Usuário:**  
  > *Como um **Auditor de Campo**, eu quero **poder editar qualquer campo de marca, quantidade ou SKU identificado pela IA antes de aprovar a auditoria**, para que **eu possa corrigir eventuais confusões visuais entre produtos parecidos (ex: Diet vs Zero) na mesma prateleira**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Aprovação direta sem alteração humana (Happy Path)**
  * **Dado** que o auditor revisou os cards de ativos na tela do modal de Prova Real (`AssetDetailModal`),
  * **Quando** ele clica no botão de *"Aprovar Auditoria"* sem modificar nenhum campo de texto ou contagem,
  * **Então** o sistema deve definir o status de `provaReal` como `aprovado`, registrar `manualCorrectionFlag: false` e iniciar a sincronização com a nuvem GCP.
* **Cenário 2: Correção manual de atributo pelo auditor**
  * **Dado** que a IA classificou um fardo de água mineral com quantidade estimada de 10 unidades,
  * **Quando** o auditor edita manualmente o campo de contagem para 12 unidades na interface e clica em *"Salvar e Aprovar"*,
  * **Então** o sistema deve salvar o valor alterado (12), marcar automaticamente a flag `manualCorrectionFlag: true` e atualizar o status de auditoria para *"Aprovado com Correção Manual"*, preservando a trilha de auditoria para retreinamento de modelo.

---

### US-202: Descarte Justificado de Auditoria no PDV
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Carlos (Auditor de Campo)
* **História de Usuário:**  
  > *Como um **Auditor de Campo**, eu quero **descartar formalmente uma tomada fotográfica informando o motivo operacional (ex: gôndola em manutenção ou queda de energia na loja)**, para que **a gerência saiba por que aquela prateleira específica não foi faturada no relatório do dia**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Descarte com justificativa preenchida**
  * **Dado** que o auditor identificou que a gôndola está sendo limpa ou reposicionada pela equipe da loja,
  * **Quando** ele clica em *"Descartar Auditoria"*, seleciona o motivo operacional e confirma a ação,
  * **Então** o sistema deve atualizar o status para `descartado`, gravar o texto em `justification`, marcar `discarded: true` e omitir esse registro dos cálculos de *Share of Shelf* no painel diretivo.

---

## ÉPICO 3: Governança, Segurança IA e Controle de Acesso (RBAC)

Focado na blindagem da infraestrutura de nuvem, conformidade legal e separação de funções entre campo, diretoria e administração de TI.

### US-301: Filtro Antitoxicidade de Mídias via Gemini Safety Settings
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Roberto (Engenheiro GCP / Admin de TI)
* **História de Usuário:**  
  > *Como um **Administrador de Segurança do Sistema**, eu quero **que o proxy no backend intercepte e avalie o teor ético de cada imagem antes de acionar os modelos analíticos de visão**, para que **fotos contendo nudez, discurso de ódio, assédio ou vandalismo na loja sejam bloqueadas na porta de entrada, protegendo a reputação corporativa e o storage da empresa**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Imagem limpa e segura (Pass)**
  * **Dado** que o auditor enviou a foto de uma gôndola de supermercado comum,
  * **Quando** o `server.ts` submete o buffer aos filtros de segurança do Gemini (`Safety Settings`),
  * **Então** a avaliação de toxicidade deve retornar nível de risco irrelevante/baixo, permitindo o avanço imediato para a predição do AutoML.
* **Cenário 2: Imagem hostil ou imprópria detectada (Safety Violation Block)**
  * **Dado** que um usuário mal-intencionado tentou enviar uma imagem contendo conteúdo explícito, gesto ofensivo ou vandalismo,
  * **Quando** o moderador inteligente do Gemini sinaliza violação nos thresholds de segurança (*High Harassment / Hate Speech*),
  * **Então** o backend deve abortar a requisição com código HTTP `422 / 403`, impedir a gravação do arquivo no bucket do Google Cloud Storage e salvar o incidente com timestamp, IP e motivo no log imutável `/data/safety_logs.json`.

---

### US-302: Controle de Acesso por Papéis Corporativos (RBAC)
* **Prioridade MoSCoW:** **Must-Have (P0)**
* **Persona:** Roberto (Engenheiro GCP) & Mariana (Gerente de Trade)
* **História de Usuário:**  
  > *Como um **Administrador de TI**, eu quero **restringir as telas de administração de infraestrutura GCP e edição de regras apenas aos usuários com perfil de Admin**, para que **auditores de campo não alterem parâmetros de nuvem ou deletem tabelas históricas do BigQuery**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Acesso do Administrador (Admin Role)**
  * **Dado** que o usuário autenticado possui o papel `ADMIN_ROLE` (`AdminGovernancePanel`),
  * **Quando** ele acessa a barra de navegação,
  * **Então** todas as 6 guias do sistema (*Ingestão, Dashboard, BigQuery, Relatórios, Guia GCP e Governança*) devem estar visíveis e interativas.
* **Cenário 2: Acesso do Auditor de Campo (Auditor Role)**
  * **Dado** que o usuário autenticado logou com o papel `AUDITOR_ROLE`,
  * **Quando** ele acessa a aplicação no tablet ou celular,
  * **Então** apenas o painel de *Ingestão de Ativos* e a pré-visualização de suas próprias estatísticas de envio no *Dashboard* devem estar acessíveis, bloqueando o acesso à aba de *BigQuery SQL Console* e *Governança*.
* **Cenário 3: Acesso do Analista de BI / Diretor (Analista Role)**
  * **Dado** que o usuário possui o papel `ANALISTA_ROLE`,
  * **Quando** ele tenta fazer o upload de uma nova imagem no painel de *Ingestão*,
  * **Então** a zona de upload deve estar desabilitada com aviso em *tooltip*: *"Seu perfil de Analista de BI permite apenas consulta de relatórios e dashboards analíticos"*.

---

## ÉPICO 4: Inteligência Analítica, Share of Shelf e BigQuery

Focado em converter dados físicos visuais em decisões executivas de trade marketing em tempo real.

### US-401: Monitoramento Gráfico de Share of Shelf em Tempo Real
* **Prioridade MoSCoW:** **Should-Have (P1)**
* **Persona:** Mariana (Gerente de Trade Marketing)
* **História de Usuário:**  
  > *Como uma **Gerente de Trade Marketing**, eu quero **visualizar no painel principal um gráfico interativo mostrando a proporção percentual de espaço em prateleira de cada marca na rede**, para que **eu possa avaliar instantaneamente se o acordo comercial de 50% de visibilidade para a nossa marca principal está sendo respeitado pelos hipermercados**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Renderização do gráfico de Share of Shelf por marca**
  * **Dado** que existem 500 auditorias validadas no sistema para a "Loja 101 - Barra Shopping",
  * **Quando** a gerente seleciona essa loja no filtro do `DashboardStatsPanel`,
  * **Então** o gráfico dinâmico (Recharts) deve calcular e exibir a divisão exata de Share of Shelf baseado na área dos *bounding boxes* (ex: *Coca-Cola: 54%, Pepsi: 31%, Outros: 15%*).
* **Cenário 2: Clique para detalhamento de auditoria (Drill-down)**
  * **Dado** que a gerente visualizou um corte abrupto no Share of Shelf de um setor específico,
  * **Quando** ela clica na barra do gráfico correspondente à marca,
  * **Então** o sistema deve abrir a galeria filtrada exibindo apenas as fotos de prateleira daquele setor e data, permitindo auditoria visual imediata do motivo da queda.

---

### US-402: Alerta Operacional de Degradação de Latência (SLA Monitor)
* **Prioridade MoSCoW:** **Should-Have (P1)**
* **Persona:** Roberto (Engenheiro GCP)
* **História de Usuário:**  
  > *Como um **Engenheiro de SRE / GCP**, eu quero **que o painel de KPIs monitore continuamente a latência média das inferências cognitivas na nuvem**, para que **eu seja notificado visualmente se o tempo de processamento exceder o SLA de 3 segundos, permitindo escalar instâncias ou otimizar cargas de rede**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Latência dentro do SLA (< 1.500 ms)**
  * **Dado** que a média móvel das últimas 50 requisições ao Vertex AI / Gemini é de 450 ms,
  * **Quando** o painel de KPIs técnicos é renderizado,
  * **Então** o indicador de latência (`automlLatencyMs`) deve ser exibido em cor verde com status *"SLA Nominal"*.
* **Cenário 2: Violação de SLA de latência (> 3.000 ms)**
  * **Dado** que uma lentidão na rede de nuvem ou gargalo em chamadas sequenciais elevou o tempo médio para 3.420 ms,
  * **Quando** o painel atualiza a telemetria,
  * **Então** o card de KPI de latência deve mudar para cor vermelha pulsante, exibindo o alerta de aviso: *"Degradação de Performance Preditiva detectada (> 3.000ms)"*.

---

### US-403: Catálogo SQL Interativo no Console BigQuery
* **Prioridade MoSCoW:** **Should-Have (P1)**
* **Persona:** Mariana (Gerente de Trade) & Roberto (Engenheiro GCP)
* **História de Usuário:**  
  > *Como um **Analista de BI**, eu quero **acessar no próprio sistema uma biblioteca de consultas SQL padrão e visualizar o esquema da tabela do BigQuery**, para que **eu possa copiar e colar rapidamente queries otimizadas em minhas ferramentas de BI externas (Looker Studio / Power BI) ou rodar testes diretos de validação de dados**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Exploração do catálogo de queries prontas**
  * **Dado** que o analista acessou a aba do `BigQueryConsole`,
  * **Quando** ele seleciona a opção *"Query: Rotatividade de Estoque Crítico"*,
  * **Então** o editor de texto deve preencher automaticamente a caixa de código com a instrução SQL canônica completa correspondente à tabela `gcp_auditoria.gondolas_inventario`, habilitando a cópia para a área de transferência com um clique.

---

## ÉPICO 5: Mobilidade, Resiliência e Operação Offline (PWA)

Focado em garantir a continuidade da operação de campo mesmo nas condições mais adversas de conectividade física em supermercados.

### US-501: Sincronização Assíncrona via PWA Sync Bar
* **Prioridade MoSCoW:** **Should-Have (P1)**
* **Persona:** Carlos (Auditor de Campo)
* **História de Usuário:**  
  > *Como um **Auditor em subsolo de supermercado sem sinal 4G/Wi-Fi**, eu quero **que o aplicativo continue capturando e salvando as minhas auditorias na memória do tablet sem travar ou perder fotos**, para que **todas as marcações sejam sincronizadas automaticamente com o Google Cloud assim que eu voltar para uma área com internet**.*

#### Critérios de Aceitação (BDD):
* **Cenário 1: Captura de auditoria em modo totalmente Offline**
  * **Dado** que o dispositivo do auditor perdeu a conexão com a rede móvel (identificado por `navigator.onLine === false` ou falha de *heartbeat*),
  * **Quando** ele conclui a Prova Real e aprova a foto da gôndola,
  * **Então** a `PwaSyncBar` deve exibir o status *"Modo Offline: 1 auditoria pendente na fila"*, salvando o payload e o buffer da imagem no IndexedDB local com a flag `syncStatus: 'pending'`, sem exibir mensagens de erro impeditivas.
* **Cenário 2: Reconexão e Sincronização Automática em Lote**
  * **Dado** que o auditor possui 5 auditorias acumuladas com status pendente na fila local,
  * **Quando** a conectividade móvel é restabelecida e o *PWA Sync* detecta rede estável,
  * **Então** o sistema deve disparar em segundo plano o envio sequencial das 5 fotos para os endpoints Express (`/api/assets`), alterando progressivamente o status de cada item para `syncStatus: 'synced'` e atualizando o contador da barra para *"Sincronização 100% concluída"*.
