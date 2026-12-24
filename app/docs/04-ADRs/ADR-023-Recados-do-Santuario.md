---
title: "ADR-023: Recados do Santuário"
date: "2026-12-20"
status: "Aprovado por Matheus em 20/12/2026 (pilha, gestos, limite, cuidado, nomes, vazio, cartão no painel, fase 1 e nome). Sem SQL. Fase 1 a construir"
---

# ADR-023: Recados do Santuário

## Contexto

Matheus quer recados rápidos no Santuário, acima dos cartões do painel. São mensagens curtas dos módulos, como "você não definiu as metas de 2027", "faz tempo que você não registra a maré" ou "faz muitos dias que a maré está baixa". Cada módulo tem os seus tipos de recado, e os cartões se arrastam para o lado.

Hoje cada módulo só mostra o que sabe quando a pessoa entra nele, ou no próprio cartão do painel, se ele estiver lá. Não há um lugar que responda **"tem algo que eu deveria saber agora?"**.

Uma maquete com pilha e carrossel foi mostrada em 20/12/2026, e Matheus escolheu a **pilha**.

**XP e pontuação só mudam com aprovação de Matheus.** Este ADR não mexe em nenhum dos dois: recado não dá XP nem Prana.

## Princípios

1. **Um de cada vez.** Uma pilha, não um mural, para que o recado leia como recado e não como lista de cobranças.
2. **Calculado, não agendado.** Cada recado sai do estado que já existe e some sozinho quando a condição deixa de valer. Ninguém cria, agenda ou apaga um recado.
3. **Convite, nunca cobrança.** O tom é o do Laços: "faz um tempo que…", e não "você está atrasado com…".
4. **O Santuário fica à vista.** Emoção, saúde e práticas só aparecem com texto genérico, como já fazem os cartões de Metas e Chakras. Valores do Cofre seguem a escolha do aparelho.
5. **Pouco e na hora certa.** Há limite por dia, ordem de importância e uma janela do dia para cada recado.
6. **Um motor só.** Os recados leem as regras puras que os módulos já têm (`paraFechar`, `situacaoDoEstoque`, `fazTempo`…) e nunca as reescrevem.

## Desenho

### Onde fica

No Santuário (`src/pages/ElementalPreview.tsx`), entre o pé do altar ("Todos os caminhos") e "Seu painel", com o título **Recados** e o contador "1 de N" à direita.

### A pilha

- **Cartões à vista:** o de cima aparece inteiro e mais dois aparecem por baixo, um pouco abaixo e menores.
- **No cartão de cima:**
  - o sigilo e o nome do módulo, na cor do elemento, como nos cartões do painel;
  - o título, em uma linha;
  - uma linha de apoio, opcional;
  - um botão de ação, que abre a rota certa do módulo;
  - um × para dispensar.
- **Gestos:**
  - arrastar para a **esquerda** dispensa;
  - arrastar para a **direita** deixa para **mais tarde**;
  - durante o arrasto aparece a etiqueta do que vai acontecer;
  - abaixo de cerca de 90 px o cartão volta ao lugar.
- **Teclado e leitor de tela:**
  - o cartão de cima recebe foco;
  - a seta para a esquerda dispensa e a seta para a direita deixa para mais tarde;
  - o × é um botão com rótulo;
  - o contador e a ação feita são anunciados numa região `aria-live`.
- **Rolagem e movimento:**
  - `touch-action: pan-y`, para que a página continue rolando na vertical por cima da pilha;
  - só `transform` e `opacity` se movem;
  - com `prefers-reduced-motion`, o cartão some sem voar.
- **Vazio:** sem recados, a seção vira uma linha discreta, "Tudo em dia".

### Ordem, limite e hora

- **Os cinco tipos:**
  - **atenção:** algo vence, acaba ou passou do ponto;
  - **cuidado:** dado sensível, com texto genérico;
  - **convite:** algo que faria bem;
  - **festa:** uma conquista;
  - **novidade:** um módulo que a pessoa não conhece ou um cadastro pela metade.
