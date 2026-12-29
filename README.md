# FRAME / AI — Content Automation Studio

Protótipo de interface para um estúdio de automação e aprovação de vídeos curtos (Reels / TikTok) com apoio de IA.

> **Status atual:** Protótipo funcional de **frontend** com dados fictícios salvos no `localStorage`. A integração com o **backend** está em planejamento.

---

## O que já está disponível

Tudo roda atualmente no arquivo único [`index.html`](index.html), com 8 telas:

- **Início** — criação de vídeo (por assunto livre ou sugestão da IA), resumo de pendências, progresso de produção e controle de gasto mensal.
- **Aprovar** — visualização em grade com:
  - Abas com contadores (`Todos`, `Pendentes`, `Aprovados`, `Reprovados`)
  - Controle de **Autoaprovar** (`Só vídeos novos` ou `Novos e pendentes`)
  - Ações rápidas por card (`✓ Aprovar` / `✕ Reprovar` / `↺ Restaurar`)
  - Selo de alerta para vídeos **Sem fonte confiável** (com confirmação antes de aprovar)
  - Paginação (6 vídeos por página) e atalhos no card selecionado (`A` aprova, `J` abre ajustes, `P` seleciona o próximo)
- **Vídeo** — linha do tempo das cenas, solicitação de ajuste/refação por cena, versões por idioma e ações de status.
- **Calendário** — visão dos próximos 7 dias, edição de data/hora e autorização de publicação.
- **Ideias** — lista de temas sugeridos com pontuação de potencial e criação com um clique.
- **Biblioteca** — busca e filtro por status de todos os vídeos.
- **Analytics** — métricas simuladas de desempenho por plataforma e idioma.
- **Ajustes** — voz, estilo visual, idiomas, contas conectadas, piloto automático e limite mensal.

---

## Como rodar localmente

Como o projeto ainda é um protótipo estático, você pode:

1. **Abrir diretamente:** dê um duplo clique em `index.html` no navegador.
2. **Ou usar um servidor local:**
   ```bash
   # Python
   python -m http.server 5500
   ```
   Depois acesse `http://localhost:5500`.

> Para resetar os dados simulados, vá em **Ajustes → Restaurar dados de demonstração**.

---

## Estrutura planejada (Frontend + Backend)

Assim que a stack e o contrato de API do backend forem definidos, o projeto será organizado em:

```text
aihubworkflow/
├── frontend/          # Interface web (HTML/CSS/JS ou framework)
├── backend/           # API, fila de geração, integrações e banco de dados
├── .gitignore
└── README.md
```

---

## Alinhamento pendente com o Backend

Checklist para definir antes de iniciar a integração:

- [ ] **Stack do backend** (ex.: Node/Express, Python/FastAPI, etc.)
- [ ] **Stack do frontend** (manter HTML/CSS/JS puro ou migrar para Vite/React)
- [ ] **URL base da API** em desenvolvimento e se haverá **autenticação**
- [ ] **Contrato de endpoints (JSON)** para vídeos, cenas, aprovação, calendário, ideias, analytics e ajustes
- [ ] **Atualização de progresso (`pct`)** — polling, WebSocket ou SSE
- [ ] **Formato de entrega de mídia** (URL MP4/HLS, thumbnail, etc.)

---

## Contribuição

1. Crie uma branch para sua tarefa (`frontend/...` ou `backend/...`).
2. Faça commits objetivos e descritivos.
3. Abra um Pull Request antes de mesclar na `main`.
