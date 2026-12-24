---
title: "ADR-026: Módulo Morada (casa, bens e veículos)"
date: "2026-12-20"
status: "Aceito para a fase 1 — Matheus aprovou em 20/12/2026 as listas de limpeza com a conta B (itens + tempo) e a criação de Veículos, e em 21/12/2026 o nome Morada, as travas das listas, o teto, a base 5 dos cuidados e a fase 1 com listas e bens juntos. Área de Veículos e nome Estábulo ficam para a fase 3. Fase 1 construída na branch feat/morada; o SQL (20261221120000_sync_morada.sql) espera o sim de Matheus para ser aplicado"
---

# ADR-026: Módulo Morada (casa, bens e veículos)

## Contexto

Matheus quer um módulo para a casa e as coisas que a pessoa tem: manutenção, faxina e cuidados parecidos. Ele perguntou também se veículos, como um carro ou uma bike, entram aqui ou em outro canto.

O catálogo já tem a área **Terra › Casa & Ambiente** (`area-casa`), com as subáreas Limpeza, Organização, Reforma, Decoração, Jardinagem e Manutenção, e **Terra › Logística › Transporte**. Os ciclos de período ([ADR-009](ADR-009-Tarefas-de-Periodo.md)) já fazem "trocar o filtro a cada 3 meses", inclusive contando da última vez (`recurrenceConfig.fromLast`). O que falta é o **objeto** (de qual coisa é esse cuidado), o **histórico** (quando, quanto custou, quem fez), o **prazo por uso** (km, horas) e a **faxina como sessão**, com lista e cronômetro.

**XP e pontuação só mudam com aprovação de Matheus.** A conta das listas (B) foi aprovada; o resto da seção "Pontuação" é proposta.

## Decisões de Matheus (20/12/2026)

1. **Listas de limpeza**, com pontuação pelo número de itens e pelo tempo.
2. **Conta B** para as listas: itens e tempo somados (seção "Pontuação").
3. **Veículos entram**, como tipo de bem, e com uma subárea própria. A leitura deste ADR é **Terra › Logística › Veículos**; confirmar (decisões em aberto).
4. **Nome: Morada** (21/12/2026), rota `/morada`.
5. **Regras das listas** (21/12/2026): uma faxina paga por dia por lista, com a régua aplicada uma vez sobre os minutos do dia e cada item pagando no máximo uma vez no dia; trava de no máximo 1 item pago a cada 2 minutos cronometrados; teto por esforço do capítulo 02 §2.4 sobre o total.
6. **Cuidados dos bens** (21/12/2026): base 5, igual para "eu" e "profissional".
7. **Fase 1** (21/12/2026): listas e bens juntos. Veículos como subárea de Logística ou área própria, e o nome Estábulo, só na fase 3.
8. **Faxina rápida e rodízio** (21/12/2026, fase 2): a rápida vira uma faxina em cada lista, com os minutos repartidos pelos itens; o rodízio é um limite de 2 itens longos por faxina.
9. **Garagem e Veículos** (21/12/2026, fase 3): a seção dos veículos se chama **Garagem** (não Estábulo) e os veículos pagam numa **área própria**, Terra › Veículos (`area-veiculos`), com as subáreas Manutenção e Documentos. A leitura anterior (Logística › Veículos) e o nome Estábulo ficam descartados.
10. **Fase 3 em duas entregas** (21/12/2026): **3a** (Garagem, leituras de uso e prazo por km ou horas, "o que vier primeiro") e **3b** (km do Treinos para a bike, documentos como encargos e custo com o Cofre).

## Princípios

1. **Do objeto, não da tarefa.** O módulo organiza os cuidados por bem e por cômodo. A tarefa continua sendo um ciclo ou encargo do motor que já existe.
2. **O histórico é o ganho.** "Última troca de óleo em 12/08, com 41.200 km, R$ 280, na oficina X" vale mais que o lembrete.
3. **Convite, nunca cobrança.** Cuidado atrasado não tira ponto; aparece primeiro e só.
4. **Pagar num lugar só.** Andar de bike é exercício e paga no Treinos. Cuidar da bike paga aqui. Dinheiro fica no Cofre.
5. **Pouco cadastro.** Modelos prontos de bens e de listas; a pessoa só ajusta.