- **Ordem:** pelo tipo, na ordem da lista acima. Dentro do mesmo tipo, vence o que está mais perto de vencer.
- **Limite:** no máximo **5** recados na pilha ao mesmo tempo. Quando um sai, o próximo da fila entra.
- **Só para quem usa:** cada módulo só manda recado para quem já usa o módulo (tem ao menos uma meta, um registro, um item ou o ciclo dele). Convidar quem nunca abriu é recado de novidade, da fase 2.
- **Agrupar:** recados iguais de um mesmo módulo viram um cartão só. "3 encargos atrasados" é um cartão, não três.
- **Janela do dia:** cada recado diz quando faz sentido. "Faz 3 h sem beber" só entre acordar e dormir; "fechar o dia" e a Maré do dia só à noite.

### Dispensar e mais tarde

- Cada recado tem um **id estável** que inclui a ocorrência, por exemplo `cofre:vence:<item>:<data>` ou `metas:sem-meta:year:2027`. Assim, dispensar a conta de dezembro não esconde a de janeiro.
- Cada recado define os dois prazos de volta:

  | Recado | Dispensar | Mais tarde |
  |---|---|---|
  | Sem meta do ano | 3 dias | Amanhã |
  | Estoque da Botica | Até faltar 1 dia | Amanhã |
  | Água | Até amanhã | 1 hora |
  | Lua nova sem intenção | Até a próxima Lua | Amanhã |

- Fica gravado em `user.recados.dispensados` (id → data e hora em que volta). As entradas vencidas são limpas ao gravar.
- O recado também some sozinho quando a condição deixa de valer, sem precisar ser dispensado.

### Preferências

O app não tem uma tela de Configurações geral: cada módulo tem a sua folha de ajustes. Os recados seguem o padrão, com um botão **Ajustar** ao lado do contador, que abre a folha de ajustes (a mesma da Maré e do Repouso):

- **Uma chave por módulo**, para ligar ou desligar os recados dele.
- **Os recados de cuidado começam ligados**, sempre com texto genérico: Maré baixa, Enfermaria, Chakras, o limite do Caldeirão e os cruzamentos. Saem com a chave do módulo.
- **Nomes nos recados**, que começa **ligada**. Com ela, o recado diz "Aniversário da Ana amanhã" ou "Vitamina D acaba em 4 dias". Desligada, diz "Um aniversário amanhã" ou "Um item da Botica acaba em 4 dias". Vale só para os recados: o cartão do Laços no painel segue a regra do ADR-019, sem nomes por padrão.

Ficam em `user.recados.desligados` e `user.recados.nomes`.

## Privacidade

- **Enfermaria:** nunca mostra problema, parte do corpo, especialidade ou profissional. A regra do módulo (ADR-020) já proíbe isso em URL, log e notificação.
- **Maré:** sem emoção, motivo, nota ou número. "Os últimos dias pesaram. Quer olhar com calma?"
- **Chakras:** só o convite neutro, como `chakras/santuario.ts` já faz.
- **Oráculo:** nunca a pergunta da leitura.
- **Cofre:** sem valores, salvo quando a pessoa ligou "valores no Santuário" (`cofre:valores-no-santuario`, no aparelho).
- **Botica, Laços, Cofre e o resto:** com nomes, salvo com "Nomes nos recados" desligada.

## Modelo

Tudo puro, testável em `tests/recados/`:

```ts
// src/lib/recados/tipos.ts
export type TipoDeRecado = 'atencao' | 'cuidado' | 'convite' | 'festa' | 'novidade';
export interface Recado {
  id: string;                    // estável: modulo:tipo:alvo:ocorrência
  modulo: ModuloDeRecado;        // o mesmo id dos cartões do painel, mais 'nucleo'
  tipo: TipoDeRecado;
  peso: number;                  // desempate dentro do tipo (perto de vencer pesa mais)
  titulo: string;                // já sem nome quando a regra pede
  apoio?: string;
  acao: { rotulo: string; rota: string };
  dispensar: Volta;              // { horas } | { dias } | { ate: string } | 'quando-mudar'
  maisTarde: Volta;
  janela?: { de: number; ate: number }; // horas do dia
}
export type FonteDeRecados = (estado: EstadoDosRecados, agora: Date, opcoes: { nomes: boolean }) => Recado[];
```

