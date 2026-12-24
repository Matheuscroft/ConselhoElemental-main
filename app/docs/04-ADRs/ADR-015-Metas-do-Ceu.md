---
title: "ADR-015: Metas da estação, do signo e da Lua"
date: "2026-12-10"
status: "Aceito — decisões aprovadas por Matheus em 10/12/2026; fase 1 publicada em 11/12/2026; fase 2 publicada em 11/12/2026; fase 3 feita em 11/12/2026, com o SQL aplicado; textos em revisão"
---

# ADR-015: Metas da estação, do signo e da Lua

## Contexto

Matheus quer objetivos ligados às divisões do tempo: ciclo lunar e suas fases, semana, mês, estação, ano e signos.

O app já marca essas divisões, mas não guarda o que a pessoa quer de cada uma. As páginas Estações e Lua só mostram o céu. As tarefas de semana, mês e ano ([ADR-009](ADR-009-Tarefas-de-Periodo.md)) são listas do que fazer, e a Grande Obra não segue o calendário.

Usar todas as divisões daria mais de 80 metas por ano. Signo, lunação e mês ainda duram quase o mesmo (29 a 31 dias). Por isso cada divisão escolhida tem um papel diferente.

## Decisões de Matheus (10/12/2026)

1. Começar com **estação, signo e Lua**.
2. **Ano** fica para depois.
3. **Semana e mês** continuam como estão, sem meta própria.
4. **Nomes:** Meta da estação, Etapa do signo e Intenção da Lua.
5. **Uma de cada por período**, todas opcionais.
6. **Nenhum ponto:** nem XP, nem Prana. No lugar, um selo visual (fase 3).

## Decisões de Matheus para a fase 3 (11/12/2026)

7. **O ano é o civil**, de 1/1 a 31/12. Cada meta entra no ano em que cai o meio do seu período: o verão que começa em 21/12/2026 é de 2027, assim como Capricórnio. Cada ano fica com quatro estações e doze signos inteiros.
8. **Tema do ano:** uma frase por ano, com o mesmo fechamento das outras (Cumpri, Levo adiante, Soltei). Muda a decisão 2. Pede acrescentar `year` aos tipos de `period_goals`, com o SQL mostrado antes.
9. **Oráculo:** a intenção da Lua lista as leituras do Oráculo feitas dentro do ciclo, com um link para cada. Só leitura. As tiragens de Lua Nova e Lua Cheia, quando existirem, aparecem sozinhas.
10. **Retrospectiva:** uma seção "O ano" no fim da página Estações, sem página nova.

## A ideia: três signos, um arco

Os três signos de uma estação não têm a mesma energia: são sempre de três elementos diferentes. O que se repete é o ritmo, a modalidade. O primeiro signo começa (cardinal), o segundo sustenta (fixo) e o terceiro ajusta e encerra (mutável). Cada estação já vem com começo, meio e fim.

| Estação no Brasil | Começar (cardinal) | Sustentar (fixo) | Encerrar (mutável) |
|---|---|---|---|
| Verão | Capricórnio, Terra | Aquário, Ar | Peixes, Água |
| Outono | Áries, Fogo | Touro, Terra | Gêmeos, Ar |
| Inverno | Câncer, Água | Leão, Fogo | Virgem, Terra |
| Primavera | Libra, Ar | Escorpião, Água | Sagitário, Fogo |

No hemisfério norte as estações se invertem (Capricórnio abre o inverno). Os signos, suas datas e o arco continuam iguais.

## Desenho

| Nome na tela | Dura | O que é | Exemplo |
|---|---|---|---|
| **Meta da estação** | cerca de 3 meses | O resultado que a pessoa quer | "Voltar a treinar de verdade" |
| **Etapa do signo** | 29 a 32 dias | Um pedaço dessa meta, no tom do signo | Capricórnio: montar o plano e treinar 8 vezes |
| **Intenção da Lua** | cerca de 29 dias e meio | Algo pessoal, separado da meta | "Falar com mais calma em casa" |

### Regras

