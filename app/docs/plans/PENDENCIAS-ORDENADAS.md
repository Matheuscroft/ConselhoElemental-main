# Pendências ordenadas (Matheus, a partir de 30/11/2026)

Ordem combinada com Matheus: primeiro concluir a sincronização, depois o modelo de dados, depois a estrutura do projeto. Atacar em sequência; marcar `[x]` com data e commit ao concluir; não reordenar sem combinar.

Meta da sincronização, nas palavras dele: **tudo o que eu faço em um aparelho deve refletir no outro, sem botões pedindo para comparar, baixar ou usar offline.**

## A. Sincronização (concluir primeiro)

Aceite de 30/11 (Matheus, notebook + iPhone, deploy `0812a61`): a sincronização entre os dois aparelhos funcionou. Falhou só o uso sem internet: recarregar ou reabrir mostrava "offline", porque o app não tinha service worker (o navegador não tinha uma cópia do app para abrir).

Decisões de Matheus em 30/11/2026:
- **Offline**: service worker guarda o app (cerca de 2–3 MB) no primeiro acesso; imagens, 3D e sons ficam em cache conforme forem usados. A atualização continua pelo aviso "Atualizar".
- **Botões**: só um indicador discreto (salvo / sincronizando / sem internet), nenhum botão. "Sair da conta" fica no perfil; o reparo fica só em `/?progresso=reparar`. O primeiro login de um aparelho que já tem progresso junta tudo sozinho.
- **Arquitetura**: em duas etapas. Agora, manter o JSON e acrescentar aviso em tempo real, histórico de versões e trava contra esvaziar. Depois, junto com o bloco B, tabelas por registro.
- **Privacidade** (substituída em 30/11/2026 pelo padrão profissional, ver item 8): criptografia **total** no aparelho, com **código de recuperação** gerado no primeiro aparelho e digitado uma vez em cada aparelho novo. Perder o código e todos os aparelhos significa perder os dados. Consequências: o servidor deixa de conseguir ler, contar ou calcular estatísticas; a trava contra esvaziar precisa usar metadados (tamanho e contagens declaradas); as estatísticas do bloco B passam a ser calculadas no aparelho; nas tabelas por registro, só IDs, datas e tipo ficam legíveis.
- **Conclusão duplicada**: o mesmo hábito concluído em dois aparelhos no mesmo dia conta **uma vez** (contadores de quantidade continuam somando). Envolve XP: **Matheus decide** (as regras de XP são dele; 30/11/2026).
- **Migrations**: Claude aplica pela integração Supabase, depois de Matheus autorizá-la, sempre mostrando o SQL antes.
- **Segunda aba**: abre normalmente e acompanha a primeira; só uma aba conversa com a conta.

Ordem de execução:

1. [x] Aceite em aparelhos reais do lote de 30/11 — 30/11/2026, `0812a61`: sincronização ok, offline falhou (item 2).
2. [x] **App abre sem internet**: service worker com o app guardado + cache por uso; aviso "Atualizar" mantido. — 30/11/2026, `2bbd845` + `984c4bb`; aceite de Matheus no Samsung ("funcionou").
3. [x] **Retirar do uso normal todos os botões e telas manuais** — 30/11/2026, implementado e testado; aguarda aceite nos aparelhos depois do deploy: "Sincronizar agora"/"Conferir agora", "Conferir versões", "Usar só neste aparelho", "Guardar arquivo desta tentativa", "Conferir recibo sem reenviar", comparação lado a lado, opções avançadas. Indicador discreto no lugar. O primeiro login com progresso dos dois lados une automaticamente (sem base: nada se perde).
4. [x] **Segunda aba** acompanha a primeira em vez de mostrar "ocupado" — 30/11/2026: abre o app, mostra e edita o mesmo progresso; só a primeira aba fala com a conta; ao fechar a primeira, a segunda assume sem recarregar.
5. [x] **Regras de mesclagem por domínio** — 30/11/2026, decisões de Matheus (dono das regras de XP):
   - [x] Conclusões guardam o **dia do calendário** (`dateKey`, `src/lib/cycles/completion-day.ts`, `109acd8`); antigas continuam lidas pelo instante.
   - [x] **Um ciclo, um dia, uma conclusão**: par do mesmo ciclo e dia vindo de aparelhos diferentes fica com a que já estava na conta (senão a mais antiga); o XP da outra sai pelo valor gravado nela (`src/lib/backup/merge-completions.ts`). Duplicata que já existia num aparelho só não é mexida.
   - [x] **Derivados**: sequência, maior sequência e última conclusão dos ciclos que a junção mudou são recalculados; totais do perfil já são recalculados ao carregar os stores (`recomputeUserProgress`); nível é sempre calculado do XP.
   - [x] **Contadores** (XP, pontuação) somam a mudança de cada lado desde a base mesmo quando os dois lados mudaram igual (antes, dois aparelhos com +10 cada davam 10, e não 20).
   - [—] **Primeira junção sem base**: fica como está (maior XP). Só acontece com progresso antigo ou restaurado de arquivo; Matheus, 30/11/2026: "essas coisas antigas podemos desconsiderar, focar no atual".
   - [—] **Hora do servidor** no lugar do relógio do aparelho: adiado para o item 10 (Matheus, 30/11/2026).

6. [x] **Base da sincronização no IndexedDB**, em vez do localStorage (cota do iPhone) — 30/11/2026 (`account-sync-base.ts`, banco `conselho-elemental-sync`); localStorage só como reserva. Ficam no localStorage, de propósito: o envio pendente e a escolha pela metade (pequenos, comprimidos, passageiros e lidos de forma síncrona pelo protocolo) e **o próprio progresso** (os dois stores, ~2 MB em texto, que é o que de fato ocupa a cota).
   - [ ] **Progresso (stores) no IndexedDB**: maior ganho de espaço, mas muda a abertura do app (leitura assíncrona) e o protocolo que lê os stores de forma síncrona; fazer junto com o item 9 ou 10.
7. [x] **Migrations no Supabase** — 30/11/2026, decisão de Matheus: só o necessário.
   - [x] **Qualquer versão do app a partir de 0.1.85** (`20261130210000_account_any_app_version.sql` no servidor e `critical-progress.ts` no app): antes, cada número de versão novo parava todos os salvamentos até uma migration incluí-lo. O formato continua protegido por `schemaVersion = 1` e pelas checagens de estrutura.
   - [—] Histórico das últimas versões, trava contra esvaziar e aviso em tempo real: não agora (Matheus, 30/11/2026).
   - [—] Migrations 145 e `legacy_account_adoption`: já estão em vigor no banco (aplicadas por fora do histórico); nada a fazer. `progress_operation_stream` é rascunho do item 10.

8. [x] ~~Criptografia total com código de recuperação~~ → **padrão profissional** (Matheus, 30/11/2026, depois de comparar com o mercado: a maioria dos apps não usa código de recuperação). HTTPS, disco cifrado do Supabase, progresso em área privada com acesso só à própria conta; política de privacidade diz quem tem acesso e para quê; ninguém abre conteúdo de usuário sem motivo.
   - [ ] **Verificação em duas etapas** nas contas do Supabase de quem administra (Matheus e Fábio) — ação de cada um no painel do Supabase.
   - [—] Criptografia ponta a ponta: possibilidade futura e opcional, se privacidade virar diferencial do produto.