## Desenho

### 1. Bens e cuidados

- **Bem:** algo que a pessoa tem e cuida. Tipos com modelos: eletrodoméstico, ar-condicionado, caixa d'água, filtro, casa (o imóvel) e veículo. Campos: nome, tipo, cômodo (opcional), marca e modelo (opcionais), nota.
- **Cuidado:** um ciclo "A cada N dias" ligado ao bem, por padrão **contando da última vez** (`fromLast`, ADR-009 §8). O modelo sugere o N, que a pessoa troca:
  - ar-condicionado: limpar o filtro a cada 90 dias, manutenção a cada 365;
  - caixa d'água: limpar a cada 180;
  - filtro de água: trocar o refil a cada 180;
  - extintor: recarga a cada 365.
- **Feito por quem:** "eu" ou "profissional". Profissional pede nome ou lugar (opcional) e valor (opcional).
- **Histórico do bem:** cada conclusão guarda data, quem fez, valor e nota. O relógio mostra "último há 84 dias · próximo por volta do dia 26", como o do Espelho ([ADR-024](ADR-024-Modulo-Espelho.md)).

### 2. Prazo por uso (km, horas)

- Um cuidado pode vencer por **tempo, por uso ou pelo que vier primeiro**: "óleo a cada 10.000 km ou 12 meses".
- **Leitura de uso:** a pessoa anota o hodômetro (ou as horas) quando quiser. Com duas leituras ou mais, o app estima o uso por dia e projeta a data em que o cuidado vence.
- **O vencimento por uso** vira o mesmo encargo na lista do dia. A conclusão guarda a leitura do momento, que zera a contagem.
- **Bike e Treinos:** a pedalada ao ar livre registrada no Treinos com distância soma km na bike escolhida ("Qual bike?" só aparece quando há mais de uma). "Lubrificar a corrente a cada 300 km" vence sozinho.

### 3. Estábulo (veículos)

Os veículos ficam numa seção própria do módulo, o **Estábulo**, com as "montarias": carro, moto, bike, patinete.

- **Modelos de cuidados** por tipo: óleo, filtros, pneus (calibrar, rodízio), freios, revisão; na bike, corrente, pneus, freio, revisão geral.
- **Documentos e prazos:** IPVA, licenciamento, seguro, revisão do contrato de financiamento. Entram como encargos com data, e o valor vai para o Cofre.
- **Custo:** soma do que foi lançado no Cofre para o veículo, por mês e por km (quando há leituras).
- **Área:** os cuidados de veículo vão para a subárea Veículos (decisão 3); os da casa, para Casa & Ambiente › Manutenção.

### 4. Listas de limpeza

- **A lista é um modelo reutilizável:** "Faxina do banheiro" com os itens esfregar o box, vaso, pia, espelho, chão, trocar as toalhas. Há listas prontas por cômodo para começar; a pessoa edita ou monta as suas.
- **Cada lista tem** cômodo (opcional), subárea (Limpeza por padrão; pode ser Organização; Jardinagem só nas listas que já pagavam lá, desde o [ADR-029](ADR-029-Modulo-Jardim.md)) e esforço (o modelo sugere; vale dali para frente, como no Ofício).
- **Ritmo opcional:** "todo sábado" ou "a cada 7 dias, da última vez". Com ritmo, a lista aparece na Lista Diária como os ciclos de período; sem ritmo, é usada quando a pessoa quiser.
- **"Começar faxina"** abre a lista com o cronômetro correndo. A pessoa marca os itens e encerra. Sem cronômetro, dá para só marcar os itens.
- **Lista pela metade** paga o que foi feito. Os itens que ficaram aparecem primeiro na próxima vez.
- **Faxina rápida (fase 2):** "tenho 15 minutos" monta uma lista com os itens mais atrasados de todos os cômodos. Ao encerrar, vira uma faxina em cada lista envolvida, com os minutos do cronômetro repartidos pelos itens marcados de cada uma (decisão de Matheus, 21/12/2026): a conta B, a trava de 1 item a cada 2 minutos, o teto por esforço e a faxina paga por dia por lista valem lista a lista, sem regra nova. Cabem `floor(15 / 2) = 7` itens.

