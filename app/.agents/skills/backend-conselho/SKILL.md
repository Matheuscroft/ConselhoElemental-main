---
name: backend-conselho
description: Orienta Matheus e Astro Boy na auditoria, implementação e documentação do backend do Conselho Elemental, preservando contratos core, autenticação, persistência e adapters. Use para APIs, sincronização e funções de servidor deste projeto.
---

# Backend do Conselho

Comece pelo próximo item aberto de `docs/PENDENCIAS.md`, pelo mapa `docs/README.md` e pelos capítulos pertinentes (`docs/01-Domain-Core/00-Entidades.md` é a referência das entidades). A documentação descreve a intenção; inspecione stores (`src/stores/`, `src/stores/app/`), `src/lib/backup/`, `src/lib/domain/` e `supabase/` antes de propor mudanças.

1. Reproduza o caso e descreva o contrato existente, o esperado e o resultado.
2. Aproveite persistência, auth, adapters e motor existentes; nada de caminho paralelo de pontuação ou histórico. Isolamento por usuário e limites de entrada sempre. Variáveis `VITE_*` são públicas: segredos só no servidor.
3. Migrações em `supabase/migrations/`: o banco de teste (`tests/backup/load-account-db.mjs`) aplica todas em ordem; teste a nova pela suíte. No servidor, só depois de mostrar o SQL a Matheus e receber o "sim".
4. Teste isolamento, auth, entrada inválida, repetição, persistência após recarregar e falhas do contrato alterado. Separe mocks de chamadas reais. Suítes Deno rodam por `tests/workout/deno-suites.test.mjs`.
5. XP, Prana e pontuação: só com aprovação explícita de Matheus.
6. Ao publicar: uma linha em `docs/CHANGELOG.md` e o item marcado em `docs/PENDENCIAS.md`. Se uma regra mudou, atualize o capítulo dela ou crie um ADR em `docs/04-ADRs/`. Sem relatórios de lote.
