# Regras do app (Domínio do Mago)

Leia antes o [AGENTS.md da raiz](../AGENTS.md).

## Produto

Gestão pessoal gamificada com magia elemental: encargos, ciclos (hábitos), jornadas, grandes obras, treinos, saúde, estudos e acompanhamento emocional, celular primeiro. React + Vite + TypeScript, estado em Zustand, conta e sincronização no Supabase, publicação na Vercel a partir da `main`.

## Decisões e domínio

- **XP, Prana e pontuação são decisões de Matheus.** Nenhuma mudança de fórmula, fator, teto, fonte de tempo ou regra de pontuação sem aprovação explícita dele. Autorização para layout, pull ou push não cobre regra de domínio.
- Preserve dados, progressão e funcionalidades ao mexer na interface. Um motor de pontuação, um modelo de hábitos e uma persistência: não criar paralelos.
- A documentação descreve a intenção; o código e os testes dizem o que existe. Onde divergirem, vale o código, e o capítulo é corrigido junto com a mudança.
- Não declarar aprovado um teste que não foi executado.

## Documentação

Mapa e regras em [docs/README.md](docs/README.md). Em resumo:

- Backlog: `docs/PENDENCIAS.md`. Publicações: `docs/CHANGELOG.md` (uma linha por publicação).
- Regras do domínio em `docs/01-Domain-Core/`, arquitetura e design system em `docs/02-Platform-Architecture/` (toda tela nova segue o [estilo do guia](docs/02-Platform-Architecture/11-Estilo-do-Guia.md)), decisões em `docs/04-ADRs/`, procedimentos em `docs/operacao/` (publicar, migrar, testar: [PUBLICAR.md](docs/operacao/PUBLICAR.md)).
- Sem relatórios de lote nem arquivos soltos. Se mudou uma regra, atualize o capítulo dela.
- `docs/archive/` é histórico, somente leitura.
- Processo de IA (boas-vindas, equipe de modelos, política de modelos, skills instaladas) em `.agents/processo/`.
- `tests/docs/structure.test.mjs` roda no `verify:release` e barra o deploy se a estrutura sair do mapa.

## Skills do projeto (`.agents/skills/`)

- `frontend-design`: criação ou reformulação visual (ler desde o início). Referências visuais do usuário prevalecem.
- `web-design-guidelines`, `composition-patterns`, `webapp-testing`, `improve-animations`, `motion-design`, `motion-react`: aplicar conforme a tarefa.
- `backend-conselho`: auth, isolamento, migrações e verificação no backend.
- `astro-boy`: coordenação e apresentação.
- `auto-versionamento`: registro de uma publicação (linha no CHANGELOG, item no backlog, versão quando couber).

Skill presente no repositório não comprova que o executor atual a carrega; confira antes.