1. **Uma de cada por período.** No máximo três abertas ao mesmo tempo. Todas são opcionais.
2. **A etapa pode existir sozinha.** Quem não definiu a meta da estação ainda pode usar a do signo.
3. **Começa quando quiser.** Dá para definir no meio do período; o fim não muda.
4. **O tema é sugestão.** Dá para ter meta de treino em Peixes. O app não classifica nem corrige o que a pessoa escreveu.
5. **Fechamento sem punição:** "Cumpri", "Levo adiante" ou "Soltei", com uma linha opcional sobre o motivo.
   - "Levo adiante" copia o texto para o período seguinte do mesmo tipo, que a pessoa pode editar.
   - O convite para fechar aparece no app quando o período termina. Quem ignora não perde nada, e a meta fica "sem fechamento".
   - O terceiro signo e a estação terminam no mesmo dia: fecha-se primeiro a etapa, depois a meta, num fluxo só.
6. **Nunca entra no dia.** Meta não é encargo nem ciclo. Não aparece na lista diária e não conta para a Harmonia do dia.

### As fases da Lua

As fases não são metas novas, são quatro momentos da mesma intenção. Cada uma dura de 6,6 a 8,2 dias (medido em 400 fases seguidas), então faz o papel da semana sem criar meta semanal.

Em cada momento a tela mostra uma pergunta, e a pessoa pode escrever uma linha. O momento vai de um quarto da Lua ao outro. A tela usa o verbo (Semear, Agir, Ver, Soltar), porque a página Lua já divide o ciclo em oito nomes de fase.

### Progresso

- **Avaliação da pessoa (fase 1):** ela mesma diz como terminou, ao fechar. Dá para fechar antes do fim, reabrir e fechar tarde. Serve para qualquer meta.
- **Contagem automática (fase 2):** a meta aponta para algo que já existe e conta o que foi feito na janela: dias em que um ciclo foi concluído, treinos, livros terminados, encargos concluídos ou missões de uma Grande Obra.
  - Lê o executado e nunca grava uma segunda contagem. Desfazer uma conclusão diminui o número.
  - Se o item ligado for apagado, a meta continua e volta para a avaliação da pessoa.
  - Alcançar o número não fecha a meta: quem fecha é a pessoa.

### Onde aparece

- **Estações** (`/estacoes`): meta da estação, com as três etapas embaixo.
- **Lua** (`/lua`): intenção e momento atual.
- **Santuário:** um cartão com a meta, a etapa e o momento da Lua. O texto da intenção não aparece nele, por ser pessoal.
- Sem página nova e sem item novo no menu.

## Pontuação

**Nenhuma** (decisão 6). Definir, cumprir ou fechar uma meta não paga XP nem mexe em Prana. As ações que levam até ela já pagam, e o céu não altera pontos ([capítulo 03](../01-Domain-Core/03-Astrology-Engine.md)). Se a meta pagasse, metas fáceis virariam fonte de pontos, porque é a própria pessoa que as escreve e avalia.

No lugar de pontos, há um **selo** da estação, do signo ou da Lua ao marcar "Cumpri" (fase 3). Ele é só visual e é calculado das metas fechadas, sem saldo guardado.

Qualquer pontuação futura é decisão de Matheus.

## Datas

- **Signo e estação** mudam na entrada do Sol, calculada com `astronomy-engine`. **Lua:** de uma Lua Nova à seguinte.
- O período começa no **dia local** em que o evento acontece, o dia inteiro, e termina na véspera do próximo.
- Início e fim ficam gravados na meta ao criá-la. Viajar ou trocar de aparelho não muda a janela.
- **Viagem ao outro hemisfério (Matheus, 13/12/2026).** A meta pertence à janela de tempo, não ao nome: nada é preenchido para o futuro. A meta da estação feita lá guarda o nome de lá e, de volta, aparece como "Inverno, no hemisfério norte". O "Levo adiante" dá à estação seguinte o hemisfério de agora. O inverno de casa, em junho, é outra janela e começa vazio. A latitude fica no aparelho e só se atualiza ao abrir Ciclos com a localização permitida.
- O hemisfério vem da latitude já salva no app; sem ela, é o Sul. O botão da página Estações muda só a visualização, e não é salvo. O hemisfério fica gravado na meta ao criá-la: ele muda o nome e o texto da estação, nunca as datas.