- **Uma fonte por módulo:** `src/lib/recados/fontes/<modulo>.ts`. Cada fonte só chama as funções que o módulo já tem.
- **`src/lib/recados/juntar.ts`:** tira os desligados e os dispensados ainda no prazo, aplica a janela do dia, ordena e corta no limite. As fontes rodam em `fontes/index.ts`, e uma que falha não derruba as outras; agrupar é trabalho de cada fonte.
- **`src/components/santuario/Recados.tsx`:** desenha a pilha e grava as dispensas por `updateUser`.
- **Cálculo:** na abertura do Santuário e a cada minuto enquanto ele está aberto, como o relógio que já existe (`useLiveDate`).
- **O dia de um encargo:** a regra que diz o dia de um encargo (sem dia para os de semana, mês e ano, ADR-009) saiu do componente da lista do dia e foi para `src/lib/temporal/dia-do-encargo.ts`. A lista dos Ciclos e os recados usam a mesma.

### Sincronização

`user` vai no registro `profile` e é juntado campo a campo pelo `mergeValues`. Um mapa de id → volta deixa dois aparelhos dispensarem recados diferentes sem que um apague o outro; o teste com dois aparelhos está em `tests/recados/recados.test.mjs`.

## Pontuação

Nenhuma. Recado não dá XP nem Prana, e abrir a ação não conclui nada sozinho.

## Ligações com outros módulos

- **Lembretes** (`src/lib/reminders`, ainda travados por `REMINDER_WRITES_RELEASED`) são outra coisa: têm hora marcada pela pessoa. Recado é calculado. Um não substitui o outro.
- **Web Push** (H.3): quando estiver ligado, os mesmos recados de atenção podem virar notificação com o app fechado, com texto ainda mais genérico. Isso fica para a fase 3.
- **Hidratação, item E.2:** "faz X horas sem beber" dentro do app sai daqui. O lembrete por intervalo continua no módulo.
- **O cartão do painel e o recado:** o cartão mostra a situação; o recado pede uma ação. O recado aparece mesmo com o cartão do módulo no painel.

## Catálogo

Tipos: **A** atenção, **Q** cuidado, **C** convite, **F** festa, **N** novidade. Fase **1**, **2** ou **3**. Os marcados com \* dependem de um dado que ainda não foi conferido no código; conferir antes de construir.

### Núcleo (encargos, ciclos, jornadas, obras)

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "3 encargos atrasados" (agrupado) | A | `dueDate` passado e sem conclusão | 1 |
| "Um encargo vence hoje" / "amanhã" | A | `dueDate` | 1 |
| "Sua ofensiva de 12 dias apaga à meia-noite" (à noite, sem conclusão hoje) | A | `ofensiva/dia.ts` (`ofensivaAte`, `diasAtivos`) | 1 |
| "Faltam 2 ciclos para fechar o dia" (à noite) | C | `progressoDoDia` | 2 |
| "Um ciclo está há 6 dias sem conclusão" | C | conclusões dos ciclos | 2 |
| "Uma jornada está parada há 2 semanas" | C | jornadas \* | 2 |
| "Uma grande obra não anda há um mês" | C | grandes obras \* | 2 |
| "Nenhum encargo para hoje. Quer planejar?" | C | encargos do dia | 2 |
| "Domingo: que tal olhar a semana?" | C | dia da semana | 2 |
| "Dia fechado: tudo de hoje feito" | F | `diaFechado` | 2 |
| "Faltam 120 XP para o nível 8" | F | nível | 2 |
| "Amanhã é o 7º dia seguido: um baú espera" | F | `ofensiva/reliquias.ts` | 2 |
| "Fogo subiu de grau" | F | `maestria/caminho.ts` | 2 |
| "Um capítulo do Diário está pronto para selar" | C | `diario/capitulos.ts` \* | 2 |
| "Este aparelho não sincroniza há 3 dias" | A | estado da sincronização \* | 2 |
| "Faz 30 dias sem cópia de segurança" | A | backup \* | 3 |