### 5. Faxina por cômodo, em rodízio (fase 2)

- Cada item de lista pode ter seu próprio ritmo dentro do cômodo: banheiro toda semana, vidros todo mês, atrás da geladeira a cada 6 meses.
- O rodízio espalha os itens longos para não acumular tudo num dia. **Decidido por Matheus em 21/12/2026: limite por faxina**, sem agenda nova e sem `HabitRotation`. Item longo (ritmo de 30 dias ou mais) vencido entra até 2 por faxina, os mais atrasados primeiro; os outros esperam a próxima. Item com ritmo próprio fora do prazo fica de fora, e a tela oferece "mostrar também" com o relógio de cada um. Item sem ritmo próprio aparece sempre.

### Peça viva e painel

- Cartão no Santuário: o próximo cuidado que vence e a faxina do dia, se houver.
- A peça viva fica com Fábio.

### Recados (catálogo do ADR-023, fase 2 dele)

- **atenção:** "Troca de óleo do carro vence em 300 km", "IPVA vence em 5 dias";
- **convite:** "Faz 3 semanas sem a faxina do banheiro";
- com "Nomes nos recados" desligada: "Um cuidado da casa vence em breve".

## Pontuação

### Listas de limpeza (conta B, aprovada em 20/12/2026)

```text
pontos = itens marcados × 1
       + 5 × régua de tempo dos ciclos(minutos) × multiplicador de esforço(esforço da lista)
```

- **Régua dos ciclos:** a do código (`getTimeMultiplier`), capítulo 02 §2.2: menos de 3 min ×1,0 … acima de 90 min ×4,5 (teto da régua).
- **Esforço:** capítulo 02 §2.1 (1 = ×1,0; 2 = ×1,2; 3 = ×1,5; 4 = ×2,0; 5 = ×2,8).
- **Sem cronômetro:** só os itens pagam (a parte do tempo é zero).
- **Exemplos:**

  | Faxina | Itens | Tempo | Esforço | Pontos |
  |---|---:|---:|---:|---:|
  | Banheiro rápido | 3 | 10 min | 2 | 3 + 5 × 1,5 × 1,2 = **12** |
  | Cozinha | 8 | 45 min | 3 | 8 + 5 × 3,2 × 1,5 = **32** |
  | Geral | 25 | 3 h | 4 | 25 + 5 × 4,5 × 2,0 = **70** |

  Referência de Matheus: um treino de peito de menos de 1 h rende 40 a 50 pontos.

- **Aprovado por Matheus em 21/12/2026:**
  - **uma conclusão por dia por lista**, com a régua aplicada uma vez sobre os minutos do dia, como no Ateliê; cada item paga no máximo uma vez por dia;
  - **trava contra lista inflada:** os itens pagam no máximo 1 a cada 2 minutos cronometrados (sem cronômetro, a trava não se aplica, e a parte do tempo já é zero);
  - **teto:** o teto por esforço do capítulo 02 §2.4 sobre o total (esforço 1 = 10, 2 = 25, 3 = 50, 4 = 100, 5 = 200). Nos exemplos acima nenhum bate no teto;
  - **área:** 100% na subárea da lista (Casa & Ambiente › Limpeza por padrão);
  - a Prana não muda e a Faísca de Fogo paga normal, como nos outros módulos;
  - o cálculo fica numa função própria (`lib/morada/pontos.ts`), fora de `calculateTaskScore`, como no Ofício;
  - **leitura do código, a confirmar com Matheus:** cronômetro ligado sem nenhum item pago (por exemplo, menos de 2 minutos, ou nada marcado) não rende a parte do tempo. O texto aprovado não dizia; o código escolheu o caminho que não deixa ligar o cronômetro e sair com pontos.

### Cuidados dos bens (aprovado por Matheus em 21/12/2026)

| O quê | Como entra | Valor |
|---|---|---|
| Cuidado feito pela pessoa | Ciclo "a cada N, da última vez" | Base 5, como um ciclo comum e as contas do Cofre |
| Cuidado feito por profissional | O mesmo ciclo, marcado "profissional" | Base 5 |
| Documento ou prazo (IPVA, seguro) | Encargo com data | Como qualquer encargo |
| Leitura de hodômetro, cadastro de bem, custo | — | Não pagam |

