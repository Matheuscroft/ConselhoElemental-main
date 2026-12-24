---
title: "ADR-028: Módulo Listas (mercado, desejos e outras)"
date: "2026-12-22"
status: "Aceito — Matheus, 22/12/2026: nome Listas, só o encargo da compra paga, as três listas juntas na fase 1 e as roupas no Espelho, repetidas em Desejos. SQL aprovado e aplicado em 22/12/2026. Fase 1 publicada em 22/12/2026"
---

# ADR-028: Módulo Listas (mercado, desejos e outras)

## Contexto

Matheus quer listas no app: a de mercado, a de desejos ("coisas que quero comprar algum dia") e outras que façam sentido. Ele perguntou em que módulo a de mercado entra.

Hoje ela não tem dono. O [ADR-026](ADR-026-Modulo-Morada.md) (Morada) deixou "estoque de produtos de limpeza e lista de compras" fora do escopo. O [ADR-024](ADR-024-Modulo-Espelho.md) (Espelho) prevê uma lista de compras na Prateleira, só dos produtos dele. O catálogo já tem **Terra › Logística › Compras** (`sub-logistica-compras`), sem nenhuma tela.

## Decisões de Matheus (22/12/2026)

1. **Nome: Listas**, rota `/listas`, em página própria.
2. **Só o encargo paga.** A pessoa põe na lista o dia em que vai fazer compras, e isso cria um encargo que aparece nos Ciclos naquele dia. As listas não pagam nada.
3. **Fase 1 com as três juntas:** mercado, desejos e lista livre.
4. **Roupas que quero** ficam no Espelho e se repetem em Desejos.

## Em uma frase

Uma página própria para as listas que servem **para lembrar**, que também recebe o que os outros módulos pedem para comprar.

**A página não pertence a nenhuma área.** Matheus perguntou por que ela entraria em Logística: não precisa, porque desejos e mala não são logística. Só o **encargo** de fazer compras precisa de uma área, para o app saber qual elemento recebe os pontos, e o catálogo já tem Terra › Logística › Compras para isso.

**Por que não dentro da Morada:** a compra junta comida, limpeza, higiene e remédio, de módulos diferentes, e desejos e mala de viagem não são assunto de casa. A lista de faxina continua na Morada: ela é uma tarefa, com cronômetro e pontos.

## Princípios

1. **Lembrar, não cobrar.** Item parado não vira atraso nem recado de cobrança.
2. **Uma lista só no mercado.** O que os módulos pedem aparece junto; a pessoa não consulta duas telas na loja.
3. **Cada coisa tem um dono.** O que já mora em outro módulo não é copiado para cá (tabela em "O que fica onde está").
4. **Rápido e com uma mão só.** Acrescentar é escrever e confirmar; marcar é um toque numa área grande. Funciona sem internet.
5. **Comprar não paga.** O app não premia gasto.

## O desenho

### 1. Mercado (fase 1)

- **Acrescentar:** um campo no alto. "Leite", "2 leite" ou "1 kg de tomate" viram nome e quantidade. Colar várias linhas cria vários itens.
- **Item:** nome, quantidade (opcional), corredor e nota curta (marca, tamanho). Só o nome é obrigatório.
- **Corredores:** hortifrúti, padaria, carnes e frios, laticínios, mercearia, congelados, bebidas, limpeza, higiene, pet e outros. O app sugere o corredor pelo nome, com uma lista local de palavras; a pessoa troca, e a escolha vale para as próximas vezes. A ordem dos corredores pode ser mudada para a do mercado dela.
- **Na loja:** itens agrupados por corredor. O marcado desce para "No carrinho", e um toque desfaz.
- **Dia da compra:** "Vou fazer compras em…" escolhe um dia e cria o encargo "Fazer compras · Mercado", que aparece nos Ciclos entre os encargos daquele dia (`EncargosDoDia`) e abre a lista. É opcional e há um encargo aberto por lista. Trocar o dia muda o prazo; tirar o dia remove o encargo ainda não feito.
- **"Terminei as compras":** tira os marcados, guarda a data e conclui o encargo da compra, se houver. Pede ao menos um item marcado.
- **Não comprei tudo:** ter ido conta, e o encargo é concluído do mesmo jeito, com os mesmos pontos. O que faltou **fica pendente na lista**, sem cor de atraso. Ao terminar, a tela mostra "Faltaram 3 itens" com os nomes e três saídas: deixar para a próxima (padrão, sem tocar em nada), escolher outro dia, que cria um encargo novo, ou tirar da lista.
- **Comprei menos do que queria:** a quantidade pode ser ajustada ao marcar ("1 de 2"), e o resto continua pendente.
- **Os de sempre:** o app lembra o que já foi comprado. "Repetir os de sempre" mostra os mais frequentes, e a pessoa escolhe quais voltam ou manda esquecer. Nada volta sozinho.
- **Mais de uma lista:** Farmácia, Pet e Material de construção são modelos da mesma lista, sem corredores, cada uma com o próprio dia de compra.