O aviso "Atualizar" do app continua onde está: não vira recado.

### Metas (Estações)

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "2027 começa em 12 dias e ainda não tem meta" (a partir de 01/12) | A | `periodoEm('year')`, `metaDe` | 1 |
| "A estação começou sem meta" | A | `periodoEm('season')`, `metaDe` | 1 |
| "Sol em Capricórnio: sem etapa ainda" | C | `periodoEm('sign')`, `metaDe` | 1 |
| "Lua nova sem intenção" (sem o texto da intenção) | C | `periodoEm('moon')`, `metaDe` | 1 |
| "2 metas esperando para fechar" | A | `paraFechar` | 1 |
| "Faltam 3 dias para a etapa de Sagitário" | C | contagem (`metas-do-ceu/contagem`) | 2 |
| "A estação acaba em 7 dias: como foi?" | C | fim do período | 2 |
| "31/12: a retrospectiva do ano" | C | data | 2 |
| "Você fechou 3 de 4 etapas da estação" | F | metas fechadas | 2 |

### Maré

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Faz 5 dias sem registrar a maré" | C | `mares`, último `dia` | 1 |
| "Ainda sem registro hoje" (à noite, opcional) | C | `valorDoDia` | 2 |
| "Os últimos dias pesaram. Quer olhar com calma?" | Q | `valorDoDia` baixo por N dias | 2 |
| "A energia andou baixa esta semana" | Q | segunda régua (energia) \* | 2 |
| "Seu novembro na Maré está pronto" (dia 1º) | C | padrões do mês | 2 |
| "Uma semana registrando todo dia" | F | `semanaAte` | 2 |

### Repouso

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "A noite de ontem não foi registrada" (de manhã) | C | `sleepEntries` | 2 |
| "3 noites seguidas abaixo da sua meta" | C | `repouso/noites.ts`, meta | 2 |
| "Hora de começar a desacelerar" | C | horário habitual \* | 3 |
| "5 noites na meta" | F | `repouso/noites.ts` | 2 |

### Hidratação

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Faz 3 h sem beber água" (entre acordar e dormir) | A | último `recordedAt` | 1 |
| "Ritmo abaixo do esperado para esta hora" | A | `metaDoDia` e o bebido | 2 |
| "Faltam 300 ml para a meta" | C | `metaDoDia` | 2 |
| "Seu peso mudou: recalcular a meta?" | N | `bodyMeasurements` e o perfil \* | 3 |
| "Meta batida 7 dias seguidos" | F | `metaAlcancada` por dia | 2 |

### Caldeirão (Alimentação)

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Nenhuma refeição registrada hoje" | C | `foodEntries` | 2 |
| "O dia de ontem ficou em aberto" | C | `alimentacao/dia.ts` | 2 |
| "Proteína abaixo da meta nesta semana" | C | `alimentacao/metas.ts` | 2 |
| "Alguns dias ficaram bem abaixo do que o corpo gasta. Vale conversar com um profissional" | Q | `alimentacao/limites.ts` (regra que já existe) | 2 |
| "Seu mês no Caldeirão está pronto" (dia 1º) | C | `alimentacao/padroes.ts` | 2 |

### Botica

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Um item acaba em 4 dias" | A | `estoqueDe`, `situacaoDoEstoque` | 1 |
| "Um frasco deve acabar esta semana" | A | `previsaoDoFrasco` | 1 |
| "Um item vence em 30 dias" / "venceu" | A | `situacaoDaValidade` | 1 |
| "Dose das 8h ainda sem marcar" | A | `dosesDoDia` | 1 |
| "Uma dose de ontem ficou sem resposta" | A | `adesaoDosDias` | 2 |
| "O tratamento termina em 3 dias" | C | `fim` do item | 2 |
| "A pausa termina amanhã" | C | pausas do item | 2 |
| "Adesão completa na semana" | F | `resumoDeAdesao` | 2 |
| "Tratamento concluído" | F | `fim` do item | 2 |