| Próximos períodos (horário de Recife) | Início |
|---|---|
| Verão e Capricórnio | 21/12/2026, 17h50 |
| Lua Nova | 07/01/2027, 17h25 |
| Aquário | 20/01/2027, 4h30 |
| Peixes | 18/02/2027, 18h33 |
| Outono e Áries | 20/03/2027, 17h24 |

**Correção feita na fase 1.** O app tinha duas tabelas de datas fixas em `src/constants/index.ts`, e elas discordavam entre si: o verão começava em 21/12 e Capricórnio em 22/12. Comparadas com o cálculo, em horário de Recife e de dezembro de 2026 a novembro de 2036, as entradas de signo erravam o dia em 85 de 120 casos, e as de estação em 15 de 40 (a primeira em março de 2028). Estações e o calendário do mês usam agora a mesma conta das metas. É mudança só de exibição.

## Textos para revisão

Escritos para o app, em tom de convite, sem previsão. Ficam marcados "em revisão" até Matheus conferir. Os exemplos são ideias que a pessoa pode tocar para usar e editar.

### Signos

| Signo | Verbo | Convite | Pergunta | Exemplos |
|---|---|---|---|---|
| **Capricórnio** | Estruturar | Montar a base do que você quer que dure: um plano, um horário, um primeiro degrau. | O que precisa de estrutura para durar? | Escolher os dias de treino e cumprir 8 · Organizar os papéis do trabalho |
| **Aquário** | Experimentar | Testar outro jeito de fazer e ficar nele tempo suficiente para saber se serve. | O que você faria diferente se fosse só um teste? | Provar uma modalidade nova 4 vezes · Entrar num grupo de estudo |
| **Peixes** | Recolher | Diminuir o ritmo e juntar o que a estação deixou, antes de começar outra coisa. | O que pede descanso antes de um novo começo? | Uma noite por semana sem tela · Reler as anotações dos últimos meses |
| **Áries** | Iniciar | Dar o primeiro passo no que está esperando a hora certa. | O que você vem adiando começar? | Fazer a primeira aula · Enviar aquele pedido |
| **Touro** | Cultivar | Repetir o simples até ele ficar firme. Corpo, casa e dinheiro gostam de constância. | O que cresce se você cuidar um pouco por dia? | Cozinhar em casa 3 vezes por semana · Anotar os gastos do mês |
| **Gêmeos** | Conversar | Perguntar, ler, trocar ideias e levar adiante o que fizer sentido. | Que conversa ou assunto está chamando você? | Terminar um livro · Estudar um idioma 10 dias |
| **Câncer** | Cuidar | Olhar para a casa, para quem está perto e para o que faz você se sentir em casa. | Quem ou o que precisa do seu cuidado agora? | Arrumar um cômodo · Visitar alguém da família |
| **Leão** | Criar | Fazer algo com a sua cara e deixar que outras pessoas vejam. | O que você quer mostrar ao mundo? | Terminar um desenho ou uma música · Apresentar um projeto |
| **Virgem** | Aprimorar | Ajustar os detalhes da rotina: tirar o que sobra e consertar o que trava. | Que pequeno ajuste deixaria seus dias mais leves? | Marcar os exames atrasados · Rever os ciclos que não funcionam |
| **Libra** | Equilibrar | Rever acordos e a medida entre o que você dá e o que recebe. | Que relação ou acordo pede uma conversa? | Combinar a divisão da casa · Encontrar um amigo por semana |
| **Escorpião** | Aprofundar | Ficar com um assunto só e ir até o fundo dele, mesmo o que é desconfortável. | O que você já sabe que precisa encarar? | Resolver uma pendência antiga · Estudar um tema a fundo |
| **Sagitário** | Expandir | Olhar para longe, aprender com o caminho e fechar a estação sabendo aonde ir. | Para onde você quer ir depois daqui? | Planejar uma viagem · Conhecer um lugar novo |

### Estações

Os títulos, textos e perguntas de `SEASON_STORIES` continuam. Muda só o convite que abre a meta:

| Estação | Convite |
|---|---|
| **Verão** | O que você quer colocar em movimento até o outono? |
| **Outono** | O que você quer colher ou reorganizar até o inverno? |
| **Inverno** | Que base você quer fortalecer até a primavera? |
| **Primavera** | O que você quer ver nascer até o verão? |

