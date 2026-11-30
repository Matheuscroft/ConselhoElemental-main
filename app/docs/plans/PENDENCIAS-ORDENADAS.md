# Pendências ordenadas (Matheus, a partir de 30/11/2026)

Ordem combinada com Matheus: primeiro concluir a sincronização, depois o modelo de dados, depois a estrutura do projeto. Atacar em sequência; marcar `[x]` com data e commit ao concluir; não reordenar sem combinar.

Meta da sincronização, nas palavras dele: **tudo o que eu faço em um aparelho deve refletir no outro, sem botões pedindo para comparar, baixar ou usar offline.**

## A. Sincronização (concluir primeiro)

1. [ ] **Aceite em aparelhos reais** do lote de 30/11 (mesclagem automática + abertura offline): notebook + iPhone, editar nos dois, offline e online. Feedback de Matheus decide os ajustes.
2. [ ] **Retirar do uso normal todos os botões e telas manuais**: "Sincronizar agora"/"Conferir agora", "Conferir versões", "Usar só neste aparelho", "Guardar arquivo desta tentativa", "Conferir recibo sem reenviar", comparação lado a lado, opções avançadas. A primeira conexão de um aparelho que já tem progresso, numa conta que também tem, deve unir automaticamente (união sem base: nada se perde). Fica só um reparo excepcional, fora do caminho normal (`/?progresso=reparar`).
3. [ ] **Privacidade dos dados no Supabase**: hoje quem administra o projeto lê o arquivo de cada usuário em `progress_private.account_state`. Decidir: criptografar no aparelho os campos sensíveis (textos livres, diário/emoções) mantendo números e estrutura legíveis para estatísticas, ou criptografia integral. Em paralelo: acesso mínimo ao painel, MFA e política de privacidade clara.
4. [ ] **Trocar o arquivo integral por sincronização por registro**: tabelas normalizadas com RLS, `updated_at`/`deleted_at` (lápide) em cada linha, envio de mudanças e leitura por cursor (rascunho `account_operations` já existe; avaliar PowerSync/ElectricSQL). Resolve, em conjunto, os itens 5 a 9.
5. [ ] **Atualização quase instantânea** com Supabase Realtime (ou RPC leve só de revisão) no lugar da leitura do arquivo inteiro a cada 60 s.
6. [ ] **Histórico no servidor**: guardar as últimas N revisões (hoje só a última) para desfazer uma mesclagem ruim.
7. [ ] **Trava no servidor** contra uma gravação que esvazia o núcleo de uma conta que tinha dados.
8. [ ] **Regras de mesclagem por domínio**, não só pelo formato do JSON: data do servidor no lugar do relógio do aparelho para "mais recente"; o mesmo hábito concluído nos dois aparelhos no mesmo dia não pode contar duas vezes; recalcular derivados (sequência, progresso, nível) depois de mesclar; primeira mesclagem sem base usa o maior XP, e não a soma.
9. [ ] **Base e arquivos fora do localStorage** (IndexedDB), por causa da cota no iPhone.
10. [ ] **Versão do app numa lista fixa** (cliente `critical-progress.ts` + validador do servidor): um aparelho com app mais antigo bloqueia ao ler um arquivo gerado por versão mais nova, e cada release exige migration. Trocar por `schemaVersion` do formato.
11. [ ] **Simplificar o protocolo legado** de vínculo/tentativa/resolução/diário de restauração (57 arquivos em `src/lib/backup`) depois dos itens 2 e 4.
12. [ ] **Segunda aba** do app no mesmo aparelho: hoje fica "ocupada"; deveria abrir e acompanhar a primeira.

## B. Modelo de dados (detalhes em `MODELO-DE-DADOS-E-UNIFICACAO.md`)

13. [ ] Adaptador único com nomes canônicos (`title`, `area_id`, …); fim da gravação dupla `actions` + `tasks`/`habits` e das cópias embutidas em projetos e quests.
14. [ ] Livro-razão único de eventos (conclusões, execuções, contadores diários, recibos de XP, treino). **XP como soma dos eventos exige aprovação do proprietário.**
15. [ ] Derivados calculados, não guardados (nível, sequência, progresso, estatísticas).
16. [ ] Perfis como coluna `profile_id`, e não como mapas aninhados (`accountDataById`/`nativeDataById`, `null` × `'local'`).
17. [ ] Catálogos (áreas padrão, 235 exercícios) fora da conta, com IDs estáveis e migração das referências.
18. [ ] Projeção servidor + primeiras views de acompanhamento no app (XP por elemento/semana, minutos por área, adesão de hábitos, volume de treino).
19. [ ] Remover as tabelas legadas `public.tasks/habits/...` depois da adoção.

## C. Estrutura e documentação

20. [ ] Separar a documentação: `docs/` (produto, arquitetura, ADRs, procedimentos) × `.agents/` (processo de IA) × `docs/archive/`; `CHANGELOG` no lugar do diário em `CONTINUIDADE.md`; tirar o `.diff` versionado e a dependência de caminho absoluto do Mac.
21. [ ] Testes portáveis no Windows: `fileURLToPath` no lugar de `URL.pathname` (118 falhas `C:\C:\`) e `.gitattributes` com `eol=lf` para SQL (hash das migrations).
22. [ ] Dividir `appStore` (4.865 linhas) e `workoutStore` (2.273) por domínio; formatar o código escrito em linha única.
23. [ ] Limpar a raiz de `app/` (`puppeteer-test.js`, `test-subareas.js`, `Mago_app.jpeg`), dar nome real ao pacote (`my-app`).