### Enfermaria (sempre genérico)

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Você tem uma consulta amanhã" | A | `saudeRegistros` | 2 |
| "O atendimento de ontem: você foi?" | C | encargo do atendimento | 2 |
| "Uma consulta para marcar: o prazo está chegando", de 14 dias antes do prazo em diante (23/12/2026) | A | `aMarcarPerto` | 2 |
| "Um cuidado da sua rotina: já passou do prazo", a troca da escova e a do alinhador, um recado só (23/12/2026) | C | Boca ([ADR-027](ADR-027-Boca-na-Enfermaria.md)) | 2 |
| "Uma receita vence em breve" | A | receitas \* | 3 |

### Treinos

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Faz 6 dias sem treinar" | C | `fitness/activity-history.ts` | 2 |
| "Treino do plano marcado para hoje" | C | plano semanal (`workout/progressao.ts`) | 2 |
| "Pernas sem treino há 2 semanas" | C | `workout/corpo-trabalhado.ts` | 2 |
| "Dá para subir a carga no agachamento" | C | `workout/progressao.ts` | 2 |
| "Seu peso não é atualizado há um mês" | C | `fitness/corpo-evolucao.ts` | 2 |
| "Novo recorde no supino" | F | `workout/progressao.ts` | 2 |
| "Semana do plano completa" | F | plano semanal | 2 |

### Ofício

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "O ponto ficou aberto desde ontem" | A | `oficio/ponto.ts` | 2 |
| "Banco de horas em −6 h" | A | `oficio/banco.ts` | 2 |
| "Feriado na segunda" | C | `oficio/feriados.ts` | 2 |
| "Férias começam em 5 dias" | C | exceções da jornada | 2 |
| "Ontem tinha jornada e ficou sem registro" | C | `oficio/jornada.ts` | 2 |

### Liceu

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Uma prova em 3 dias" | A | `liceu/notas.ts` (calendário) | 2 |
| "Uma tarefa vence amanhã" | A | encargo da tarefa | 2 |
| "Faltas perto do limite em uma disciplina" | A | `liceu/notas.ts` | 2 |
| "Uma média está abaixo da aprovação" | A | `liceu/notas.ts` | 2 |
| "Prova já feita sem nota lançada" | A | `liceu/notas.ts` | 2 |
| "Aula de hoje sem marcar" | C | `liceu/registros.ts` | 2 |
| "4 tópicos para revisar hoje" | C | revisão espaçada | 2 |
| "O período acaba em 2 semanas: cadastrar o próximo?" | C | `liceu/estrutura.ts` | 2 |
| "Aprovado em uma disciplina" | F | `liceu/notas.ts` | 2 |

### Idiomas

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "12 revisões esperando" | C | revisão espaçada | 2 |
| "Faz 5 dias sem praticar japonês" | C | registros do idioma | 2 |
| "Próxima janela da torre" | C | `idiomas/torre.ts` | 2 |
| "O nivelamento tem 6 meses: refazer?" | C | `idiomas/nivelamento.ts` | 2 |
| "Subiu um andar: B1" | F | `idiomas/torre.ts` | 2 |

### Biblioteca (Leitura)

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "O livro da vez está parado há 9 dias" | C | sessões do livro | 2 |
| "Para terminar até 15/01, são 22 páginas por dia" | C | `leitura/meta.ts` | 2 |
| "Livro terminado: escolher o próximo?" | C | estante | 2 |
| "75% do livro da vez" | F | `leitura/marcos.ts` | 2 |

