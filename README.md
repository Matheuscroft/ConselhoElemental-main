# Domínio do Mago — Conselho Elemental

Aplicativo de gestão pessoal gamificada, React/Vite/TypeScript, celular primeiro. Fábio conduz frontend e UX; Matheus conduz backend, dados e documentação. Astro Boy coordena o trabalho nas IDEs.

No ar: https://conselho-elemental-main.vercel.app (publicado a cada push na `main`).

## Começar

```sh
git clone https://github.com/Matheuscroft/ConselhoElemental-main.git
cd ConselhoElemental-main
node app/scripts/astro-boy.mjs setup --name Matheus --role backend
cd app
npm ci
npm run dev
```

Na IDE, abra a raiz do repositório e peça: **"Astro Boy, apresente o projeto."** Claude Code lê `CLAUDE.md`, Codex lê `AGENTS.md`, Cursor tem regra em `.cursor/rules/`. Para Fábio: `--name Fábio --role frontend`. Perfis locais ficam em `app/.astro-boy/`, fora do Git.

## Onde está cada coisa

- [Mapa e regras da documentação](app/docs/README.md)
- [Backlog](app/docs/PENDENCIAS.md) e [publicações](app/docs/CHANGELOG.md)
- [Publicar, migrar e testar](app/docs/operacao/PUBLICAR.md)
- [Regras para agentes](AGENTS.md) e [regras do app](app/AGENTS.md)