### Momentos da Lua

| Momento | De | Até | Convite | Pergunta |
|---|---|---|---|---|
| **Semear** | Lua Nova | Quarto Crescente | Escolha uma intenção só. Pequena serve. | O que você quer cultivar neste ciclo? |
| **Agir** | Quarto Crescente | Lua Cheia | Um gesto concreto vale mais que um plano perfeito. | Qual é o próximo gesto? |
| **Ver** | Lua Cheia | Quarto Minguante | Olhe para o que apareceu, inclusive o que você não esperava. | O que ficou mais claro? |
| **Soltar** | Quarto Minguante | Lua Nova | Agradeça, descanse e deixe ir o que não serve mais. | O que você não precisa levar para o próximo ciclo? |

## Dados

- **Proposta:** uma tabela nova, `period_goals`, no `progress_sync`, no molde de `languages` (`20261210200000_sync_idiomas.sql`). `kind` é `season`, `sign` ou `moon`.
- **Por que não a tabela `goals`:** ela só aceita jornada, obra e missão, que têm passos, bônus e ressonância ao concluir. A meta não executa nada e não paga. Seus vínculos também vão além de encargos, ciclos e jornadas, que é o que `goal_items` aceita.
- **O id vem do período**, não é sorteado: `season:2026-12`, `sign:2026-12` e `moon:` seguido da data universal da Lua Nova. Dois aparelhos que criam a mesma meta caem no mesmo registro.
- Cada registro guarda texto, início, fim, fechamento, a linha sobre o motivo e, na Lua, as anotações dos quatro momentos. Na fase 2, também os itens ligados e o número desejado.
- A etapa se liga à estação pelas datas, sem guardar vínculo.
- **O SQL é mostrado a Matheus antes de ser aplicado.** `progress_sync.tables()` é recriada com a lista inteira, a partir da versão em vigor no dia, para não derrubar tabela criada depois deste texto (o Oráculo também vai criar uma).
- A pessoa pode apagar qualquer meta. Nada vai para IA nem para notificação.

## Fases

1. **Base:** corrigir as datas; as três metas com avaliação da pessoa; fechamento; textos; cartão no Santuário; tabela no sync. Testes: viradas de signo, estação e Lua no dia local, três signos dentro de cada estação, hemisférios, id igual em dois aparelhos, ida e volta no sync, e XP e Prana sem mudança.
2. **Contagem automática:** ligar a meta a ciclos, encargos, treinos, livros e obras.
3. **Memória:** retrospectiva do ano por estação, selos e tema do ano. Ligação opcional com as tiragens de Lua Nova e Lua Cheia do Oráculo ([ADR-014](ADR-014-Modulo-Oraculo.md)), se ele já existir.

### Como a fase 1 ficou

- **Código:** datas em `src/lib/temporal/viradas-do-sol.ts`; regras e textos em `src/lib/metas-do-ceu/`; ações em `src/stores/app/metas-do-ceu.ts`; telas em `src/components/metas-do-ceu/`; cartão em `src/components/santuario/CartaoMetas.tsx`.
- **Estações:** os três signos ficam num fio que é o tempo de verdade, e um marcador anda com os dias. Só a etapa do signo atual pode ser escrita; os outros mostram o convite.
- **Lua:** os quatro momentos ficam numa linha. Cada um aceita a anotação depois que começa. Semear não pede outra linha, porque a semente é a própria intenção, e avisa em que dia abre a primeira linha, no Agir.
- **"Levo adiante"** não passa por cima de uma meta já escrita no período seguinte. Se a meta fechada é antiga, o texto vai para o período de hoje.
- **O convite para fechar** fica até o período seguinte acabar. Depois, a meta continua na lista das que passaram e ainda pode ser fechada ou apagada.
- **Aviso "em revisão":** as telas mostram enquanto `TEXTOS_EM_REVISAO` for verdadeiro em `src/lib/metas-do-ceu/textos.ts`.
- **SQL:** `20261211180000_sync_metas_do_ceu.sql` acrescenta a tabela à lista em vigor, sem repetir as outras. Aplicado no servidor em 11/12/2026, com o "sim" de Matheus, depois do SQL do Oráculo.

