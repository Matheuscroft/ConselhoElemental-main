# Publicar, migrar e testar

Procedimento em vigor (23/12/2026, Matheus): a verificação completa roda no GitHub, não no computador de quem desenvolve. Assim vários chats trabalham ao mesmo tempo, um por módulo, sem disputar a máquina. Comandos rodam dentro de `app/`.

## 1. Desenvolver

- Um ramo e uma cópia de trabalho (worktree) por módulo, com `npm ci` próprio. Não apontar a `node_modules` para a de outra cópia: quando ela quebra, quebra para todos.
- No computador, só o que mudou: os testes do módulo e `tests/docs/structure.test.mjs` (`node --test <arquivos>`), `npx tsc -b` e `npx eslint <arquivos>`. A suíte inteira só para investigar uma falha.

## 2. Verificar no GitHub, antes de pedir o ok

1. Trazer a `main` para o ramo (`git fetch` e `git merge origin/main`).
2. Uma linha no [CHANGELOG](../CHANGELOG.md) e o item marcado em [PENDENCIAS](../PENDENCIAS.md), no próprio ramo. Commit com mensagem que diga o que mudou para quem usa.
3. `git push -u origin <ramo>` e `gh pr create --base main`. Abrir o pull request não publica nada no site.
4. O GitHub Actions (`.github/workflows/quality.yml`) roda `verify:release` (tipos, a suíte inteira, lint e a estrutura da documentação) e o build, em uns 5 minutos. Vários pull requests rodam ao mesmo tempo. Acompanhar com `gh pr checks <número> --watch`. Falhou: corrigir no ramo e enviar de novo.
5. Com tudo verde, contar o que ficou pronto e perguntar se pode publicar.

## 3. Publicar, com o ok

1. `git fetch`. Se a `main` avançou desde a verificação, trazê-la para o ramo, enviar e esperar o GitHub ficar verde de novo. Não precisa de outro ok, salvo se a junção mudar o que foi aprovado.
2. `gh pr merge <número> --merge --match-head-commit <commit verificado>`. Uma junção de cada vez.
3. A Vercel publica cada mudança na `main` em `https://conselho-elemental-main.vercel.app` com `npm run build:release` (`verify:release` + `build`); se um teste falhar, o deploy não acontece e o site fica na versão anterior. Conferir a versão no ar em `/app-version.json`.

A `main` não é travada: o envio direto continua possível para Matheus e Fábio. Quem enviar direto roda antes `npm run verify:release` e `npm run build`, faz `git fetch` e confere que é avanço direto (fast-forward). Nunca push forçado.

Nunca publicar `.env`, perfis locais (`app/.astro-boy/`), credenciais ou sessões. O repositório é público: o que vai para um ramo ou pull request já fica visível.

## Migrações do servidor (Supabase)

- Ficam em `supabase/migrations/`, em ordem pelo nome. O push não aplica migração nenhuma.
- Mostrar o SQL a Matheus e aplicar só com o "sim" dele.
- O banco de teste (`tests/backup/load-account-db.mjs`) aplica todas as migrações da pasta em ordem, como o servidor; uma migração nova é testada pela suíte antes de ir ao servidor.

## Regras que não mudam sem Matheus

Fórmulas de XP e Prana, fatores, tetos, fontes de tempo e regras de pontuação: só com aprovação explícita de Matheus. Documentação, ADR ou teste não substituem essa aprovação.