### Ateliê

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "3 tópicos para revisar" | C | `atelie/plano.ts` | 2 |
| "Uma arte sem sessão há 2 semanas" | C | `atelieRegistros` | 2 |
| "5 ideias esperando virar obra" | C | diário de ideias | 2 |
| "10 sessões este mês" | F | `atelieRegistros` | 2 |

### Cofre (sem valores por padrão)

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Uma conta vence amanhã" / "hoje" | A | `cofre/datas.ts` (`proximaData`, `ocorrencias`) | 1 |
| "Um pagamento venceu sem baixa" | A | ocorrências sem pagamento | 1 |
| "A fatura fecha em 3 dias" | A | fatura \* | 2 |
| "Dia 1º: revisão do mês" | C | ciclo de revisão (`cofre/ciclos.ts`) | 2 |
| "Uma meta de economia está parada há 2 meses" | C | `cofre/metas.ts` | 2 |
| "Última parcela de uma dívida" | F | `cofre/dividas.ts` | 2 |
| "Reserva de emergência completa" | F | `cofre/metas.ts` | 2 |

### Laços

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Um aniversário amanhã" / "hoje" / "esta semana" | C | `proximasDatas` | 1 |
| "Faz tempo que você não vê alguém" (o destaque do dia) | C | `destaqueDoDia`, `fazTempo` | 1 |
| "Um rolê combinado espera o Rolou?" | C | `esperandoResposta` | 1 |
| "Um encontro combinado hoje" | C | `proximosRoles` | 2 |

O destaque de "Faz tempo" segue as regras do Laços: um por dia, e "Já nos falamos" descansa 7 dias. Dispensar o recado não mexe no módulo.

### Arcádia

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Faz 2 semanas sem lazer registrado" | C | `arcadiaRegistros` e os rolês do Laços | Arcádia 1 (ADR-025) |
| "Semana puxada e nenhum lazer" | C | banco da semana do Ofício e `arcadiaRegistros` | Arcádia 2 (ADR-025) |
| "Semana com mais lazer que trabalho" | C | banco da semana do Ofício e `arcadiaRegistros` | Arcádia 2 (ADR-025) |
| "Jogos: passou do limite" | C | tetos em `arcadiaItens` | Arcádia 2 (ADR-025) |
| "4 semanas seguidas de lazer" | F | ciclo da Arcádia | Arcádia 2 (ADR-025) |

### Listas

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Devolução combinada amanhã" / "Uma devolução passou do dia" / "3 devoluções combinadas" | A | `emAberto` em `listasItens` | Listas 3 (ADR-028) |

### Astrolábio

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Lua cheia hoje" / "Solstício no dia 21" | C | efeméride (`astrologia/ceu.ts`) | 2 |
| "Mercúrio retrógrado a partir de quinta" | C | `astrologia/astros.ts` \* | 2 |
| "Um trânsito seu chega ao auge esta semana" | C | `astrologia/transitos.ts` | 2 |
| "Sua revolução solar está chegando" | C | `astrologia/ciclos.ts` | 2 |
| "Retorno de Saturno em curso" | C | `astrologia/ciclos.ts` | 2 |
| "Seu mapa está sem a hora de nascimento" | N | `astrologia/nascimento.ts` | 2 |

### Oráculo

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "A tiragem da Lua nova combina com estes dias" | C | `oraculo/lua.ts` | 2 |
| "Carta do dia ainda não tirada" | C | leituras do dia \* | 2 |
| "O baralho não descansa desde outubro" | C | `oraculo/cuidado.ts` | 2 |
| "Uma leitura de um mês atrás pede releitura" (sem a pergunta) | Q | `oraculo/no-tempo.ts` \* | 3 |

### Chakras

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Faz uma semana sem prática" (convite neutro) | Q | práticas (`chakras/praticas.ts`) | 2 |

### Transversais

