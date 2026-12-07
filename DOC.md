# Documentação Técnica e de Arquitetura do Sistema

**Versão da Documentação:** 1.0.0  
**Autor:** Arquiteto de Software & Tech Writer Sênior  
**Público-alvo:** Desenvolvedores, Engenheiros de DevOps e Stakeholders Técnicos

---

## Passo A: Visão Geral do Sistema e Arquitetura Macro

O sistema documentado é uma plataforma corporativa pioneira de **Auditoria de PDV (Ponto de Venda) e Reconhecimento de Ativos**, desenvolvida sob medida para automação de auditoria de gôndolas e prateleiras em canais de varejo físico. O software de arquitetura full-stack unifica visões de tempo real, inferências sequenciais de Redes Neurais e barramentos analíticos para otimizar a experiência operacional de campo.

### 1. Arquitetura Macro

A plataforma foi arquitetada utilizando um modelo moderno de sistema unificado desacoplado temporariamente para implantação rápida (monólito de runtime modularizado utilizando **Express + Vite**). Este padrão acelera o tempo de resposta geral e simplifica o processo de empacotamento em ambientes de orquestração baseados em containers (por exemplo, Google Cloud Run).

Abaixo, descrevemos o fluxo macro de fluxo de dados em três camadas operacionais primárias:

```
[ Camada do Cliente: React SPA Client ]
                │
                ▼ (HTTP API / JSON / Multipart-Form)
[ Camada de Serviços: Express server.ts ]
                │
        ┌───────┼────────────────────────┐
        ▼       ▼                        ▼
  [ Gemini ] [ Vertex AI ]       [ Google Cloud Storage ]
(OCR/Validation) (AutoML Vision)    (Armazenamento de Mídias)
        │       │                        │
        └───────┼────────────────────────┘
                ▼
      [ Google BigQuery ]
     (Data Warehouse / Analytics)
```

1. **Camada de Cliente (Frontend)**: Construído em Single Page Application SPA com o ecossistema React, TypeScript e Tailwind CSS. É responsável pela captura física via webcam ou upload local, pela renderização interativa de caixas delimitadoras (bounding boxes), pela parametrização operacional e pela apresentação de métricas.
2. **Camada de Aplicação (Backend)**: O servidor Express atua como proxy inteligente seguro e orquestrador de microsserviços do Google Cloud. Esta camada blinda as credenciais sensíveis contra exibições em navegadores clientes e centraliza as regras de negócio de integração de dados.
3. **Camada de Integrações Distribuídas (GCP Ecosystem)**:
   - **Vertex AI (AutoML Vision)**: Predição rápida de localização de ativos, delimitando coordenadas de prateleiras, refrigeradores e marcas licenciadas.
   - **Google GenAI (Gemini Core)**: Camada de processamento cognitivo em cascata que executa o OCR contextual e a engenharia de prompts reversa para validar marcas comerciais, ler números de série e preencher classes específicas.
   - **Google Cloud Storage (GCS)**: Hospedagem persistente das imagens originais coletadas para rastreabilidade de conformidade física.
   - **Google BigQuery**: Repositório analítico de histórico de auditoria e métricas agregadas operacionais.

---

### 2. Fluxo de Autenticação, Autorização e Segurança

A postura de segurança da aplicação integra regras rígidas de acesso e controle contra infiltração e acessos fraudulentos:

```
[ Usuário Final ] ──► (1) Acesso / ID Token ──► [ Gateway de Segurança server.ts ]
                                                      │
                       ┌──────────────────────────────┴──────────────────────────────┐
                       ▼                                                             ▼
     [ Verificação de Roles de Acesso ]                             [ Políticas contra Atividades Hostis ]
     * Admin: Leitura/Escrita Total                                 * Moderação Automática de Mídias (Gemini AI Safety)
     * Auditor: Ingestão de Imagens                                 * Registro de Auditoria /data/safety_logs.json
     * Diretor: Visualização de BI                                  * Bloqueio em Nível de API (Low & High Harassment)
```