### 2. Desejos (fase 1)

- **Item:** nome, link, preço, o quanto quer (muito, médio, um dia) e nota. Só o nome é obrigatório.
- **Há quanto tempo está aqui:** "na lista há 3 meses", sem julgamento. Ajuda a separar vontade de impulso.
- **Ordem:** pelo quanto quer, pelo preço ou pela data.
- **Saídas:** "Comprei", "Ganhei" ou "Não quero mais". Os três tiram da lista e ficam no histórico.
- **Juntar para isso (fase 2):** cria uma meta no Cofre com o nome e o preço (sem preço, pergunta quanto custa). O dinheiro guardado mora no Cofre; aqui aparece só o andamento, que some com os valores do Cofre ocultos.
  - Mudar o nome ou o preço do desejo muda a meta, menos o que a pessoa já tiver mudado no Cofre.
  - "Comprei", "Ganhei", "Não quero mais" e apagar o desejo não mexem na meta nem no dinheiro: quem decide é a pessoa, no Cofre. Apagada a meta lá, dá para juntar de novo.
- **Link:** só `http` ou `https`, como o manual da Morada. O app não abre, não lê e não acompanha preço.

### 3. Lista livre (fase 1)

Título e itens de marcar, para o que não couber nas outras. "Limpar marcados" e "Desmarcar tudo" permitem reusar a mesma lista.

Um item que precisa de dia ou lembrete pode **virar encargo**. A lista não ganha prazo próprio, para não criar um segundo sistema de tarefas.

### 4. Mala de viagem (fase 3)

- **Modelos:** praia, trabalho, fim de semana, frio. A pessoa edita e cria os seus.
- "Fazer a mala" abre uma cópia para aquela viagem; o modelo não muda.
- **Na volta:** a mesma lista, desmarcada e só com o que foi levado, para não esquecer nada no hotel. Dá para voltar para a ida sem perder as marcas.
- **Terminar a viagem** tira a mala da tela; o modelo continua.
- O modelo pronto só é gravado quando a pessoa o ajusta, com id fixo; tirá-lo traz o original de volta.

### 5. Emprestados (fase 3)

- O que é, para quem ou de quem, desde quando e, se quiser, até quando.
- Vale para os dois lados: "emprestei" e "peguei emprestado".
- A pessoa pode ser alguém do Laços ou só um nome.

### 6. Para doar (fase 4, pedida por Matheus em 23/12/2026)

