# Conta canônica, uso offline e catálogos globais

Estado auditado em 17/11/2026. Escopo: a conta atual de Matheus foi reiniciada pela escolha da versão online vazia, sem aproveitar o progresso antigo do PC. Nenhum deploy foi executado neste lote.

> **Atualização 30/11/2026:** a sincronização automática passou a funcionar por mesclagem em 3 vias do arquivo integral, no cliente, sem migration (ver `CONTINUIDADE.md`, entrada de 30/11, e `src/lib/backup/account-merge.ts`). Os itens abaixo sobre fila por operação continuam válidos como evolução (menos dados por envio, histórico por entidade), mas não são mais pré-requisito para sincronizar sem telas de conferência.

## Estado real do código

- A conta guarda um arquivo integral em `progress_private.account_state`, atualizado por RPC com revisão CAS. `appStore` e `workoutStore` persistem projeções no `localStorage`; elas são a cópia de trabalho no navegador.
- Após vínculo confirmado, edições dos dois stores agendam envio do arquivo integral após 20 segundos sem alteração. Nesta rodada, o evento `online` passou a pedir `flush` imediato. Isso só ajuda uma sessão já aberta e vinculada.
- Uma abertura offline não retoma normalmente: `resumeAccountSession` precisa de `setSession`, `getUser` e leitura do arquivo remoto; `mountAccountApp` recusa o estado `offline` antes de montar o app.
- Falta de recibo deixa o intent `pending` e não há repetição automática. Se outro aparelho avançou a revisão, `reviewAccountBinding` bloqueia; não existe mesclagem automática. A tela de comparação ainda é necessária para esses casos.
- Um aparelho novo que recebe um arquivo online usa `resolveAccountVersions` e faz novo commit do mesmo arquivo para obter binding, avançando a revisão. Isso pode gerar conflito em outro aparelho mesmo sem edição de conteúdo.
- Áreas e subáreas padrão são constantes do código (`AREAS_WITH_SUBAREAS`); as listas de seleção/vínculos e áreas criadas pelo usuário pertencem ao usuário. O caminho legacy de tabelas ainda pode conter linhas `base-catalog` por usuário.
- Treinos cria `exercisesCatalog` a partir de constantes globais, mas persiste os 235 exercícios padrão em cada conta. `ensureNativeCatalog` também cria entradas nativas com IDs aleatórios e as persiste; modelos e históricos podem referenciar esses IDs. Retirar essas entradas sem migrar referências quebra dados.

## Evidência dos três exports locais

Os arquivos exportados em Downloads foram lidos somente para contagem e hash, sem copiar conteúdo pessoal para o repositório. O PC e a tentativa têm o mesmo conteúdo de domínio: 51,705 XP, 5 rituais, 34 ciclos, 17 ações, 2 treinos salvos, 1 sessão e 7 históricos nativos. O arquivo online exportado tem zero nessas categorias e nas demais listas de atividade verificadas; contém 235 exercícios padrão, cerca de 431 KB de catálogo. Esse export é uma fotografia de 17/11, não uma leitura atual do servidor.

Após conectar a integração Supabase, uma consulta de leitura confirmou que o hash desse export online ainda era o hash da revisão da conta correspondente. Essa versão tinha zero XP, rituais, ciclos, ações, execuções, projetos, jornadas e rascunhos; a tentativa pendente não possuía recibo para seu hash. Matheus conferiu as três cópias na tela local (contador 3/3), viu 5/0 rituais, 34/0 ciclos e 8/0 treinos, e escolheu trazer o progresso da conta para o PC. O app abriu o Santuário e mostrou “Progresso salvo”; Matheus confirmou 0 XP, 0 rituais e 0 ciclos na tela. Readback Supabase em 17/11/2026 confirmou nova revisão `328aca8c-6cee-41e1-aa5d-e63b641bc0db`, recibo correspondente e o mesmo SHA-256 do arquivo online vazio (`fa7242bc…54a48`). Assim, a escolha criou o fence CAS sem substituir o conteúdo online vazio. O caminho de conclusão no código grava as projeções locais e remove a tentativa antiga somente após recibo e readback; a inspeção direta do localStorage do Chrome não foi executada pelo agente. Os três exports baixados continuam como cópias externas.

## Contrato pretendido