1. **Arquitetura de Identidade**: O fluxo de permissões é regido através de sessões seguras e perfis de controle de acesso declarativos baseados em papéis (**RBAC - Role-Based Access Control**):
   - **Administrador**: Controle completo de parametrizações de inferência, alteração de endpoints Vertex AI, e consulta de relatórios críticos de infração de segurança.
   - **Auditor de Campo**: Permissões estritas de criação (via upload e mapeamento em lote de ativos) e leitura do histórico imediato de suas próprias ações.
   - **Analista / Diretor**: Acesso de leitura extensiva ao módulo de BigQuery e relatórios de métricas sem permissão para alteração física de estruturas locais.
2. **Postura de Moderação de Segurança da IA (Safety Settings)**:
   Atuando como barreira contra mídias impróprias (nudez, ódio, assédio, violência ou vandalismo em lojas), o servidorExpress intercepta buffers de upload de imagens e os submete preliminarmente a uma verificação determinística de toxicidade visual via parâmetros estritos de moderadores inteligentes do Gemini.
   Qualquer violação detectada corta imediatamente o fluxo de ingestão, impede a persistência no storage na nuvem e grava o incidente em um log local imutável (`/data/safety_logs.json`) para fins de governança de conformidade e auditoria de TI.

---

### 3. Tecnologias Utilizadas e suas Justificativas Técnicas

* **React (v18+) e TypeScript**: Escolhido pela alta tipagem estática e componentização escalável, assegurando robustez e impedindo mutação indevida de dados estruturados em telas de monitoração analítica de alta velocidade.
* **Vite**: Motor de bundling de alta velocidade focado em desempenho no carregamento de ativos e módulos interativos pesados.
* **Express & Node.js**: Mecanismo de alta vazão assíncrona, perfeito para processamento paralelo I/O no recebimento de imagens (multitask) e despacho assíncrono para os endpoints do Google Cloud.
* **Tailwind CSS**: Agiliza o desenvolvimento de interfaces com layout limpo e responsividade de alto nível para telas de celulares e tablets usados no chão de loja.
* **Motion (f.k.a Framer Motion)**: Utilizado para animações fluidas de abertura e transição de abas de relatórios, diminuindo a carga cognitiva de transição de dados para o usuário final.
* **Recharts & D3**: Bibliotecas para geração de gráficos estatísticos interativos (dispersão tridimensional de mídias, gráficos de barras empilhadas e indicadores analíticos de conformidade).
* **`@google/genai` (SDK Oficial)**: Substitui completamente APIs legadas obsoletas para chamadas estruturadas de alto desempenho ao Gemini, com suporte direto à formatação JSON pura utilizando esquemas JSON estruturados.

---

## Passo B: Documentação Detalhada de Módulos e Telas

O sistema é arquitetualizado sob uma interface única integrada com navegação baseada em guias dinâmicas com transição amortecida. O fluxo de trabalho de cada módulo é definido abaixo:

