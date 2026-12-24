# Documentação do Domínio do Mago

Mapa de onde cada coisa fica. Organizado em 02/12/2026 (item 18 das pendências). A estrutura é conferida a cada publicação por `tests/docs/structure.test.mjs`: um arquivo fora do lugar barra o deploy.

| Onde | O que fica ali |
|---|---|
| [PENDENCIAS.md](PENDENCIAS.md) | O backlog, na ordem combinada com Matheus. Marcar `[x]` com data e commit ao concluir. |
| [CHANGELOG.md](CHANGELOG.md) | Uma linha por publicação, a mais nova no topo. |
| [00-Overview/](00-Overview/) | Visão geral e glossário. |
| [01-Domain-Core/](01-Domain-Core/) | Regras do domínio: entidades, hierarquia, pontuação e Prana, astrologia, modalidades de treino, tradições mágicas (levantamento com fontes). |
| [02-Platform-Architecture/](02-Platform-Architecture/) | Como o app é construído: módulos, ações e hábitos, lista diária, IA e voz, Grimório, fluxos e UX. |
| [04-ADRs/](04-ADRs/) | Decisões, uma por arquivo (`ADR-NNN-titulo.md`). |
| [operacao/](operacao/) | Procedimentos em vigor: publicar, migrações, testes. |
| [assets/](assets/) | Imagens usadas pela documentação. |
| [generated/](generated/) | Arquivos gerados por scripts (não editar à mão). |
| [archive/](archive/) | Histórico até 02/12/2026: relatórios de lote, continuidade, fila e planos antigos. Somente leitura. |

Fora daqui:

- `app/.agents/processo/`: como os agentes de IA trabalham (coordenação, política de modelos, boas-vindas do Astro Boy).
- `app/.agents/skills/`: skills do projeto.

## Regras

1. **Nada solto.** Documento novo vai para a pasta do mapa que corresponde ao assunto. Se nenhuma serve, a mudança é no mapa (este arquivo e o teste), combinada com Matheus.
2. **Sem relatório de lote.** O que foi feito vai numa linha do `CHANGELOG.md` e no item do `PENDENCIAS.md`; os detalhes ficam no commit. Não criar `FECHAMENTO-*`, `REPASSE-*`, `STATUS-*`, `AUDITORIA-*` nem similares.
3. **Atualizar o que já existe.** Se uma regra mudou, edite o capítulo dela; não escreva um documento novo ao lado.
4. **`archive/` não muda.** Não editar, não acrescentar. Serve só para consulta; o que vale é o código, os testes e os capítulos acima.
5. **Sem `.diff`/`.patch` versionados.**

## Situação dos capítulos

Os capítulos de `01-Domain-Core` e `02-Platform-Architecture` foram escritos antes do recomeço limpo (02/12/2026). Onde um capítulo e o código divergirem, vale o código; corrija o capítulo ao mexer no assunto. A referência mais atual das entidades é [01-Domain-Core/00-Entidades.md](01-Domain-Core/00-Entidades.md).