Cuidado "da última vez" fica fora da Harmonia do dia (regra do ADR-009).

## Sem pagar duas vezes

- **Pedalar** paga no Treinos; a Morada só lê os km.
- **Pagar** a oficina, o IPVA ou o seguro só mexe no saldo do Cofre. Se o mesmo pagamento for um cuidado aqui e uma conta lá, paga uma vez só: o cuidado da Morada.
- **Trabalho:** faxina feita como trabalho (diarista, por exemplo) paga só no Ofício.

## Privacidade

- Endereço da casa e placa do veículo não são pedidos. Se a pessoa escrever na nota, ficam só na nota.
- Valores seguem a escolha "valores no Santuário" do Cofre.

## Ligações com outros módulos

- **Ciclos (ADR-009):** cuidados e listas com ritmo são ciclos de período; o módulo só os organiza por bem e cômodo.
- **Espelho (ADR-024):** mesmo relógio "último há / próximo por volta de" e o mesmo `fromLast`. Vale escrever a peça uma vez só.
- **Treinos:** km da pedalada para a bike.
- **Cofre (ADR-016):** "Lançar no Cofre" no cuidado feito por profissional e nos documentos.
- **Recados (ADR-023):** catálogo acima.

## Dados

O app guarda em duas listas (`moradaItens` e `moradaRegistros`), como o Ateliê e o Liceu, e a sincronização por registro (ADR-005) leva cada uma a uma tabela. A coluna `kind` diz o que cada linha é:

| Tabela do servidor | `kind` | O que guarda |
|---|---|---|
| `home_items` | `bem` | Bem: tipo, nome, cômodo, marca, modelo, nota, arquivado |
| `home_items` | `cuidado` | Cuidado: bem (`parent_id`), título, intervalo em dias, última vez informada; o ciclo é o `morada-cuidado-<id>` |
| `home_items` | `bem` | (fase 4) o bem pode levar `ficha`: compra, valor em centavos, loja, garantia até, link do manual e `notas` (até 3 caminhos `morada:<conta>/<id>`) |
| `home_items` | `documento` | Documento do veículo (fase 3b): bem (`parent_id`), título e o encargo (`tarefaId`) |
| `home_items` | `lista` | Lista: título, cômodo, subárea, esforço, itens (título e id), ritmo opcional; o ciclo é o `morada-lista-<id>` |
| `home_items` | `reforma`, `etapa`, `orcamento` | (fase 5) a reforma e, com `parent_id` nela, as etapas e os orçamentos |
| `home_records` | `historico` | Detalhe de um cuidado feito: dia, quem fez, lugar, valor em centavos, nota (id `<cuidado>:<dia>`) |
| `home_records` | `faxina` | Faxina: lista, dia, minutos do cronômetro (0 = sem), itens marcados |
| `home_records` | `gasto` | Gasto do veículo (fase 3b) ou da reforma (fase 5): bem ou reforma, dia, valor em centavos, título, documento pago, lançamento do Cofre |
| `home_records` | `pedalada` | Pedalada do Treinos atribuída a uma bike (fase 3b, só com mais de uma): bike, dia, referência `<sessão>:<exercício>` |
| `home_records` | `leitura` | Leitura de uso (fase 3a): bem (`parent_id`), dia, valor em km ou horas (id `<bem>:<dia>`) |

O SQL está em `supabase/migrations/20261221120000_sync_morada.sql` (duas tabelas, as mesmas colunas e proteções das outras, e a lista de `progress_sync.tables()` ampliada sem tirar nenhuma). Foi rodado num banco local nos testes de `tests/morada/`; **só vai ao servidor depois do sim de Matheus**.

O ciclo de uma lista tem a conclusão do dia **calculada a partir das faxinas** (como o Ateliê calcula a das sessões): dois aparelhos chegam ao mesmo valor, e marcar o ciclo em Ciclos não paga. O ciclo de um cuidado passa pelo motor comum dos Ciclos; o detalhe (`historico`) é só registro.

## O que a fase 1 entrega