```
┌─────────────────────────────────────────────────────────────┐
│                       Painel Principal                      │
├─────────────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌─────────┐ ┌─────┐ │
│ │ Ingestão │ │ Dashboard │ │ BigQuery │ │ Reports │ │ Guia│ │
│ └──────────┘ └───────────┘ └──────────┘ └─────────┘ └─────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

### 1. Módulo de Ingestão de Ativos (`ingestao`)

Interface operacional primária projetada para uso direto no ponto de venda pelos auditores.

* **Funcionalidades Principais**:
  - Drag-and-drop de arquivos locais e ativação instantânea do feed de câmera/webcam local do dispositivo móvel ou desktop.
  - Pré-visualização gráfica imediata da tomada fotográfica da prateleira.
  - Processador interativo em cascata (AutoML Vertex + Gemini Proxy): localiza os retângulos dos produtos na imagem e executa a decodificação OCR detalhada do produto (Nome, Lote, Código SKU, Volume, Níveis de Estoque).
  - Formulário administrativo de validação física das coordenadas, classes identificadas, e nível de confiança preditiva.
  - Envio e catalogação integrada que armazena os dados finais estruturados no repositório de simulação/produção.
* **Regras de Negócio Associadas**:
  - **Validação de Tamanho e Formato**: Imagens devem possuir obrigatoriamente formato `JPEG`, `PNG` ou `WEBP` com tamanho máximo restrito a 12MB.
  - **Limite de Imagens Hostis**: Imagens que acionarem as barreiras éticas de segurança (harassment, hate speech, explicit content) são bloqueadas antes de serem processadas pelo AutoML.
  - **Consistência de Classificação**: O auditor de campo pode interagir mudando os dados recuperados pelo robô antes de salvar no BigQuery local. Essa alteração humana incrementa o campo de validação "Status de Auditoria" para `Aprovado com Correção Manual`.
* **Permissões Necessárias**:
  - `AUDITOR_ROLE` ou `ADMIN_ROLE`.

---

### 2. Painel Central de Controle Analítico (`dashboard`)

Módulo gerencial em tempo real que sintetiza o progresso global das marcas.

* **Funcionalidades Principais**:
  - **Indicadores de Desempenho (KPIs)**: Totalização de SKU auditados, índice de conformidade global das prateleiras analisadas, latência média das inferências do AutoML, e percentual de aproveitamento por marca comercial.
  - **Monitoramento de Share of Shelf**: Gráficos analíticos demonstrando a proporção exata de espaço ocupado por Coca-Cola, Pepsi, Ambev ou marcas locais parceiras.
  - **Cronologia Detalhada**: Lista unificada de eventos operacionais recentes contendo ID do ativo, nome do produto, data exata do processamento, analista responsável, e alertas de baixa presença de estoque.
* **Regras de Negócio Associadas**:
  - **Cálculo de SLA Técnico**: A eficiência métrica do pipeline de inteligência artificial de classificação deve ser mapeada agregando a latência do pipeline em microrgregadores (valores acima de 3.000 ms disparam um alerta visual de degradação da infraestrutura).
  - **Regra de Conformidade**: Considera-se um ativo em conformidade se o nível de confiança extraído pela combinação AutoML + Gemini for superior a 75%.
* **Permissões Necessárias**:
  - `AUDITOR_ROLE`, `ANALISTA_ROLE` ou `ADMIN_ROLE`.

---

### 3. Ambiente do Console BigQuery (`bigquery`)

Demonstração e replicação prática da consistência de dados armazenada nos repositórios BigQuery da GCP do cliente corporativo.

* **Funcionalidades Principais**:
  - **Mapeador de Esquemas (Schema Metadata)**: Visualizador estruturado e interativo da anatomia de tabelas analíticas (ex: `gcp_auditoria.gondolas_inventario`).
  - **Visualizador de Consultas SQL (SQL Catalog)**: Biblioteca de consultas comuns otimizadas (Query para cálculo de Share of Shelf em tempo real, consulta de rotatividade de estoque crítico e logs analíticos históricos).
  - **Tabela de Dados Consolidados**: Paginação unificada das informações mapeadas para BigQuery, permitindo busca textual rápida, ordenação dinâmica por nível de conformidade e filtros por marcas parceiras.
* **Regras de Negócio Associadas**:
  - **Nomenclatura Canônica**: Os IDs de tabelas devem obrigatoriamente respeitar a separação por sub-namespaces corporativos.
  - **Mapeamento de Nulos**: Caso o AutoML falhe na extração geométrica, as coordenadas de caixas delimitadoras (`boundingBox`) devem ser estruturadas no formato canônico padrão `JSON` nulo estruturado para não inviabilizar importações futuras em ferramentas de Business Intelligence (ex: Looker Studio).
* **Permissões Necessárias**:
  - `ANALISTA_ROLE` ou `ADMIN_ROLE`.

---

### 4. Módulo de Relatórios Operacionais (`reports`)

Ambiente analítico com forte teor informacional e utilitários de exportação corporativa.

* **Funcionalidades Principais**:
  - Visualizador tabular compacto e dinâmico de todos os ativos validados.
  - Gráfico automatizado de distribuição geo-espacial e dispersão analítica de conformidade vs latência de OCR.
  - Filtros instantâneos baseados em regras de negócio cruciais (Estoque Crítico, SKUs Desconhecidos, Status de Validação Manual).
  - Mecanismo integrado de exportação em formato padrão CSV estruturado.
* **Regras de Negócio Associadas**:
  - **Controle de Exportação em Lote**: A geração e compilação do arquivo CSV de download deve ser executada inteiramente em memória a fim de garantir aderência a padrões de conformidade corporativos locais e privacidade de dados.
* **Permissões Necessárias**:
  - `ANALISTA_ROLE` ou `ADMIN_ROLE`.

---

### 5. Guia do Engenheiro GCP (`guide`)

Manual técnico operacional vivo projetado de forma dinâmica para apoiar novos engenheiros na ativação e integração de serviços reais na nuvem corporativa do Google Cloud Platform.

* **Funcionalidades Principais**:
  - Fornece roteiros de deploy unificados via comandos diretos no `gcloud CLI`.
  - Apresenta modelos estruturados prontos de scripts Terraform IA para a orquestração e criação automática do banco de dados analítico e buckets de armazenamento.
  - Apresenta os guias de concessão exata de políticas IAM de privilégio mínimo.
* **Regras de Negócio Associadas**:
  - Toda documentação de infraestrutura é atualizada via atualizações sistêmicas baseadas em novas regras corporativas de segurança e boas práticas GCP.
* **Permissões Necessárias**:
  - Acesso público padrão para desenvolvedores homologados na aplicação.

---

## Passo C: Documentação Técnica da API (RESTful Proxy)

O backend Express expõe um barramento REST estruturado e tipado sob o prefixo de rota `/api/*`. Ele lida com o gerenciamento de configurações, proxy das requisições Vertex AI e persistência histórica.

```
                  ┌──────────────────────┐
                  │   Rotas da API REST  │
                  └──────────┬───────────┘
          ┌──────────────────┼──────────────────┐
          ▼                  ▼                  ▼
   /api/assets        /api/automl-predict  /api/safety-logs
```

---

### 1. Obter Lista de Ativos Cadastrados
Retorna o acervo unificado dos canais de auditoria catalogados localmente e integrados no painel.

* **Endpoint:** `/api/assets`
* **Método:** `GET`
* **Parâmetros de Query:** Nulo (Retorno completo em lote)
* **Exemplo de Resposta (Status `200 OK`):**
```json
[
  {
    "id": "as-98213-9a8",
    "name": "Coca-Cola Original 350ml",
    "category": "Refrigerantes",
    "confidence": 94.5,
    "scannedAt": "2026-06-18T11:00:00Z",
    "status": "Audited",
    "imageUrl": "https://storage.googleapis.com/auditoria-ativos-bucket/as-98213-9a8.jpg",
    "metadata": {
      "gcsBucket": "auditoria-ativos-bucket",
      "gcsKey": "uploads/as-98213-9a8.jpg",
      "gcsUri": "gs://auditoria-ativos-bucket/uploads/as-98213-9a8.jpg",
      "bigquerySync": true,
      "bigqueryRowId": "65ab-12de-98df",
      "additionalInfo": {
        "inferenceSource": "AutoML Vertex API",
        "automlLatencyMs": 350,
        "cascadeEnhanced": true
      }
    },
    "location": "Supermercado Exemplo - Gôndola Principal 03",
    "boundingBoxes": [
      {
        "label": "Coca-Cola 350ml",
        "ymin": 0.12,
        "xmin": 0.34,
        "ymax": 0.45,
        "xmax": 0.56
      }
    ]
  }
]
```

---

### 2. Registrar Novo Ativo Auditado
Salva as informações físicas de um ativo identificadas no ponto de venda e as insere na cadeia de dados.

* **Endpoint:** `/api/assets`
* **Método:** `POST`
* **Cabeçalhos de Requisição:** `Content-Type: application/json`
* **Corpo da Requisição (Payload):**
```json
{
  "name": "Pepsi Lata 350ml",
  "category": "Refrigerantes",
  "confidence": 89.2,
  "imageUrl": "data:image/png;base64,iVBORw0KGgoAAAANS...",
  "location": "Supermercado B - Checkstand 02",
  "boundingBoxes": [
    {
      "label": "Pepsi 350ml",
      "ymin": 0.18,
      "xmin": 0.40,
      "ymax": 0.52,
      "xmax": 0.61
    }
  ],
  "gcpUri": "gs://auditoria-ativos-bucket/uploads/pepsi_350.png"
}
```
* **Exemplo de Resposta (Status `201 Created`):**
```json
{
  "success": true,
  "message": "Ativo registrado de forma unificada no repositório de auditorias.",
  "asset": {
    "id": "as-73bf1-a8d",
    "name": "Pepsi Lata 350ml",
    "category": "Refrigerantes",
    "confidence": 89.2,
    "scannedAt": "2026-06-18T13:42:00.123Z",
    "status": "Audited",
    "imageUrl": "https://storage.googleapis.com/auditoria-ativos-bucket/uploads/pepsi_350.png",
    "metadata": {
      "gcsBucket": "auditoria-ativos-bucket",
      "gcsKey": "uploads/pepsi_350.png",
      "gcsUri": "gs://auditoria-ativos-bucket/uploads/pepsi_350.png",
      "bigquerySync": true,
      "bigqueryRowId": "row-73bf1-a8d-bc1"
    },
    "location": "Supermercado B - Checkstand 02",
    "boundingBoxes": [
      {
        "label": "Pepsi 350ml",
        "ymin": 0.18,
        "xmin": 0.40,
        "ymax": 0.52,
        "xmax": 0.61
      }
    ]
  }
}
```

---

### 3. Processar Predição AutoML Vision
Despacha dados brutos de imagem para predição direta nos endpoints e pipelines analíticos de AutoML cadastrados.

* **Endpoint:** `/api/automl-predict`
* **Método:** `POST`
* **Cabeçalhos de Requisição:** `Content-Type: application/json`
* **Corpo da Requisição (Payload):**
```json
{
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQE...",
  "fileName": "gondola_refrigerantes.jpg"
}
```
* **Exemplo de Resposta (Status `200 OK` - Com Endpoint Ativo):**
```json
{
  "success": true,
  "source": "AutoML Vertex API",
  "latencyMs": 425,
  "detectedAssets": [
    {
      "id": "retail-001",
      "category": "Gondola Refrigerantes",
      "confidence": 98.7,
      "boundingBox": {
        "ymin": 0.05,
        "xmin": 0.1,
        "ymax": 0.95,
        "xmax": 0.9
      }
    }
  ]
}
```

---

### 4. Consultar Configurações AutoML Ativas
Recupera a estratégia de inferência e de conexões ativas com o Vertex AI.

* **Endpoint:** `/api/automl-config`
* **Método:** `GET`
* **Exemplo de Resposta (Status `200 OK`):**
```json
{
  "enabled": true,
  "endpointId": "9182736455463728192",
  "scoreThreshold": 0.65,
  "cascadeEnabled": true
}
```

---

### 5. Alterar Parâmetros AutoML Vision
Atualiza o ID do Endpoint e outras configurações do pipeline analítico.

* **Endpoint:** `/api/automl-config`
* **Método:** `POST`
* **Cabeçalhos de Requisição:** `Content-Type: application/json`
* **Corpo da Requisição (Payload):**
```json
{
  "enabled": true,
  "endpointId": "8586730219504820128",
  "cascadeEnabled": false
}
```
* **Exemplo de Resposta (Status `200 OK`):**
```json
{
  "success": true,
  "config": {
    "enabled": true,
    "endpointId": "8586730219504820128",
    "scoreThreshold": 0.65,
    "cascadeEnabled": false
  }
}
```

---

### 6. Consultar Incidentes de Moderação e Segurança (Safety Logs)
Retorna os logs históricos das violações de conformidade de upload interceptados no servidor.

* **Endpoint:** `/api/safety-logs`
* **Método:** `GET`
* **Exemplo de Resposta (Status `200 OK`):**
```json
[
  {
    "id": "saf-1718721245",
    "timestamp": "2026-06-18T13:14:05.123Z",
    "fileName": "captura_inadequada.png",
    "reason": "Conteúdo impróprio de alta violência visual detectado por heurística de segurança",
    "userEmail": "admin@assetguard.corp"
  }
]
```

---

## Passo D: Guia do Desenvolvedor - Instalação, Configuração e Deploy

Siga detalhadamente as instruções de engenharia abaixo para configurar, inicializar e implantar a plataforma de auditoria com sucesso em ambiente local ou de produção.

### 1. Pré-requisitos de Sistema

* **Node.js**: É obrigatório o runtime Node.js na versão **v18 ou v20+** LTS instalada.
* **npm**: Gerenciador de pacotes padrão na versão **v9+**.
* **Conta GCP (Google Cloud Platform)**: Necessária para credenciar conexões do servidor com serviços Cloud de produção de verdade (Storage, BigQuery, AutoML).
* **CLI do gcloud**: Utilitário de linha de comando do Google Cloud configurado localmente.

---

### 2. Configurações de Variáveis de Ambiente (`.env`)

Crie e popule um arquivo contendo as chaves necessárias na raiz do projeto.

```env
# URL e configurações de Ingress (Não mude a porta, o proxy mapeia 3000)
PORT=3000
NODE_ENV=development

# Credencial mestre de inferência em cascata e verificação ética
GEMINI_API_KEY=AIzaSy...seu_token_aqui...

# Identificação GCP e conexões físicas reais
GCP_PROJECT_ID=nome-do-seu-projeto-gcp
GCP_LOCATION=us-east5

# Configurações de Storage e BigQuery
GCP_GCS_BUCKET_NAME=auditoria-ativos-varejo-bucket
GCP_BIGQUERY_DATASET=gcp_auditoria
GCP_BIGQUERY_TABLE=gondolas_inventario
```

---

### 3. Passo a Passo do Setup de Instalação e Desenvolvimento Local

1. **Clonagem e Preparação do Workspace**:
   Abra um terminal no diretório do projeto e garanta a inicialização limpa:
   ```bash
   # Remova módulos legados temporários se houver conflitos anteriores
   rm -rf node_modules package-lock.json

   # Instale todas as dependências declaradas no package.json com segurança
   npm install
   ```

2. **Garantia de Autorização e Credenciais GCP (Local)**:
   Se estiver depurando localmente com chamadas reais aos endpoints Vertex AI e BigQuery, você deve se autenticar via Application Default Credentials (ADC) no terminal local:
   ```bash
   # Autentique no seu console corporativo
   gcloud auth login

   # Gere as credenciais locais locais para o servidor Express interceptar via SDK
   gcloud auth application-default login
   ```

3. **Execução em Modo de Desenvolvimento**:
   Para iniciar o servidor híbrido Express configurado com o roteador de desenvolvimento interativo Vite:
   ```bash
   npm run dev
   ```
   Acesse a ferramenta em tempo real através do navegador padrão no endereço: `http://localhost:3000`.

---

### 4. Build de Produção e Deploy do Sistema

O sistema foi otimizado para compilar o backend no formato unificado CommonJS e empacotar todos os arquivos do cliente React estáticos dentro da pasta `dist/`.

1. **Compilação do Pacote**:
   Execute o script de build declarativo:
   ```bash
   npm run build
   ```
   * O pipeline executa dois passos sequenciais:
     - `vite build`: Transpila o SPA e agrupa os recursos visuais React.
     - `esbuild server.ts ...`: Empacota o servidor Express em um único arquivo ultra-otimizado localizado em `dist/server.cjs`, perfeito para subir instâncias de container rápidas.

2. **Execução Standalone de Produção**:
   Para levantar o sistema compilado na porta `3000`:
   ```bash
   npm run start
   ```

3. **Deploy em Imagem Container (Dockerfile de referência para GCP Cloud Run)**:
   ```dockerfile
   FROM node:18-alpine

   WORKDIR /app

   COPY package*.json ./
   RUN npm ci --only=production

   COPY dist/ ./dist
   COPY data/ ./data

   ENV NODE_ENV=production
   ENV PORT=3000

   EXPOSE 3000

   CMD ["node", "dist/server.cjs"]
   ```

---

## 5. Arquitetura do Modelo de Dados (Tabela BigQuery)

Ao registrar novos ativos, as linhas inseridas no barramento do BigQuery seguem estritamente este mapeamento esquemático e conceitual em SQL:

```sql
CREATE OR REPLACE TABLE `gcp_auditoria.gondolas_inventario` (
  ativo_id STRING OPTIONS(description="ID gerado na ingestão do ativo"),
  nome_produto STRING OPTIONS(description="Nome decodificado por OCR"),
  marca STRING OPTIONS(description="Marca classificada pelo pipeline IA"),
  nivel_confianca FLOAT64 OPTIONS(description="Grau de certeza estimado de predição"),
  data_auditoria TIMESTAMP OPTIONS(description="Data e hora UTC da coleta"),
  status_inspecao STRING OPTIONS(description="Estado de validação pelo auditor de campo"),
  coordenadas_json JSON OPTIONS(description="Coordenadas geográficas das caixas delimitadoras"),
  midia_url STRING OPTIONS(description="Link seguro de imagem persistida no bucket GCS")
);
```

Este mapa assegura conformidade total no armazenamento e consistência na recuperação técnica de dados analíticos no chão de loja.
