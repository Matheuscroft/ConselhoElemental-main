# Publicar, migrar e testar

Procedimento em vigor (02/12/2026). Comandos rodam dentro de `app/`.

## Antes de publicar

1. `npm run verify:release`: tipos (`tsc -b`), a suíte inteira (`tests/**` e `scripts/**`, arquivos `*.test.mjs`) e o lint. Inclui a conferência da estrutura da documentação (`tests/docs/structure.test.mjs`).
2. `npm run build`.
3. Uma linha no [CHANGELOG](../CHANGELOG.md) e o item marcado em [PENDENCIAS](../PENDENCIAS.md).
4. Commit com mensagem que diga o que mudou para quem usa.

## Publicar

- O repositório é `Matheuscroft/ConselhoElemental-main`, branch `main`. Antes do push: `git fetch` e conferir que é avanço direto (fast-forward). Sem push forçado.
- A Vercel publica cada push na `main` em `https://conselho-elemental-main.vercel.app` com `npm run build:release` (`verify:release` + `build`); se um teste falhar, o deploy não acontece. O GitHub Actions (`.github/workflows/quality.yml`) roda o mesmo.
- Conferir a versão no ar em `/app-version.json`.
- Nunca publicar `.env`, perfis locais (`app/.astro-boy/`), credenciais ou sessões.

## Migrações do servidor (Supabase)

- Ficam em `supabase/migrations/`, em ordem pelo nome. O push não aplica migração nenhuma.
- Mostrar o SQL a Matheus e aplicar só com o "sim" dele.
- O banco de teste (`tests/backup/load-account-db.mjs`) aplica todas as migrações da pasta em ordem, como o servidor; uma migração nova é testada pela suíte antes de ir ao servidor.

## Regras que não mudam sem Matheus

Fórmulas de XP e Prana, fatores, tetos, fontes de tempo e regras de pontuação: só com aprovação explícita de Matheus. Documentação, ADR ou teste não substituem essa aprovação.