- **Rota `/morada`** com as abas Faxina (padrão) e Bens; volta para Casa & Ambiente. A área Casa & Ambiente tem "Abrir Morada" em Limpeza e Manutenção.
- **Listas de limpeza:** modelos por cômodo, edição, ritmo opcional (dias da semana ou "a cada N dias, da última vez", como ciclo de período), "Começar faxina" com cronômetro (a faxina em andamento fica no aparelho), "Só marcar os itens" sem cronômetro, lista pela metade pagando o feito e os itens que ficaram aparecendo primeiro na próxima vez.
- **Bens e cuidados:** modelos por tipo, cuidado "a cada N dias, da última vez" com a última vez informada opcional (acerta o relógio sem pagar), "Fiz" com quem fez, lugar, valor e nota, histórico, desfazer, arquivar. A média real (com três registros ou mais) é oferecida, nunca aplicada sozinha.
- **O relógio** "último há X dias · próximo por volta do dia Y" é uma peça só, `src/lib/temporal/ultima-vez.ts`, para a Morada e o Espelho.
- **Cartão no Santuário** (próximo cuidado e faxina parada, sem valores nem notas) e cartão em Ciclos para os ciclos da Morada.
- **Recados** (módulo `morada`, ADR-023): atenção para o cuidado que vence em até 7 dias ou passou do ponto (agrupado, com id da ocorrência, texto genérico sem "Nomes nos recados") e convite para a faxina parada há 3 semanas, só de lista já feita alguma vez.
- **Sigilo provisório** da Morada (uma casa); o desenho final é de Fábio.

## O que a fase 2 entrega

- **Ritmo por item** (`ItemDaLista.cadaDias`, 2 a 365 dias, dentro do JSON da lista: sem SQL novo). Na edição, uma linha por item, e "Vidros | 30" dá o ritmo próprio. O prazo conta da última vez em que o item foi marcado, em qualquer faxina da lista; item nunca marcado vence desde o cadastro. Usa o relógio compartilhado `ultima-vez.ts`.
- **Rodízio por limite** e **faxina rápida** em `src/lib/morada/ritmo.ts` (puro): `itensDaFaxina`, `montarRapida`, `repartirMinutos` (maior resto, sem perder nem criar minuto). Na rápida, o item sem ritmo próprio segue o "a cada N dias" da lista ou, sem ele, uma semana.
- **Pontos:** nada muda. O ritmo só diz o que aparece; quem paga é a conta B, como na fase 1. A rápida grava uma faxina por lista (`registrarFaxinaRapida`), e o que a lista já pagou no dia não paga de novo.
- **Tela:** "Tenho 15 minutos" na aba Faxina, com um cronômetro só; a rápida em andamento também fica no aparelho.

## O que a fase 3a entrega

- **Garagem:** aba da Morada com os veículos (carro, moto, bike, patinete), que medem **km** por padrão. Modelos de cuidados por tipo, com tempo e uso (óleo do carro: 365 dias ou 10.000 km; corrente da bike: 60 dias ou 300 km). Qualquer outro bem pode medir **horas** (ou km) se a pessoa quiser.
- **Área:** o cuidado de veículo paga na subárea Veículos › Manutenção; o da casa segue em Casa & Ambiente › Manutenção. Mudar o tipo do bem muda a área dali para frente. A base é a mesma, 5, e nenhuma regra de pontos mudou.
- **Leitura de uso** (`leitura`, uma por dia, a última vale): "Anotar km" no bem, ou o campo de leitura no "Fiz". Leitura não paga nada. O uso por dia vem das últimas 6 leituras (precisa de duas, em dias diferentes, com uso que cresce).
- **Prazo por uso:** o cuidado ganha `cadaUso` e vence **pelo que vier primeiro**, o tempo ou o uso. A contagem parte da leitura da última vez: a do último "Fiz" que a trouxe ou a que a pessoa informou no cuidado (`usoNaUltimaVez`); sem ela, o app pede o km. "Perto" é faltar menos de 10% do intervalo ou ~7 dias pelo ritmo de uso.
- **Relógio, Santuário e recados** usam o mesmo `relogioDoCuidado`, agora com as duas frases e a ocorrência no id do recado (`@uso:<limite>`): "Trocar o óleo · Carro: faltam 300 km".
- **Fica para a 3b:** o vencimento por uso ainda **não** vira encargo na lista do dia (o ciclo segue pelo tempo), porque isso pede um desenho com o motor dos Ciclos; avisa pelo cartão, pelo "Próximo cuidado" e pelos recados.