1. Login identifica o usuário; o servidor é a fonte canônica. Em conta sem jornada, criar uma versão inicial vazia automaticamente. Em aparelho novo, ler a versão existente sem escrever outra revisão. Rotas privadas só abrem quando há conta autenticada e uma cópia local comprovadamente ligada a ela.
2. Toda mutação de domínio grava primeiro um journal durável local, associado ao usuário, versão base e operação estável; a UI distingue **salvo neste aparelho** de **confirmado na conta**. Reabrir offline com uma sessão local ainda válida deve permitir editar a cópia verificada, sem alegar que a identidade foi revalidada online.
3. Ao reconectar, validar Auth, consultar recibos das operações pendentes e enviar sem duplicação. Alterações em aparelhos diferentes exigem reconciliação por entidade/operação, inclusive exclusões, vínculos, XP e recibos. Edições simultâneas do mesmo item não podem ser resolvidas com sobrescrita silenciosa; apresentar uma escolha apenas nesses conflitos reais.
4. Catálogos padrão ficam versionados no app e são derivados localmente com IDs estáveis. O arquivo da conta persiste apenas seleção, referências, itens criados pelo usuário e eventuais sobrescritas. Migrar IDs nativos já usados em modelos/histórico e ajustar validador/backup antes de retirar as cópias padrão. O app deve funcionar offline com o catálogo incluído no pacote.
5. A limpeza da conta atual foi concluída pelo fluxo de resolução com revisão/recibo novos e projeção zerada visível neste PC. Uma revisão nova impede que a tentativa antiga restaure o progresso descartado. Confirmar a leitura em segundo aparelho no aceite de integração. Os exports guardados em Downloads continuam como cópia externa, se Matheus quiser conservá-los.
6. Só depois de testes de primeiro cadastro, segundo aparelho, edição offline/reabertura offline/reconexão, resposta perdida, conflito simultâneo, catálogo personalizado e reset entre aparelhos, retirar as telas normais de migração. Manter uma tela excepcional de recuperação de conflitos reais.

### Requisito de sincronização bidirecional sem perda

“Sincronizar automaticamente” significa propagar para os outros aparelhos cada criação, edição e exclusão feita em qualquer aparelho, inclusive após períodos offline e alterações concorrentes. Não significa preferir sempre o arquivo mais recente nem fazer união ingênua de listas.

O protocolo atual persiste um snapshot integral e usa CAS pela revisão. Não contém identidade de mutação, versão por entidade ou tombstone para exclusões. Portanto, dois snapshots não permitem distinguir com segurança item ainda não baixado de item removido; também não permitem resolver duas edições concorrentes do mesmo item. `fastForwardUnchangedAccount` cobre apenas um dispositivo comprovadamente inalterado e não é a solução completa pedida por Matheus.

Antes de retirar conferências ou chamar sincronização de “sem medo de perder”, implementar uma fila durável de operações com `operationId` estável, entidade/ID, base version, payload ou tombstone, autor/dispositivo e recibo do servidor. Operações aditivas independentes (criações distintas) podem ser combinadas; edições concorrentes no mesmo ID e dependências (por exemplo, apagar pai com filhos ou registro com recibo XP) precisam de regra sem perda validada pelo domínio ou uma escolha explícita. Recibos de conclusão/XP não podem ser reproduzidos ao reenviar operação. Servidor aplica as operações idempotentemente, preserva tombstones até confirmação de todos os dispositivos ativos ou prazo/estratégia documentada, e retorna cursor/checkpoint. Snapshot integral fica como checkpoint/backup, não como unidade de mesclagem.

Sem migration/backend para aceitar e registrar esse protocolo, o cliente não pode garantir sincronização bidirecional sem perdas. A mudança local de fast-forward não habilita por si só a fila operacional e não deve ser publicada como comportamento completo.

## Critérios de aceite antes de publicação