9. [x] **Simplificar o protocolo legado** de vínculo/tentativa/resolução/diário de restauração.
   - [x] **9a, remover o que está morto** — 30/11/2026: módulos sem uso (`account-data-inventory`, `account-operation-diff`, `account-operation-queue`, `authenticated-local-sync`, `legacy-account-guard`), a sincronização antiga por tabelas (`services/supabaseCloudSync.ts`, `supabaseImport.ts`) com os testes dela, o modo "só neste aparelho" (`?progresso=local`, `mount-local-only.ts`), a tela manual "Conecte sua jornada" (agora vai direto para a conta, que abre sozinha), funções sem chamada (`fastForwardUnchangedAccount`, `hasAccountTabAccess`) e o rascunho do item 10 (`progress_operation_stream` e `pushOperations`/`pullOperations`, que chamavam funções inexistentes no servidor; ficam no histórico do git).
   - [x] **9b, menos registros no uso normal** — 30/11/2026: no uso normal o app só cria **vínculo** e **envio pendente** (mais o marcador de modo, que vai dentro deles). A "escolha de versões" saiu inteira (`account-resolution.ts`, `account-conflict.ts`): trazer a conta para um aparelho vazio usa o mesmo caminho da junção (`uniteAccountProgress` com `keepLocal: false`), sem diário. Uma escolha antiga pela metade (só de versões anteriores) manda para "Reparar este aparelho". "Pausar envio" saiu (`pauseAccountTransferLocally`); um envio pausado antigo ainda é lido. A importação de arquivo (`?progresso=restaurar`) continua com o diário dela, porque o recurso existe.
10. [ ] **Tabelas por registro** (segunda etapa, junto com o bloco B): uma linha por registro com payload cifrado, `updated_at`/`deleted_at`, envio e leitura por cursor (o rascunho `account_operations` já existe).

### Itens novos de 30/11 (encaixados por Matheus)

- [x] **Uma tela de carregamento** do login até o Santuário (cena com a barra). — 30/11/2026.
- [x] **Excluir minha conta**: apaga tudo, na conta e neste aparelho (decisão de Matheus). — 30/11/2026; migration `20261130180000_account_delete_self.sql` precisa ser aplicada antes do deploy do botão.
- [x] **Trocar de conta no mesmo aparelho** — 30/11/2026: entrar com outra conta libera o aparelho quando a conta anterior já tem tudo (sem envio pela metade, progresso igual à última versão salva); senão avisa e não troca. "Sair da conta" envia o que falta antes de sair.
- [x] **Trocar senha dentro do app** ("Minha conta" → "Trocar senha") — 30/11/2026; cria senha para conta só Google; pede o código do e-mail quando o Supabase exige confirmação recente.
- [ ] **Outros aparelhos depois da exclusão**: hoje só param de sincronizar e pedem login; os dados locais continuam lá.

## B. Modelo de dados (detalhes em `MODELO-DE-DADOS-E-UNIFICACAO.md`)

**Entidades definidas em 01/12/2026** com Matheus: [`docs/01-Domain-Core/00-Entidades.md`](../01-Domain-Core/00-Entidades.md) é a referência para os itens abaixo (nomes, `actions`/`goals`/`goal_items`/`sequences`/`events`, planejado × executado, Forja e conversões, navegação por abrir no lugar e zoom). XP como soma dos eventos executados aprovado por Matheus ("o xp deveria apenas buscar dos registros executados").