## O que a fase 5 entrega (reformas; construída, espera o sim do SQL)

Ideia de Matheus de 23/12/2026 (item AJ.6). O nome é "Reforma", para não confundir com Grandes Obras.

- **Aba Reformas:** cada reforma tem nome e, se a pessoa quiser, cômodo, valor previsto, prazo e observações.
- **Etapas** de marcar, na ordem em que entram, com o dia em que ficaram prontas.
- **Orçamentos por serviço:** os do mesmo serviço se comparam, do mais barato ao mais caro, com a diferença. Só um é o escolhido em cada serviço, e o "combinado" soma os escolhidos.
- **Gastos:** usam o `gasto` que a Garagem já tinha, com "Lançar no Cofre" uma vez só. A tela mostra previsto, combinado, gasto e o que resta ou passou.
- **Lista de materiais:** é uma lista de compras das [Listas](ADR-028-Modulo-Listas.md); aqui fica só a ligação.
- **Apagar** tira as etapas, os orçamentos e os gastos daqui. O que foi para o Cofre e a lista de materiais continuam.
- **Nada paga ponto.** Ficam para depois: fotos de antes e depois e etapa que vira encargo.

## O que a fase 4 entrega

Decisões de Matheus em 21/12/2026: a nota fiscal vai para um **espaço privado novo no servidor** (mesmo padrão da Enfermaria e do Liceu); a garantia **avisa com um recado 30 dias antes** de acabar; **todos os bens** ganham a ficha.

- **Ficha do bem** (`ficha` dentro do próprio `bem`, em `home_items.data`, sem tipo novo no servidor): dia da compra, valor pago (centavos), loja, garantia até, link do manual e até 3 arquivos de nota fiscal. Tudo opcional. **Não paga ponto**, não vira gasto do veículo, não vai ao Cofre e não entra no custo (o valor pago é só informação).
- **Garantia:** é uma data no bem, não um encargo (concluir uma garantia não faria sentido nem pagaria nada). Em até 30 dias do fim (hoje incluído) vira o recado "A garantia de X acaba em N dias", agrupado quando são várias e com texto genérico sem "Nomes nos recados". Vencida ou arquivada, o recado some e o cartão mostra "Garantia venceu em…".
- **Manual por link:** só `http` ou `https` com endereço completo, até 300 caracteres; sem esquema, vira `https`. O app não abre nem lê o endereço, a pessoa é que clica (abre em outra aba, sem repassar a origem).
- **Nota fiscal** (`lib/morada/arquivos.ts`, balde privado `morada`, migração `arquivos_da_morada`): foto reduzida (o redesenho tira o local) ou PDF de até 5 MB, na pasta da própria conta, com nome sorteado. O bem guarda só `morada:<conta>/<id>.jpg|pdf`. **A cópia de segurança e a exportação não levam os arquivos.** Tirar o arquivo ou o bem apaga do servidor; excluir a conta apaga a pasta inteira antes. Sem conta conectada, a ficha funciona e só o anexo pede para entrar.
- Nenhuma regra de pontos nova.

## O que a fase 3b entrega

Decisões de Matheus em 21/12/2026: a bike é escolhida na Morada, os documentos são encargos com renovação, o custo vem dos valores da Morada com "Lançar no Cofre", e o uso perto do limite entra na Lista Diária.