- Uma seção em Outras com o que está separado, escrito ali ou vindo de uma peça do Espelho, de um bem da Morada ou de um livro da Biblioteca.
- **Separar não tira do lugar.** A peça fica no armário como "Separada para doar", com o nome de lá. Desistir só tira da lista.
- **Entreguei:** tudo ou só o marcado, com o dia e, se quiser, para quem ou onde. A peça sai do armário como doada e o bem fica arquivado; o livro continua na estante, com o que foi lido. Desfazer devolve tudo.
- Uma peça que já saiu por outro caminho ("Doei", "Vendi") some da lista sozinha.
- **Separar não paga; entregar paga como encargo** (Matheus, 24/12/2026). A entrega cria e conclui "Entregar doação" em Água › Comunidade & Impacto Social › Voluntariado: um encargo por dia e lugar, não um por coisa. Desfazer a entrega inteira desmarca o encargo; apagar do histórico não tira pontos. Entregas de antes da mudança não pagam. "Doei", direto no guarda-roupa, continua só registro.
- Sem SQL: são itens comuns de `list_items`, com um `parent_id` fixo (`doacao`). Uma versão antiga do app os guarda sem mostrar.
- **Dinheiro emprestado não entra aqui:** é assunto do Cofre.
- **Onde fica:** na aba Outras, em dois grupos, "Com os outros" e "Comigo". Primeiro os com dia combinado; depois os mais antigos.
- **Nome:** o de alguém do Laços acompanha o apelido de lá; se a pessoa sair do Laços, fica o nome que tinha no dia.
- **Voltou:** "Voltou para mim" ou "Devolvi" leva ao histórico, e dá para reabrir. O que passou do dia só mostra a data, sem cobrança.

## O que fica onde está

| Lista | Onde mora |
|---|---|
| Faxina | Morada |
| Ideias de presente e de rolê | Laços |
| Livros que quero ler | Biblioteca |
| Filmes, séries, jogos e lugares | Lazer (ADR-025, fila) |
| Roupas que quero | Espelho (guarda-roupa); repetidas em Desejos, com o selo do Espelho, quando o guarda-roupa existir |
| Contas a pagar | Cofre |

No pé da página, "Outras listas" leva a cada uma delas, para a pessoa achar tudo a partir daqui.

## Itens que vêm dos módulos (fase 2)

**Só o que foi marcado como comprado mexe no módulo de origem**, na quantidade comprada. O que faltou não aumenta estoque nenhum e continua pedido.

O item e o estoque dele **continuam no módulo de origem**; a lista de mercado mostra o pedido com um selo de onde veio. O que mora na lista é só o pedido (`origem`, quantidade, corredor e carrinho), e o nome é lido do módulo. No Espelho, a marca `naLista` segue sendo a única verdade: o pedido só é gravado quando a pessoa marca ou ajusta. Regras em `app/src/lib/listas/origens.ts`.

| Origem | Como entra | Ao marcar "comprei" |
|---|---|---|
| Espelho | Produto com "Pôr na lista" (`naLista`, na Prateleira) | Sai da lista. Abrir o pote continua sendo gesto do Espelho |
| Caldeirão | "Pôr na lista" num alimento da despensa ou "Ingredientes na lista" numa receita | Sai da lista e oferece a validade ("Em casa"), como todo item dos corredores de comida e bebida |
| Botica | "Pôr na lista" no item, só se a pessoa tocar | Se o item se conta, oferece somar ao estoque, com a quantidade que a pessoa disser |
| Morada | A pessoa escreve o produto de limpeza (na Faxina) ou a peça de um bem | Sai da lista |
| Jardim | A pessoa escreve o que falta (adubo, terra, vaso) | Sai da lista |
| Boca | "Pôr na lista" na troca da escova, só se a pessoa tocar (Matheus, 23/12/2026) | Sai da lista. Comprar não conta como troca: isso é o "Troquei" da Boca |

- "Os de sempre" não guarda o que veio da Botica, do Espelho nem da Boca: esses são pedidos de novo no módulo deles, e nome de remédio não fica num histórico de compras.
- As roupas que a pessoa quer aparecem em Desejos, num quadro próprio, enquanto o interruptor Roupas do Espelho estiver ligado. "Comprei" leva para as peças do guarda-roupa.

A lista de compras da Prateleira do Espelho não precisa ser refeita: ela segue mostrando só os produtos dela, e a de mercado lê a mesma marca.

## Para vencer (fase 2)

Matheus pediu em 22/12/2026 uma lista do que está para vencer. É uma visão da página de Listas que junta três módulos, em ordem de data (vencidos, esta semana, depois). Só lê: cada item mora no seu módulo, e tocar nele abre a tela de origem.

| Origem | O que aparece |
|---|---|
| Caldeirão | Alimentos do "Em casa" ([ADR-011](ADR-011-Modulo-Alimentacao.md)) |
| Botica | A validade da embalagem, que já existe |
| Espelho | A validade depois de aberto dos produtos da Prateleira |