11. [ ] Adaptador único com nomes canônicos (`title`, `area_id`, …); fim da gravação dupla `actions` + `tasks`/`habits` e das cópias embutidas em projetos e quests (que passam a vínculos `goal_items`); tela "Rituais" vira "Encargos".
   - [x] **11a, nome na tela** — 01/12/2026: "Ritual/Rituais" → "Encargo/Encargos" em todos os textos de tela (55 arquivos; só textos, nunca identificadores, ícones, rotas ou arquivos). Ficam como "Ritual": a subárea Ritual de Espiritualidade e a descrição do Wai Kru (rituais de verdade). A URL continua `/rituais` (invisível no app instalado); trocar na limpeza.
   - [x] **11b, medir e ler num formato só** — 01/12/2026. Medido com o store real: **a fonte de verdade é `tasks`/`habits`**; `actions` é cópia incompleta (não acompanha reordenar, duplicar encargo ou ciclo, conclusões e sequência de ciclos, e mantém passos de ciclo já removidos), e a cópia de um encargo dentro de uma jornada fica desatualizada quando ele é editado. `src/lib/domain/canonical.ts` (`readCanonical`) lê o estado atual e devolve o modelo da `00-Entidades`: `actions` plana (`kind`, `parentId`, `stepType`), `goals` (jornada, obra, missão), `goalItems` (as cópias embutidas viram vínculos, na ordem) e a lista de inconsistências achadas. Puro, só leitura. Testes: `tests/domain/canonical.test.mjs`. Consequência para o 11c: o formato novo é montado a partir de `tasks`/`habits`, nunca a partir da cópia `actions`.
   - [ ] **11d antes do 11c** (Matheus, 01/12/2026): primeiro uma fonte só em memória, depois o formato salvo.
   - [x] **11d-1, `actions` derivada** — 01/12/2026: o store reconstrói `actions` a partir de `tasks`/`habits` em toda mudança e ao carregar (`src/lib/domain/derive-actions.ts`), com o mesmo formato de antes; não fica mais desatualizada. Achado: a **data de conclusão de cada passo** de encargo era gravada só em `actions`; agora fica no próprio passo, e passos concluídos antes desta versão trazem a data da cópia antiga ao carregar (`carryStepCompletions`), sem perder histórico. `addAction`/`updateAction` (sem uso) saíram. `actions` continua salva no arquivo (completa, ~+200 KB no maior) para aparelhos ainda não atualizados seguirem funcionando; sai no 11c.
   - [x] **11d-2, as cópias dentro de jornadas, obras e missões seguem o original** — 01/12/2026 (`src/lib/domain/goal-copies.ts`): a cada mudança (e ao carregar), cada cópia é trocada pelo original buscado pelo id; cópia sem original continua como estava. Corrige o nome desatualizado da medição do 11b. A tela de trilhas (`quest-trails.ts`) já buscava pelo id. **Fica para o 11c**: tirar as cópias do arquivo (viram vínculos) e tirar do `parentId` o papel de "pertence a jornada/missão" (as trilhas ainda o leem).
   - [—] **11c, formato 2 do arquivo**: **juntado ao item 10** (Matheus, 01/12/2026). Medido: tiraria só ~3% do arquivo (~76 KB no maior) e obrigaria todo aparelho a atualizar antes de sincronizar; o formato muda de vez no item 10. Vai junto: tirar do `parentId` o papel de "pertence a jornada/missão".
   - [—] (antigo texto do 11c): o progresso salvo passa a guardar só `actions` (lista plana com `kind` e `parent_id`), `goals` e `goal_items`; o app converte o formato 1 ao abrir e monta as árvores `tasks`/`habits` em memória para as telas atuais. Servidor e app aceitam os formatos 1 e 2 antes de qualquer aparelho gravar o 2.
   - [ ] **11d, gravar só em `actions`**: trocar, tela por tela, as ~100 gravações do `appStore` em `tasks`/`habits` pelas de `actions`.