- Conta nova, navegador limpo: login/cadastro → jornada vazia ativa sem botão de sincronização; primeira edição aparece em outro aparelho após recibo confirmado.
- Aparelho novo: leitura remota não cria revisão; nenhum catálogo padrão é copiado para o registro do usuário.
- Offline após primeira conexão: fechar/reabrir, editar, fechar/reabrir e reconectar preserva exatamente as mesmas operações, IDs, XP e recibos; status informa quando ainda é apenas local.
- Dois aparelhos com edições distintas chegam ao mesmo estado; edição concorrente do mesmo item e exclusão concorrente não perdem informação silenciosamente.
- Criação, edição e exclusão convergem nos dois sentidos depois de reconectar; tombstones impedem que item apagado reapareça quando outro aparelho envia snapshot antigo.
- Interrupção antes/depois de commit, recibo e gravação local retoma com a mesma operação e nunca duplica pontuação.
- Reset da conta atual é verificado por readback e por um segundo aparelho; intents antigos não conseguem reintroduzir dados descartados.

## Inventário para instrumentar mutações

O fluxo atual tem dois níveis de persistência em Zustand: `appStore` e `workoutStore` serializam estado local em suas chaves próprias; `attachAccountSync` assina os stores e agenda o envio do snapshot integral após qualquer mudança fora de `timer`. Esse observador é suficiente apenas para perceber “algo mudou”; ele não sabe se foi uma mutação do usuário, hidratação, correção derivada ou estado transitório, nem preserva exclusões individuais.

Domínios a classificar antes de registrar operações:

- `appStore`: ações/tarefas e seus filhos, hábitos/rituais, ciclos/sequências, perfis, projetos/jornadas/rascunhos, personalizações, seleções e ordenação. Muitos comandos atualizam mais de uma coleção na mesma chamada.
- `workoutStore`: catálogo nativo e customizado, planos/modelos salvos, sessão ativa, histórico/sessões, medidas e records. Catálogo padrão e estado ativo/temporário não devem ser enviados como se fossem entidades de usuário.
- XP, níveis, conclusão e recibos: são atualizados por vários comandos e rotinas de recuperação. Não enviar saldo derivado como operação aditiva; escolher registros autoritativos idempotentes e derivar o saldo, ou garantir uma chave única de recibo no servidor.
- Hidratação, migração de formato, normalização de catálogo e recuperação de dados podem chamar `set` sem uma intenção de usuário. Precisam ser ignoradas pelo capturador ou representadas por uma operação de sistema controlada.

Primeiro corte recomendado para instrumentação: entidades personalizadas com IDs estáveis e sem efeito em XP (por exemplo, metadados de um plano de treino salvo), registrando payload completo e baseHash. Antes de ampliar: transformar persistência do store e append da fila em uma transação recuperável (IndexedDB), marcar origem de mutação para evitar recapturar hidratações, definir delete/ordem e reconciliar só quando a versão base coincidir. Não conectar `persist` aos deltas genéricos sem essa barreira.

## Sequência de implementação

1. **Fundação local (parcial):** envelope de operação com `operationId`, dispositivo, sequência, tipo de entidade, `baseHash`, payload/tombstone, checksum e fila por origem/usuário; diff JSON por caminho/ID produz upsert/delete/order. A etapa seguinte preparou o draft local `supabase/migrations/20261129090000_progress_operation_stream.sql` e os métodos de transporte `pushOperations`/`pullOperations`. Ainda não houve aplicação no projeto Supabase e nenhum store chama a fila ou o transporte.
2. Instrumentar comandos do domínio para gravar operação junto da alteração local de forma atômica/recuperável; classificar entidades append-only, mutáveis, XP/recibos e dependências. Capturar deleções com tombstones. Inventário inicial dos dois stores registrado acima; falta escolher e entregar o primeiro slice sem efeito em XP.
3. Revisar e aprovar o draft de RPC; completar a aplicação atômica das operações no estado canônico (baseHash/CAS, deduplicação de recibos) e política de retenção/checkpoint. Só então aplicar migration; conectar cliente para envio, ACK, leitura por cursor e aplicação local recuperável.
4. Resolver conflitos do mesmo ID sem perda (preservar variantes e pedir escolha apenas quando não houver regra determinística segura); testar dois aparelhos concorrentes, offline longo, resposta perdida, excluir/editar e reenvio. Somente depois ligar sincronização automática.
5. Catálogo global estável e migração de referências nativas; ajustar validador e fixtures, revisar todos os dados existentes.
6. Validar conta nova, PC + celular real e reset protegido; simplificar login e remover fluxo normal manual somente quando os critérios anteriores passarem, mantendo recuperação excepcional.

Não existe garantia de sincronização invisível em todos os aparelhos no código atual. O reset da conta atual não deve ser confundido com essa implementação futura.