- É a aba "Para vencer" (`?aba=vencer`), construída em 23/12/2026. As contas de validade são as de cada módulo; do Espelho entra só o pote aberto, em uso e de interruptor ligado.
- **Tela (Fábio, 23/12/2026):** um varal de etiquetas na praça da feira, do mais urgente ao mais distante, com no máximo oito itens; do que já passou da data entra só o mais recente, a não ser que não haja mais nada. A lista logo abaixo diz tudo em texto, então o varal fica fora do teclado e do leitor de telas. Remédio nunca vai para o varal. O alimento abre já na ficha dele (`/caldeirao?ver=em-casa&item=<id>`; `item=novo` abre a folha de anotar), e lá um "Para vencer" no alto do armário traz de volta ao mesmo lugar da lista.
- Os remédios ficam num grupo fechado, só com a quantidade, até a pessoa abrir.
- A visão não gera recado: cada módulo já avisa das validades dele, e outro aviso repetiria o mesmo. Os documentos avisam pelo módulo deles ([ADR-033](ADR-033-Modulo-Documentos.md)).
- "Terminei as compras" mostra os alimentos trazidos e oferece a validade de cada um. Pular é o padrão.

### Documentos pessoais (24/12/2026)

Ideia de Matheus de 23/12/2026 (item AJ.11). No mesmo dia da publicação ele pediu um módulo próprio: o cadastro, a ficha, o recado e a renovação passaram para Documentos ([ADR-033](ADR-033-Modulo-Documentos.md)). Aqui fica só a lista dos que têm validade, com link para a ficha. O texto abaixo é o da primeira versão.

- **O que guarda:** só o nome, até quando vale e quantos dias antes avisar (de uma semana a seis meses). Não há campo para o número nem foto, de propósito.
- **Prontos para escolher:** identidade, carteira de motorista, passaporte, visto, contrato de aluguel e certificado digital, cada um com uma antecedência sugerida que a pessoa muda.
- **Recado:** um cartão só, dentro da antecedência ou depois de vencer. O nome só aparece com "Nomes nos recados" ligado. Renovar é mudar a data.
- **Sem pontos e sem SQL novo:** são itens de `list_items`, com `parent_id` `documentos`.

## Pontuação (decidida por Matheus em 22/12/2026)

Só o encargo paga, pelas regras que já existem. Nenhuma regra nova:

| O quê | Valor |
|---|---|
| Acrescentar ou marcar item | Não paga |
| Desejo comprado, ganho ou descartado | Não paga |
| Validade anotada, "Usei", "Abri", "Joguei fora" | Não paga |
| Mala feita, coisa devolvida | Não paga |
| Doação entregue ("Para doar", 24/12/2026) | Paga como qualquer encargo, em Água › Comunidade & Impacto Social › Voluntariado, uma vez por dia e lugar |
| Encargo "Fazer compras", com o dia escolhido na lista | Paga como qualquer encargo, em Terra › Logística › Compras |
| Terminar as compras sem dia escolhido | Não paga: não há encargo |

**Sem pagar duas vezes:** é o mesmo encargo na lista e nos Ciclos; concluir em um conclui no outro. O encargo marcado para um dia à frente rende o ponto de Ar de planejamento que todo encargo com antecedência já rende, e tirar o dia devolve esse ponto. Concluir pelos Ciclos não apaga os itens da lista. Um item que virou encargo paga no encargo, e a lista só mostra que foi feito.

## Cofre

- "Terminei as compras" oferece anotar o total, que vira uma saída no Cofre com a data do dia e o nome da lista. É opcional e vem fechado: sem tocar, nada é lançado. Dá para desfazer na hora.
- **Compra no cartão não é lançada:** no Cofre ela só sai do saldo quando a fatura é paga ([ADR-016](ADR-016-Modulo-Financas.md)). A pergunta diz isso.
- A lista não guarda soma de gastos própria.

## Privacidade

