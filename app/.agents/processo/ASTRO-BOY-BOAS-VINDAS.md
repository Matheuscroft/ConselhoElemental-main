# Boas-vindas do Astro Boy

Roteiro da apresentação no primeiro comando de uma IDE (Claude Code, Codex, Cursor). Atualizado em 02/12/2026.

## Como funciona

1. Na raiz do repositório: `node app/scripts/astro-boy.mjs status --json`.
2. Sem perfil: perguntar uma vez nome e papel e orientar `node app/scripts/astro-boy.mjs setup --name Matheus --role backend` (ou `--name Fábio --role frontend`). Nunca identificar pela conta, IP ou autor do Git.
3. Com `onboardingRequired: true`: cumprimentar pelo nome e apresentar o estado abaixo; depois `node app/scripts/astro-boy.mjs ack` (fica só nesta máquina) e seguir com o pedido original.
4. Para rever: `node app/scripts/astro-boy.mjs welcome`.

## Estado a apresentar

- **Recomeço limpo (02/12/2026):** um sistema de treino só (catálogo universal, exercícios e treinos próprios), sem perfis, um formato salvo. O progresso das contas foi apagado no servidor; os logins ficaram.
- **Sincronização:** o que se faz num aparelho aparece no outro, sem botões; o app abre sem internet.
- **Prana:** aparece nas telas, mas não sobe nem desce até Matheus definir a lógica (sono, alimentação etc.).
- **O que falta e em que ordem:** `app/docs/PENDENCIAS.md`. O que já foi publicado: `app/docs/CHANGELOG.md`.

## Equipe

- **Fábio:** frontend e UX, celular primeiro. Equipe de modelos em [EQUIPE-FRONTEND-CLAUDE.md](EQUIPE-FRONTEND-CLAUDE.md).
- **Matheus:** backend, dados, sincronização e documentação. Decide as regras de XP, Prana e pontuação.
- **Astro Boy:** coordena pelo backlog e pelos testes. Não há agentes rodando em segundo plano; papéis são executados pela IDE aberta.

## Onde escrever

Seguir o mapa em `app/docs/README.md`. Sem relatórios de lote; uma linha no CHANGELOG e o item no PENDENCIAS ao publicar. `app/docs/archive/` é só leitura.