- **Km da bike vindo do Treinos** (`lib/morada/pedaladas.ts`): só entra pedalada **ao ar livre**, de sessão concluída, com a distância informada nas séries feitas; bicicleta ergométrica e spinning ficam de fora. Com **uma bike**, os km depois do cadastro entram sozinhos; com **mais de uma**, a Garagem mostra "Pedaladas sem bike" e a pessoa escolhe (`RegistroDePedalada`, `home_records`). O Treinos continua pagando a pedalada; a Morada só lê, e o Treinos não muda.
- **Uso atual da bike** = a última leitura mais os km das pedaladas depois dela. Sem nenhuma leitura, o hodômetro da bike começa em zero no cadastro (o cuidado conta desde então). O ritmo de uso da bike vem dos km dos últimos 60 dias.
- **Lista Diária:** o ciclo do cuidado ganha `recurrenceConfig.dueBy`, o dia em que a Morada reparou que o uso chegou perto do limite (faltam menos de 10% do intervalo, ou cerca de 7 dias pelo ritmo) ou passou dele. O motor dos Ciclos (`afterHabitStatus`) usa `dueBy` só para trazer o dia para perto e só depois da última vez; passou a conclusão, volta o prazo de N dias. Fazer o cuidado com a leitura zera a contagem. "Fiz" sem leitura **não** reabre o ciclo por uso, porque o uso não foi zerado. O acerto roda ao abrir a Morada e o Santuário e não paga nada.
- **Documentos** (`documento` em `home_items`): IPVA, licenciamento, seguro e financiamento (sugestões por tipo). Cada um cria um **encargo** na área Veículos › Documentos, que paga como qualquer encargo (já aprovado). Pago, a Garagem oferece "Renovar" (sugere um ano depois) e "Registrar o valor" (um gasto). Tirar o bem leva os documentos e o encargo aberto; o encargo já pago e seus pontos ficam.
- **Custo** (`lib/morada/custo.ts`): soma o valor dos cuidados feitos por profissional e dos **gastos** (`gasto` em `home_records`), por mês e por km (da primeira à última leitura, ou os km do Treinos na bike sem leitura). Não paga pontos. **"Lançar no Cofre"** cria a saída no Cofre, marcada no gasto (`noCofre`) para não repetir; o Cofre não ganha campo novo.
- **Recados:** documento aberto que vence em até 7 dias (ou venceu) avisa, agrupado e com texto genérico sem "Nomes nos recados"; o aviso por km da bike usa as pedaladas do Treinos.
- Nenhuma regra de pontos nova.

## Fases

0. **Decisões** — tomadas por Matheus em 21/12/2026, salvo a área de Veículos e o nome Estábulo (fase 3).
1. **Base (construída; publica depois do sim do SQL)** — listas de limpeza com cronômetro e a conta B, modelos por cômodo, bens com cuidados por tempo e histórico, cartão no Santuário.
2. **Faxina por cômodo (construída)** — ritmo por item, rodízio por limite, faxina rápida de 15 minutos.
3. **Garagem e uso** — **3a (publicada):** área Veículos, Garagem, leituras e prazo por km ou horas. **3b (construída):** km vindos do Treinos, documentos (IPVA, seguro) como encargos, custo com "Lançar no Cofre" e o vencimento por uso na lista do dia.
4. **Inventário (construída; publica depois do sim do SQL do balde)** — ficha do bem: nota fiscal no espaço privado, garantia com recado 30 dias antes, manual por link, compra, valor e loja.
5. **Reformas (construída; publica depois do sim do SQL)** — etapas, orçamentos comparados, gastos com o Cofre e lista de materiais.

## Decisões em aberto (Matheus)

Decididos em 21/12/2026: as regras das listas, a base 5 dos cuidados, a fase 1 e a fase 2 (decisões 5 a 8), o nome Garagem e a área própria de Veículos (decisão 9). Falta:

1. **Cronômetro sem item pago:** confirmar a leitura do código descrita em "Pontuação" (a parte do tempo só vale com ao menos um item pago).
2. **SQL das reformas** (`20270110120000_sync_reforma.sql`): só soma `reforma`, `etapa` e `orcamento` aos tipos aceitos em `home_items`. **Precisa ir ao servidor antes de publicar**, porque ele recusa tipo que não conhece.

## Fora do escopo

- Estoque de produtos de limpeza e lista de compras (talvez com o Espelho, fase 3 dele).
- Pets: seres sob cuidado pedem desenho próprio, no [ADR-030](ADR-030-Modulo-Bestiario.md) (Bestiário, rascunho).
- Rega e cuidado das plantas: são do [ADR-029](ADR-029-Modulo-Jardim.md) (Jardim). "Planta" deixou de ser tipo de bem, e as que estavam aqui passam para lá.
- Contas da casa (luz, água, aluguel): já são do Cofre.
- IA: funcionalidade futura do app todo.