- Remédio só entra na lista se a pessoa tocar, porque a tela costuma ser aberta em público. O nome mostrado pode ser trocado por outro.
- O cartão do Santuário mostra só quantidades ("Mercado: 8 itens"), nunca nomes, desejos ou preços.
- Preços seguem a escolha "valores no Santuário" do Cofre.

## Santuário e recados

- **Cartão:** a lista de mercado em aberto, com um toque para abrir.
- **Recados** ([ADR-023](ADR-023-Recados-do-Santuario.md)), devolução combinada (fase 3): de dois dias antes em diante, num cartão só. Respeita "Nomes nos recados" e não cita quem está guardado no Laços. Dispensado antes da hora, volta no dia combinado; depois dele, só em 7 dias. Mercado e desejos não geram recado. O de alimentos vencendo é do Caldeirão.

## Dados

Uma tabela nova por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), `progress_sync.list_items` (`20261229120000_sync_listas.sql`), e o campo `listasItens` no progresso local:

| `kind` | O que guarda |
|---|---|
| `lista` | Tipo (compras, livre ou mala), se é modelo de mala, se a mala já está na volta, título, ordem dos corredores, o encargo do dia da compra (`tarefaId`) e a última compra. O dia mora só no encargo |
| `item` | Lista (`parent_id`), nome, quantidade, unidade, corredor, nota, marcado, quanto trouxe, na lista livre o encargo que ele virou e, na mala, se ficou em casa |
| `desejo` | Nome, o quanto quer, link, preço em centavos, nota e a saída com o dia |
| `sempre` | Item já comprado: nome, corredor escolhido, número de vezes e última compra |
| `emprestado` | (fase 3, SQL `20270103120000_sync_emprestados.sql`) O que é, sentido, pessoa do Laços e nome, desde, até, nota e o dia em que voltou |

- **Cada item é um registro**, e não uma lista dentro da lista: dois aparelhos podem marcar itens diferentes sem um apagar o outro.
- O item que vem de outro módulo não é gravado aqui.
- O SQL é mostrado a Matheus e só é aplicado depois do "sim". Ao recriar `progress_sync.tables()`, partir da versão em vigor no dia.
- Entra na exportação e na cópia de segurança como os outros módulos.

## Fases

0. **Decisões** — tomadas em 22/12/2026; SQL `sync_listas` aplicado no mesmo dia.
1. **Base** — mercado com corredores, "os de sempre" e o dia da compra nos Ciclos, desejos, lista livre, cartão no Santuário, sincronização e testes.
2. **Ligações** — itens do Espelho, do Caldeirão, da Botica e da Morada; roupas do Espelho em Desejos (publicados em 23/12/2026); "Juntar para isso" e total da compra no Cofre, o "Em casa" do Caldeirão e a visão "Para vencer", também em 23/12/2026.
3. **Mala e emprestados** — emprestados com o Laços e o recado de devolução, e a mala de viagem com modelos, ida e volta (23/12/2026).
4. **Para doar** — a seção em Outras e "Separar para doar" no Espelho, na Morada e na Biblioteca (23/12/2026).

## Decisões em aberto (Matheus)

1. **SQL** do "Em casa" (`20270102120000_sync_em_casa.sql`), aplicado em 23/12/2026 com o sim de Matheus.
2. **SQL** dos Emprestados (`20270103120000_sync_emprestados.sql`): só soma `emprestado` aos tipos aceitos em `list_items`; aplicado em 23/12/2026 com o sim de Matheus. A mala não pediu SQL.
3. **Pontos da entrega de uma doação:** hoje nada. Proposta: um encargo único em Água › Comunidade & Impacto Social, sem contar peças nem valor.

O sigilo do módulo e o desenho das telas são com Fábio, seguindo o [estilo do guia](../02-Platform-Architecture/11-Estilo-do-Guia.md).

## Fora do escopo

- **Lista dividida com outra pessoa** (casal, quem mora junto). Seria muito útil no mercado, mas hoje cada conta só acessa o próprio progresso; pede um desenho próprio de permissão.
- Inventário completo da casa, com desconto automático pelo que se come ou usa. Só entra o que tem validade ("Para vencer").
- Comparar ou acompanhar preços e comprar pelo app.
- IA: funcionalidade futura do app todo.
