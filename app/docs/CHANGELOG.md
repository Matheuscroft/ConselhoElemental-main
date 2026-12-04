# Changelog

Uma linha por publicação na `main`, a mais nova no topo: data, commit e o que mudou para quem usa ou mantém o app. Detalhes ficam no commit e no item de [PENDENCIAS.md](PENDENCIAS.md). O histórico anterior a 02/12/2026 está em [archive/](archive/).

- 04/12/2026 · `aa07362` · água: "Outro valor" para lançar uma quantidade livre em ml; a página mostra a hora em que a meta foi alcançada e quanto o dia passou dela (passar é livre, sem punição); cada registro guarda a meta do dia, para o histórico; a água fica fora da Harmonia do dia (regra B, revisável). Sem mudança de XP nem de Prana.
- 04/12/2026 · `6518e20` · Pilares reúne elementos, áreas e subáreas: `/pilares/:elemento` e `/pilares/:elemento/:area` no lugar das telas de Santuário e Domínios (rotas antigas removidas, sem redirecionamento); áreas são cartões que entram com um toque, com glifo e números à vista; "Nova área" na tela do elemento; trilha de volta e transição entre níveis. Nada muda no placar de Ciclos nem no XP.
- 04/12/2026 · `26992ce` · módulo de Hidratação, fase 1: recipientes, registro por volume, meta pelo perfil, ciclo diário concluído ao alcançar a meta, entrada pela subárea Hidratação; em localhost o login com Google volta para o localhost. Sem mudança de XP nem de Prana.
- 04/12/2026 · `544547c` · limpeza: saem 87 arquivos que o app não usava (componentes `ui` sem uso, peças trocadas em redesenhos, a cena antiga do Despertar, cópias `*.css-E`, 5 imagens) com os 53 testes que só verificavam esse código, e 31 pacotes; `useDeZero`, `toDayStamp`, os formatadores de treino e `canonicalJson` ficam com uma cópia só (teste novo prova o mesmo texto da sincronização); nada muda na tela nem no XP.
- 04/12/2026 · `2ab5470` · rotações com um estado só: sai `isActive`, fica `status` (`ACTIVE`, `PAUSED`, `PLANNING`); rotações salvas são convertidas ao carregar, nada muda na tela nem no XP.
- 04/12/2026 · `e4805e7` · última limpeza dos nomes internos: com todos os aparelhos na versão nova, saem a conversão dos nomes antigos, a marcação `$lists` nas linhas de encargos e ciclos e a leitura de cópias exportadas antes de 04/12/2026; XP idêntico.
- 04/12/2026 · `5ca36dd` · nomes internos, parte 4: encargos, ciclos e passos ficam só com `sortOrder` (sai `displayOrder`) e sem a lista `children`, sempre vazia; o progresso salvo antes é convertido ao carregar, XP idêntico.
- 03/12/2026 · `06a25ef` · nomes internos, parte 3: o progresso salvo guarda encargos, ciclos e passos numa lista `actions`, cada um com `kind`; as linhas da conta não mudam e cópias antigas abrem igual, XP idêntico.
- 03/12/2026 · `7e20a12` · nomes internos, parte 2: o progresso salvo guarda os passos numa lista só, cada um apontando para o pai em `parentId`, como a conta; cópias antigas abrem igual, XP idêntico.
- 03/12/2026 · `e07903c` · nomes internos, parte 1: encargos, ciclos e passos usam só `title`, `areaId` e `subareaId`; o progresso salvo antes é convertido ao carregar, com XP e pontuação iguais.
- 03/12/2026 · `2c9f4e6` · o progresso passa a ficar no IndexedDB (sem o limite de ~5 MB do localStorage); na primeira abertura ele muda de lugar sozinho, conferido antes de sair do localStorage.
- 02/12/2026 · `9caf09b` · sincronização por registro, etapa 6: um item novo ou movido envia só ele (posições espaçadas) e o outro aparelho recebe a mudança na hora, por um aviso privado da conta (`sync_change_ping`, aplicada); a checagem a cada minuto continua como reserva.
- 02/12/2026 · `85c5148` · sincronização por registro, etapa 5 (a limpeza): sai o arquivo único do app e do servidor (`remove_single_archive`, aplicada), com suas funções e o consentimento `allProfilesConfirmed`; a junção sai na ordem do app, sem reenvio de reordenação ao outro aparelho.
- 02/12/2026 · `c7d9873` · sincronização por registro, etapa 4 (a virada): o app salva e lê a conta registro por registro; na primeira abertura, o aparelho junta o que estava no arquivo único e envia tudo como linhas. O arquivo único deixa de ser gravado.
- 02/12/2026 · `0833ed1` · sincronização por registro, etapa 3: o motor que junta e envia registro por registro (`src/lib/sync/record-sync.ts`, `sync-transport.ts`), testado com dois aparelhos contra o mesmo SQL do servidor; o app ainda não o usa.
- 02/12/2026 · `1032199` · sincronização por registro, etapa 2: tabelas e funções do servidor (`per_record_sync`, aplicada no Supabase); o app ainda não as usa.
- 02/12/2026 · `41e79f0` · sincronização por registro, etapa 1 ([ADR-005](04-ADRs/ADR-005-Sincronizacao-Por-Registro.md)): o progresso salvo vira linhas das tabelas do modelo e volta igual; ainda sem uso no app.
- 02/12/2026 · `7645e24` · documentação organizada (item 18): mapa em `docs/README.md`, histórico em `docs/archive/`, processo de IA em `app/.agents/processo/`, instruções dos agentes reescritas e estrutura conferida a cada publicação.
- 02/12/2026 · `3beb517` · passos e subciclos ganham fatias próprias no store.
- 02/12/2026 · `05c798b` · o store principal é dividido em fatias por domínio (item 20).
- 02/12/2026 · `6017a0a` · sai o passo de abertura do recomeço; todos os aparelhos já abriram a versão nova.
- 02/12/2026 · `1986d6f` · saem as travas de liberação sempre ligadas, a cadeia de testes histórica e scripts de ensaio quebrados.
- 02/12/2026 · `731880b` · Prana continua na tela, mas não sobe nem desce por enquanto.
- 02/12/2026 · `8657985` · recomeço limpo: um sistema de treino, sem perfis, um formato salvo; progresso das contas apagado no servidor (logins mantidos).