### Como a fase 2 ficou

- **O que conta:** dias de um ciclo; passos de uma Grande Obra ou jornada (encargos dela concluídos e dias dos ciclos dela, missões incluídas); encargos concluídos; treinos terminados; livros terminados (a releitura conta de novo). As missões não guardam o dia em que terminaram, por isso a obra conta os passos de dentro dela.
- **Número desejado:** opcional, inteiro de 1 a 999. Sem ele, a meta mostra só quanto já foi feito.
- **Leitura, não registro:** `src/lib/metas-do-ceu/contagem.ts` lê o que já existe na janela da meta. A meta guarda só `ligacao` e `alvo`, no mesmo registro de `period_goals`, sem migração.
- **Item apagado:** a meta continua e avisa que volta para a avaliação da pessoa, com "Parar de contar".
- **"Levo adiante"** leva a contagem junto, e o período seguinte conta do zero.
- **Onde aparece:** a frase e uma régua na meta, no convite para fechar e nas metas que passaram. O cartão do Santuário mostra a contagem da etapa ou da meta da estação, nunca a da Lua.
- **Encargos de uma área só** ficaram para depois: hoje a opção conta todos os encargos.

### Como a fase 3 ficou

- **Tema do ano:** uma linha "Tema de 2026" na seção "O ano", que abre a folha dele. Tem o mesmo fechamento e o mesmo "Contar sozinha" das outras metas; o "Levo adiante" leva a frase para o ano seguinte. O id é `year:` seguido do ano.
- **Selo:** um disco de latão ao lado de "Cumpri", com o glifo do signo (a estação usa o do signo que a abre), a Lua cheia ou os dois últimos números do ano. Sai de `fechamento.como`, some ao reabrir e não guarda saldo.
- **O ano:** a seção no fim das Estações abre no ano civil de hoje. Sem metas, mostra só o tema. Com alguma, mostra também os selos, as quatro estações com as três etapas e as Luas, recolhidas, e os botões dos anos que têm metas. Quando os selos estão em outro ano, diz em qual. Uma Lua entra na estação em que cai o meio do ciclo e vai para o ano dela. O verão mostra o ano do dezembro em que começa.
- **Oráculo:** a intenção da Lua, a de agora e as que passaram, lista as leituras feitas no ciclo, cada uma com link para o Diário do Oráculo. As cartas do dia viram uma linha só, com a conta. Regras em `src/lib/metas-do-ceu/ano.ts` e `oraculo.ts`.
- **SQL:** `20261211210000_metas_do_ceu_tema_do_ano.sql` troca só a regra de `kind` para aceitar `year`. Aplicado no servidor em 11/12/2026, com o "sim" de Matheus, antes de publicar o app: sem ele, o servidor recusaria o tema.

### O desenho das telas desde 23/12/2026

Mudou só a tela: as regras, os textos, os dados e a ausência de pontos continuam os mesmos.

- **Escrever, mudar e fechar** acontecem numa folha que sobe de baixo. Na página fica a frase da pessoa, até quando ela vale e o toque que abre a folha.
- **Uma moldura por assunto:** a meta com as três etapas, a intenção com os quatro momentos, e o ano.
- **Um botão principal por vez:** primeiro escrever a meta; com ela escrita, a etapa do signo de agora.
- **Selos:** a fase da Lua, a joia da estação ou o glifo do signo, os mesmos dos instrumentos no alto da página.
- **Peças novas** no [estilo do guia](../02-Platform-Architecture/11-Estilo-do-Guia.md).

O melhor dia para estrear é **21/12/2026**, quando o verão e Capricórnio começam juntos. Se a fase 1 não ficar pronta, nada se perde: dá para definir a meta no meio do período.

## Em aberto

- Revisão dos textos dos signos, das estações e da Lua por Matheus. Não segura a fase 1: eles entram marcados "em revisão".

## Fora do escopo

Meta por semana ou mês, meta para o signo em que a Lua está (muda a cada dois ou três dias), metas sugeridas a partir do mapa de nascimento, e previsão de qualquer tipo.