| Recado | Tipo | De onde vem | Fase |
|---|---|---|---|
| "Você ainda não conhece o Ateliê" (módulo nunca aberto) | N | uso do módulo \* | 2 |
| "Jornada do Ofício sem horário", "Perfil da Hidratação incompleto" | N | cadastro de cada módulo | 2 |
| "Noites curtas e maré baixa andaram juntas" (sem afirmar causa) | Q | cruzamentos que já existem na Maré | 3 |
| Virada do ano: retrospectiva e metas | C | data | 2 |
| Aniversário da pessoa: revolução solar | C | data de nascimento | 2 |
| Dia 1º: o mês do Cofre, da Maré e do Caldeirão (um cartão só) | C | data | 2 |

## Fases

1. **Base:**
   - os tipos, as fontes, `juntar.ts` e a pilha no Santuário;
   - os gestos, o teclado e o movimento reduzido;
   - dispensar e mais tarde gravados e sincronizados;
   - as chaves por módulo e "Nomes nos recados";
   - os recados marcados com fase 1: Núcleo, Metas, Maré (sem registro), Hidratação, Botica, Cofre e Laços.

   Testes:
   - a ordem e o limite;
   - agrupar;
   - a janela do dia;
   - os ids por ocorrência (dispensar dezembro não esconde janeiro);
   - a volta depois do prazo;
   - o recado que some quando a condição muda;
   - nenhum nome com "Nomes" desligada;
   - nenhum valor do Cofre sem a escolha do aparelho;
   - dois aparelhos dispensando recados diferentes;
   - XP e Prana sem mudança.
2. **Todos os módulos:** os recados de fase 2, os de cuidado (ligados, com texto genérico) e os de festa e de novidade.

   A fase 2 vai em três levas:
   - **Leva A (21/12/2026):** o resto de Núcleo, Metas, Maré, Hidratação, Elixires, Cofre e Laços, mais Repouso e Caldeirão, que entram como módulos novos dos recados (ids `repouso` e `alimentacao`, os mesmos do painel). Os recados de cuidado da Maré (dias que pesaram, energia baixa) e do Caldeirão (dias bem abaixo do gasto basal) usam as regras de apoio que os módulos já tinham, com texto genérico.
     Ficaram de fora desta leva:
     - "Faltam 120 XP para o nível 8": o app não tem uma regra única de nível para ler, e mexer na exibição de pontos é decisão de Matheus.
     - "Fogo subiu de grau": precisa saber quando o grau subiu, e isso não fica guardado.
     - Jornada e grande obra paradas, capítulo do Diário e sincronização: dados ainda não conferidos (\*).
     - O mês pronto da Maré e do Caldeirão, a revisão do Cofre no dia 1º e a retrospectiva de 31/12: vão juntos no cartão do dia 1º e na virada do ano, com os transversais.
     - A fatura do Cofre (\*).
   - **Leva B (21/12/2026):** Treinos, Ofício, Liceu, Idiomas, Biblioteca e Ateliê, seis módulos novos dos recados (ids do painel: `treino`, `oficio`, `liceu`, `idiomas`, `leitura`, `atelie`). Os nomes de disciplina, avaliação, livro e arte seguem "Nomes nos recados"; a nota nunca aparece. Escolhas desta leva:
     - "Dá para subir a carga" só quando a última série teve o esforço anotado: sem ele a sugestão é um palpite e o recado viraria rotina.
     - O banco de horas é o mesmo saldo da tela do Ofício e só aparece, como "ontem sem registro", para quem bateu ponto nos últimos 14 dias.
     - A média parcial (ainda há avaliação sem nota) abaixo do mínimo também avisa, dizendo que é parcial.
     - A Biblioteca festeja os marcos de 25%, 50% e 75%; o de 100% é o livro terminado.
     Ficaram de fora desta leva:
     - "Uma tarefa vence amanhã": já vem dos encargos do Núcleo.
     - "Aprovado em uma disciplina": não se guarda quando a nota foi lançada, então não há dia para a festa.
     - "Próxima janela da torre": estaria sempre na pilha; a tela dos Idiomas já mostra o próximo tópico.
   - **Leva C (21/12/2026):** Enfermaria, Astrolábio, Oráculo, Chakras e um módulo novo nos ajustes, **Datas** (o mês, o ano e o aniversário), mais a novidade da Hidratação. Escolhas desta leva:
     - Enfermaria sempre genérica: o tipo só aparece para consulta, retorno, exame e sessão; procedimento, cirurgia e pronto atendimento viram "um atendimento". Nunca o título, o local, a especialidade, o profissional nem o problema.
     - O céu (Lua cheia e nova, solstícios e equinócios pelo hemisfério escolhido, Mercúrio retrógrado) vale para todos, mesmo sem nada cadastrado; quem não quiser desliga o Astrolábio nos ajustes dos recados. Revolução solar, retorno de Saturno e trânsito só com o mapa pronto, com texto genérico (o Santuário fica à vista); o trânsito só dos astros lentos, porque os rápidos passam toda semana. As contas do mapa ficam guardadas por dia.
     - Oráculo: a carta do dia só para quem tirou em 3 dos últimos 7 dias; o cuidado do baralho só para quem já registrou um cuidado e leu nos últimos 14 dias. O ADR-014 não cria lembrete nem ciclo; o recado só lê o que existe.
     - Chakras: recado de cuidado, sem o chakra nem a prática.
     - Datas: o mês que fechou num cartão só, só com os módulos que tiveram registro nele (Maré, Caldeirão, Cofre); a retrospectiva em 30 e 31/12 e o tema do ano de 1 a 3/1; o aniversário como festa e só sem o mapa pronto (com ele, quem fala é a revolução solar).
     - Hidratação: "Sua meta de água ainda é a padrão" quando nem o perfil nem o ciclo escolheram a meta.
     Ficaram de fora:
     - Os de fase 3 (retorno a marcar, receita vencendo, releitura do Oráculo, cruzamentos da Maré).
     - "Você ainda não conhece o Ateliê": o app não guarda quais módulos a pessoa abriu.
     - "Jornada do Ofício sem horário": o cadastro já não aceita jornada sem horário.
     - O que ficou de fora nas levas A e B continua de fora pelos mesmos motivos.
