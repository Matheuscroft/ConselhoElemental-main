---
name: auto-versionamento
description: Registra uma publicação do Domínio do Mago (linha no CHANGELOG, item no backlog e, quando couber, versão no package.json). Use ao concluir uma mudança de código que vai para a main.
---

# Auto-versionamento

Use ao concluir uma mudança que será publicada na `main`.

## Registro (sempre)

1. **Uma linha** no topo de `app/docs/CHANGELOG.md`: `- DD/MM/AAAA · <commit> · <o que mudou para quem usa ou mantém o app>`. O commit pode ser preenchido depois do commit, na mesma publicação.
2. **O item** de `app/docs/PENDENCIAS.md` marcado `[x]` com data e commit, se a mudança fecha um item.

Não criar outro CHANGELOG, relatório de lote, comentário de versão no topo de arquivos de código nem documento novo para registrar a entrega. A estrutura é conferida por `app/tests/docs/structure.test.mjs`.

## Versão do produto

A versão oficial é `version` em `app/package.json` (e as duas posições do `package-lock.json`). Mude só quando Matheus ou Fábio pedirem uma versão nova; mantenha as três posições iguais e não regenere o lockfile inteiro para isso.