12. [ ] Livro-razão único de eventos
   - [x] **12a, ler e conferir** — 01/12/2026 (`src/lib/domain/ledger.ts`): `collectLedger` lê as cinco origens (conclusão de ciclo, recibo de encargo e de passo, registro de execução do treino nativo, bônus de jornada/obra, ledger do treino antigo) numa lista de eventos com XP e elemento; a conclusão gêmea do treino nativo conta uma vez, pelo registro de execução. `reconcileXp` compara a soma com o XP guardado. Teste com o store real: para tudo o que o app registra hoje (e para os desfazer), **XP guardado = soma dos eventos**, por elemento. Diferença só pode vir de dados antigos (conclusões sem recibo, experiência do formato antigo, junção sem base).
   - [—] **12b, saldo de abertura**: dispensado. Decisão de Matheus (01/12/2026): "quero que cada XP tenha sua origem"; XP sem registro (dados antigos) deixa de contar, sem saldo de abertura e sem medir as contas.
   - [x] **12c, XP é a soma dos eventos** — 01/12/2026: o store deriva `user.xp_*` do livro-razão em toda mudança e ao carregar (inclusive treinos do modelo antigo, lidos do store de treino por `provideWorkoutLedger`). Saíram `addExperience`/`addElementExperience` e a conversão "experiência antiga → Terra". Efeito colateral bom: a primeira junção sem base passa a dar o XP certo (eventos dos dois lados), e não o maior valor. **Contas com XP antigo sem registro verão o XP cair ao atualizar.**
   - [ ] **12d, gravar só eventos** no lugar das cinco origens. **Exige o formato 2 do arquivo** (uma lista nova `events`: o servidor recusa partes desconhecidas e um app antigo apagaria os eventos ao salvar). Juntado com o 11c numa troca de formato só.
   - **Compromisso (Matheus, 01/12/2026: "quero itens salvos num canto só de maneira profissional… mesmo que mude a estrutura das entidades, tem que fazer o que é preciso")**: depois das telas de acompanhamento (13 e 16, lidas do livro-razão, sem mudar formato), fazer o **formato 2** de uma vez: cada coisa gravada uma vez (entidades em `actions`/`goals`/`goal_items`, executado em `events`), nada derivado no arquivo (sem `actions` repetida, sem cópias nas jornadas, sem saldos de XP), conversão das contas atuais e atualização obrigatória dos aparelhos.
   - Original: (conclusões, execuções, contadores diários, recibos de XP, treino). XP como soma dos eventos executados: **aprovado por Matheus em 01/12/2026**; migração 1:1 sem mudar o total.
13. [ ] Derivados calculados, não guardados (nível, sequência, progresso, estatísticas).
14. [ ] Perfis como coluna `profile_id`, e não como mapas aninhados (`accountDataById`/`nativeDataById`, `null` × `'local'`).
15. [ ] Catálogos (áreas padrão, 235 exercícios) fora da conta, com IDs estáveis e migração das referências.
16. [ ] Projeção servidor + primeiras views de acompanhamento no app (XP por elemento/semana, minutos por área, adesão de hábitos, volume de treino). **Com a criptografia total (decisão de 30/11), as views são calculadas no aparelho; o servidor só vê metadados.**
   - [x] **16a, XP por elemento no tempo** — 01/12/2026: aba **Evolução** no Grimório (`GrimoireEvolution`, seletor puro `src/lib/domain/xp-timeline.ts`). Barras empilhadas por semana ou mês (últimos 12), lidas só do livro-razão, com legenda, leitura ao passar o dedo/teclas, tabela por período e tabela "De onde veio" (ciclos, encargos, passos, treinos, bônus). Cores de gráfico próprias (`GRAFICO` em `palette.ts`): os mesmos quatro matizes ajustados para o fundo escuro e conferidos para daltonismo; os acentos atuais eram claros demais e água/ar se confundiam.
   - [ ] 16b, minutos por área, adesão de ciclos, volume de treino.
17. [ ] Remover as tabelas legadas `public.tasks/habits/...` depois da adoção.

## C. Estrutura e documentação

18. [ ] Separar a documentação: `docs/` (produto, arquitetura, ADRs, procedimentos) × `.agents/` (processo de IA) × `docs/archive/`; `CHANGELOG` no lugar do diário em `CONTINUIDADE.md`; tirar o `.diff` versionado e a dependência de caminho absoluto do Mac.
19. [ ] Testes portáveis no Windows: `fileURLToPath` no lugar de `URL.pathname` (118 falhas `C:\C:\`) e `.gitattributes` com `eol=lf` para SQL (hash das migrations).
20. [ ] Dividir `appStore` (4.865 linhas) e `workoutStore` (2.273) por domínio; formatar o código escrito em linha única.
21. [ ] Limpar a raiz de `app/` (`puppeteer-test.js`, `test-subareas.js`, `Mago_app.jpeg`), dar nome real ao pacote (`my-app`).