3. **Fora do app:** os recados de atenção pelo Web Push (H.3), mais os marcados com fase 3. **O aviso foi construído em 24/12/2026** (aparece quando H.3 for ligado):
   - "Avisar no celular", nos ajustes dos recados: uma vez por dia, na hora escolhida (9h sugerida), só se houver um recado de atenção naquele dia. Desligado por padrão, e a hora fica no aparelho.
   - O recado é calculado para o dia do aviso: a conta que vence na quinta avisa na quinta, mesmo sem abrir o app.
   - Módulo desligado e recado dispensado não contam. Também não contam os que falam só do próprio dia (doses, água e ofensiva): previstos para amanhã, dariam um aviso todo dia.
   - A notificação é genérica e abre o Santuário.

## Decisões de Matheus (20/12/2026)

1. **Forma:** pilha, escolhida depois da maquete com pilha e carrossel.
2. **Gestos:** esquerda dispensa; direita deixa para mais tarde.
3. **Limite:** 5 recados por dia.
4. **Recados de cuidado:** começam **ligados**, sempre com texto genérico. A pessoa pode desligá-los por módulo.
5. **Nomes:** os recados mostram nomes **por padrão**, e a chave "Nomes nos recados" os desliga. A Enfermaria nunca mostra. A decisão vale para os recados: o cartão do Laços no painel segue a regra do ADR-019.
6. **Vazio:** a linha "Tudo em dia".
7. **Recado com o cartão no painel:** aparece mesmo assim.
8. **Escopo da fase 1:** a lista deste ADR.
9. **Nome da seção:** Recados.

**SQL:** nenhum.

## Fora do escopo

- Recado escrito pela pessoa: para isso existem os lembretes.
- Recado de outra pessoa, ou enviado por alguém.
- Sugestão por IA: fica para o futuro, como no resto do app.
- Som ou vibração ao chegar um recado.
- Qualquer efeito em XP, Prana ou pontuação.
