# AI Hub Workflow — Content Automation Studio

Plataforma de revisão, aprovação e agendamento de vídeos curtos (Instagram / TikTok) gerados com IA.

## Stack

- **Frontend (`frontend/`):** Vite + React + TypeScript
- **Backend:** Node.js, Fastify, TypeScript, PostgreSQL e Cloudflare R2 *(a ser enviado pelo parceiro)*
- **Protótipo legado:** [`index.html`](index.html) na raiz (mantido como referência)

---

## Estrutura do projeto

```text
aihubworkflow/
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx
│       ├── index.css
│       ├── types.ts
│       ├── App.tsx
│       └── services/
│           ├── api.ts         # Cliente REST + modo mock (VITE_USE_MOCK)
│           └── mockData.ts    # Dados simulados enquanto o backend não sobe
├── index.html                 # Protótipo inicial em arquivo único
├── .gitignore
└── README.md
```

---

## Como rodar o frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Acesse `http://localhost:5173`.

- **Modo mock (`VITE_USE_MOCK=true`):** padrão enquanto o backend não está rodando localmente.
- **Modo API real (`VITE_USE_MOCK=false`):** conecta em `VITE_API_URL` (padrão `http://localhost:3000/api/v1`).

---

## Contrato da API (`/api/v1`)

- **Base URL:** `http://localhost:3000/api/v1`
- **Formato:** JSON em `camelCase`, IDs `UUID`, datas `ISO 8601`
- **Erros:** `{ statusCode, error, message, details? }`
- **Autenticação:** pendente (necessária antes de produção)

| Ação | Endpoint | Resposta |
|---|---|---|
| Listar vídeos | `GET /videos?status=&page=&pageSize=` | `{ videos, page, pageSize, total }` |
| Buscar vídeo | `GET /videos/:id` | `{ video }` |
| Pedir URL de upload | `POST /videos/upload-url` `{ sizeBytes }` | `{ upload }` |
| Registrar vídeo enviado | `POST /videos` `{ storageKey, title, description?, durationSeconds? }` | `{ video }` |
| Assistir ou baixar | `GET /videos/:id/url` (`?download=true` baixa) | `{ url, expiresInSeconds }` |
| Aprovar | `POST /videos/:id/approve` | `{ video }` |
| Reprovar | `POST /videos/:id/reject` `{ reason? }` | `{ video }` |
| Publicar ou agendar | `POST /videos/:id/publications` `{ platform, caption?, scheduledAt? }` | `{ publication }` |
| Listar publicações | `GET /publications?videoId=&status=&page=&pageSize=` | `{ publications, page, pageSize, total }` |
| Cancelar agendamento | `DELETE /publications/:id` | `204` (sem corpo) |
| Autoaprovação | `GET /settings` e `PATCH /settings` `{ autoApproveVideos }` | `{ settings }` |

### Enums
- **Status do vídeo:** `pending`, `approved`, `rejected`
- **Status da publicação:** `scheduled`, `processing`, `published`, `failed`
- **Plataformas:** `instagram`, `tiktok`

### Mídia e polling
- **Prévia de vídeo:** URL temporária de MP4 válida por 1 hora. O frontend sempre busca uma nova ao abrir o vídeo e nunca a persiste.
- **Polling de publicações:** a cada **30 segundos**.

### Pendente para próximas iterações
- Arquivar e restaurar vídeos *(prioridade)*
- Filtro de publicações por período para o calendário *(prioridade)*
- Ideias sugeridas, métricas, cenas, voz/estilo/idiomas e limite mensal (mockados por enquanto)

---

## Fluxo de Git

- Branches curtas por tarefa (`frontend/...`, `backend/...`).
- Pull Request para a `main` antes do merge.
