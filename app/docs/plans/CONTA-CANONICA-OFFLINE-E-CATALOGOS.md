# Conta canônica, uso offline e catálogos globais

Estado auditado em 17/11/2026. Escopo: a conta atual de Matheus foi reiniciada pela escolha da versão online vazia, sem aproveitar o progresso antigo do PC. Nenhum deploy foi executado neste lote.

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

## Critérios de aceite antes de publicação

- Conta nova, navegador limpo: login/cadastro → jornada vazia ativa sem botão de sincronização; primeira edição aparece em outro aparelho após recibo confirmado.
- Aparelho novo: leitura remota não cria revisão; nenhum catálogo padrão é copiado para o registro do usuário.
- Offline após primeira conexão: fechar/reabrir, editar, fechar/reabrir e reconectar preserva exatamente as mesmas operações, IDs, XP e recibos; status informa quando ainda é apenas local.
- Dois aparelhos com edições distintas chegam ao mesmo estado; edição concorrente do mesmo item e exclusão concorrente não perdem informação silenciosamente.
- Interrupção antes/depois de commit, recibo e gravação local retoma com a mesma operação e nunca duplica pontuação.
- Reset da conta atual é verificado por readback e por um segundo aparelho; intents antigos não conseguem reintroduzir dados descartados.

## Sequência de implementação

1. Protocolo de inicialização e hidratação somente de leitura para conta nova/aparelho novo; binding de leitura sem commit artificial. Testar com PGlite e Auth simulado.
2. Journal de operações e retomada offline, mantendo o backup integral como checkpoint. Introduzir reconciliação de conflitos por entidade e cobertura de pontuação/recibos.
3. Catálogo global estável e migração de referências de Treinos; ajustar validador SQL e fixtures. Testar todos os dados existentes antes de aplicar em servidor.
4. Reset protegido da conta atual concluído localmente e confirmado no Supabase. Simplificar a UI de login; remover controles de migração da jornada normal, conservando recuperação excepcional.

Não existe garantia de sincronização invisível em todos os aparelhos no código atual. O reset da conta atual não deve ser confundido com essa implementação futura.
