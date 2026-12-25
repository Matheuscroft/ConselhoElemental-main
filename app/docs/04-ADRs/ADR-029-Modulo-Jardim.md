---
title: "ADR-029: Módulo Jardim (plantas)"
date: "2026-12-23"
status: "Rascunho — Matheus aprovou em 23/12/2026 o módulo próprio em Terra e a pontuação em três níveis de trabalho. O desenho do resto é proposta. Fases 1 e 2 e as ligações com Listas e Caldeirão construídas em 23/12/2026 (planta só no Jardim, decisão de Matheus no mesmo dia); os dois SQL (20270104120000_sync_jardim.sql e 20270104130000_fotos_das_plantas.sql) foram aprovados por Matheus e aplicados no servidor em 23/12/2026"
---

# ADR-029: Módulo Jardim (plantas)

## Contexto

Matheus quer cuidar das plantas pelo app: cada uma tem cuidados próprios e uma frequência de rega diferente.

O que já existe:

- a subárea **Terra › Casa & Ambiente › Jardinagem** (`sub-casa-jardinagem`);
- o tipo de bem **planta** na Morada ([ADR-026](ADR-026-Modulo-Morada.md)), com um cuidado sugerido só, "Adubar" a cada 60 dias;
- o relógio "da última vez" (`src/lib/temporal/ultima-vez.ts`), que conta N dias da última conclusão e calcula a média real;
- "Cuidar das plantas" como item da faxina da varanda.

O que falta é a **rega**: um gesto de quase todo dia, com muitas plantas, cada uma no seu ritmo, e que depende de olhar a terra. Como cuidado da Morada, seriam 15 ciclos e 15 lembretes.

**XP e pontuação só mudam com aprovação de Matheus.**

## Decisões de Matheus (23/12/2026)

1. **Módulo próprio**, fora da Morada, em Terra. A Garagem continua na Morada: carro e geladeira pedem manutenção de vez em quando; planta pede visita frequente.
2. **Paga por quantidade:** quem tem muitas plantas tem mais trabalho e recebe por isso.
3. **Três níveis de trabalho**, com base 5: trocar de vaso ou tratar praga dá mais trabalho do que regar, e vale mais (seção "Pontuação").

## Princípios

1. **A pergunta é "quem precisa de água hoje?".** A tela abre respondendo isso.
2. **Ver a terra, não só regar.** O prazo é um convite para olhar. Planta também morre de água demais.
3. **Convite, nunca cobrança.** Rega atrasada aparece primeiro e só. Planta que morreu é guardada, sem bronca.
4. **Pouco cadastro.** Nome e ritmo de rega bastam.
5. **O app não é botânico.** Os ritmos sugeridos são ponto de partida, a pessoa troca, e nada é diagnosticado.

## Desenho

### Planta

| Campo | Detalhe |
|---|---|
| Nome | Obrigatório: "Jiboia da sala" |
| Tipo | Opcional, só para sugerir o ritmo: folhagem, suculenta ou cacto, erva e tempero, flor, horta, árvore ou frutífera, outra |
| Lugar | Opcional; oferece os cômodos que a pessoa já usa na Morada |
| Luz | Opcional: sol direto, meia-sombra, sombra |
| Para lembrar | Linhas curtas: "não molhar as folhas" |
| Situação | *Presente* ou *guardada* (morreu, foi doada). A guardada mantém o histórico e sai da rega e dos avisos |

### Rega

- **Ritmo:** "a cada N dias, da última vez". Pode ter um segundo ritmo para os **meses frios**, que a pessoa escolhe quais são; o app não pergunta onde ela mora.
- **Rega do dia:** uma lista só, com as plantas que vencem hoje ou já passaram, por lugar. Cada uma tem duas respostas:
  - **Reguei:** o relógio recomeça.
  - **Ainda úmida:** a planta volta em 2 dias (dá para trocar). Não conta como rega.
- "Reguei todas" marca as que faltam. Uma planta fora da lista pode ser regada pela página dela.
- **Ritmo real:** com três regas ou mais, o app mostra a média e oferece usá-la ("Você rega a jiboia a cada 9 dias. Usar 9?"). Nunca troca sozinho.

### Outros cuidados

Adubar, podar, trocar de vaso, limpar as folhas, girar o vaso e tratar pragas. A pessoa também pode criar um cuidado e escolher o nível dele (leve, por padrão). Cada um é opcional e segue "a cada N dias, da última vez", como os cuidados da Morada.

### Diário (fase 2)

Fotos com data, comparação de antes e depois, e marcos curtos: folha nova, floração, muda, colheita. Fotos num espaço privado da conta, como as da Morada e da Boca.

- Fica numa folha aberta pelo cartão da planta, que só diz quantas anotações há. Uma anotação tem dia e ao menos um marco, uma nota ou uma foto.
- A câmera começa pela de trás e mostra a última foto por cima, para repetir a posição. Com duas fotos há a cortina; com três ou mais, escolher quais comparar e ver o tempo passar.
- A foto não troca: apaga-se a anotação, e o arquivo sai junto. Tirar a planta leva o diário e as fotos dela. A cópia de segurança e a exportação não levam as fotos.
- Sem conta, dá para anotar, mas não guardar foto.

### Onde aparece

- **Página `/jardim`:** a rega do dia, as plantas por lugar e os próximos cuidados. Entrada no menu, em Terra, e pela subárea Jardinagem.
- **Santuário:** um cartão, como o dos outros módulos: fica no painel, diz quem pede algo hoje ou "Tudo cuidado hoje", e a pessoa pode tirá-lo.
- **Ciclos e Temporal:** uma linha em "Desta semana", que abre o Jardim. Fica ali enquanto faltar alguma planta no dia; marcar e desfazer é no Jardim.
- **Recados ([ADR-023](ADR-023-Recados-do-Santuario.md)):** um recado só, agrupado: "3 plantas para olhar hoje".
- A peça viva e o visual ficam com Fábio.

## Pontuação

### Aprovado em 23/12/2026

| Nível | Cuidados | Pontos | Teto por dia, por tipo de cuidado |
|---|---|---|---:|
| **Leve** | Regar, adubar, girar o vaso | 5 a cada 5 plantas | 50 |
| **Médio** | Tratar pragas, podar, limpar as folhas | 5 a cada 2 plantas | 50 |
| **Pesado** | Trocar de vaso | 10 por planta | 100 |

```text
leve   = mínimo(50,  5 × arredondar para cima(plantas ÷ 5))
médio  = mínimo(50,  5 × arredondar para cima(plantas ÷ 2))
pesado = mínimo(100, 10 × plantas)
```

| Plantas no dia | Leve | Médio | Pesado |
|---:|---:|---:|---:|
| 1 | 5 | 5 | 10 |
| 4 | 5 | 10 | 40 |
| 10 | 10 | 25 | 100 |

- **Cada tipo de cuidado conta separado.** Regar 10 plantas e podar 4 no mesmo dia dá 10 + 10 = 20.
- **Cada planta conta uma vez por dia** em cada tipo de cuidado.
- **Cuidado criado pela pessoa:** ela escolhe o nível; o padrão é leve.
- **Regar ou adubar antes do prazo** recomeça o relógio, mas não soma, para não premiar excesso. Os outros cuidados contam no dia em que forem feitos, porque dependem da necessidade.
- **"Ainda úmida"** não conta como regada.
- **Tetos próprios.** Os valores são os dos esforços 3 e 4 do [capítulo 02](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md) (§2.4), mas o cálculo fica numa função à parte, como o da faxina. O capítulo 02 registra a exceção.

### Como fica no app (leitura do rascunho)

- **A primeira adubação** depois do cadastro soma, porque não há nenhuma anterior. Planta regada enquanto esperava por estar úmida também soma, porque o prazo já tinha vencido.
- **O que valia no dia fica gravado no registro** (antes do prazo, tipo e nível), para mudar o ritmo ou o nível depois não mexer nos pontos já ganhos.
- **Girar o vaso antes do prazo** também conta no dia em que for feito: só a rega e o adubo têm risco de excesso.
- **Onde paga:** Casa & Ambiente › Jardinagem.
- **Harmonia e marcos:** fora dos dois, como todo ciclo "da última vez" ([ADR-009](ADR-009-Tarefas-de-Periodo.md) §8).
- **Não pagam:** cadastrar planta, foto, marco do diário e nota.
- **Prana:** nada.

Vale a regra geral do app: apagar uma planta não tira pontos; só desmarcar o que foi feito tira.

## Sem pagar duas vezes

- **Faxina:** o modelo da varanda não sugere mais "Cuidar das plantas", e lista nova não paga em Jardinagem. As listas que já têm o item, ou que já pagam lá, ficam como estão. Marcar um item não rega nada no Jardim, e regar não marca o item.
- **Trabalho:** jardinagem como profissão paga só no Ofício.
- **Compras:** adubo, vaso e terra vão para Listas, que só paga o encargo da compra.

## As plantas que já estão na Morada

- Passam para o Jardim com nome, cômodo, nota, cuidados, histórico e última vez. "Planta" sai dos tipos de bem.
- As conclusões e os pontos já ganhos ficam como estão, no ciclo antigo, que sai da rotina. No Jardim elas viram histórico marcado (`daMorada`), que não soma; desfazer uma delas tira os pontos do ciclo antigo. O que for feito dali para frente paga em Jardinagem.
- A Morada não tinha rega: a planta chega com 7 dias, para a pessoa ajustar. Cuidado com nome do catálogo vira o do catálogo; os outros, um cuidado próprio leve.
- Os campos que o Jardim não usa (marca, modelo, ficha de compra e nota fiscal) não se perdem: a passagem guarda os dados e mostra os que existirem.
- A passagem precisa dar o mesmo resultado em dois aparelhos, sem duplicar: o id da planta é o id do bem. Acontece ao abrir o app (`src/lib/jardim/da-morada.ts`).

## Dados

Duas listas no app (`jardimItens` e `jardimRegistros`), sincronizadas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), com duas tabelas novas. O nome Jardim não entra nelas.

| Tabela | `kind` | O que guarda |
|---|---|---|
| `plant_items` | `planta` | nome, tipo, lugar, luz, para lembrar, ritmos de rega, situação |
| | `cuidado` | planta, título, nível de trabalho, intervalo, última vez informada |
| `plant_records` | `rega` | planta, dia, resposta (`regada` ou `umida`), voltar em |
| | `feito` | cuidado, planta, dia, tipo, título e nível do dia, nota |
| | `diario` | planta, dia, marco, nota, foto, se a colheita já foi para "Em casa" (fase 2) |

- **Um ciclo só**, `jardim-cuidados`, para a rega e os outros cuidados: guarda uma conclusão por dia, **calculada** a partir dos registros, como a faxina da Morada (`src/stores/app/jardim.ts`, regra `jardim-v1`). A agenda dele é "da última vez", com o dia da primeira planta que pedir algo, refeita a cada mudança; sem planta presente, fica encerrado. Marcar o ciclo não paga: quem diz é o Jardim.
- **Tirar uma planta ou um cuidado mantém os registros**, que são o que sustenta os pontos já ganhos. "Apagar tudo do Jardim" leva tudo e guarda os pontos no personagem; recomeçar no mesmo dia não paga o dia outra vez.
- **"Ainda úmida"** é um registro à parte, com o dia de voltar: tira a planta da lista sem recomeçar o relógio (`src/lib/jardim/rega.ts`).
- **SQL:** `supabase/migrations/20270104120000_sync_jardim.sql` (as duas tabelas) e `20270104130000_fotos_das_plantas.sql` (o espaço privado `plantas`, só para a pasta da própria conta), testados só num banco local (`tests/jardim/`). Aprovados por Matheus e aplicados no servidor em 23/12/2026.

## Fases

1. **Base:** plantas, rega do dia, "ainda úmida", outros cuidados, passagem das plantas da Morada, cartão no Santuário, linha em Ciclos, recado, sincronização, cópia de segurança e apagar tudo.
2. **Diário:** fotos, antes e depois, marcos.
3. **Ligações:** pedir adubo e terra em Listas, horta com colheita no Caldeirão, e o aviso de planta tóxica para quem tem bicho no [Bestiário](ADR-030-Modulo-Bestiario.md) (pede uma lista com fonte confiável).
   - **Listas:** a pessoa escreve o que falta ("Falta comprar algo?"), como na Faxina; entra no mercado com o selo "Do Jardim".
   - **Caldeirão:** o marco Colheita oferece guardar em "Em casa" ([ADR-011](ADR-011-Modulo-Alimentacao.md)), uma vez por anotação. Quem dá o prazo é a pessoa.
   - **Planta tóxica** (Matheus aprovou o desenho em 23/12/2026): lista curta em `src/lib/jardim/toxicas.ts`, com palavras nossas.
     - **Fontes:** [Siroka, 2023](https://doi.org/10.3390/toxins15050346), [Nagy e outros, 2023](https://doi.org/10.3390/toxins15070442) e [Cortinovis e Caloni, 2016](https://doi.org/10.3389/fvets.2016.00026), todas CC BY 4.0 e citadas no aviso. A lista da ASPCA não pode ser copiada sem autorização.
     - **Níveis:** *perigo grave* quando o esperado é dano ao coração, rins, fígado, sangue ou nervos; *faz mal* quando é irritação ou mal-estar. Na dúvida entre as fontes, vale a mais séria.
     - **Quem confirma é a pessoa:** o nome escrito só sugere. A resposta fica em `especie`, na própria planta (sem SQL).
     - **O app nunca diz que uma planta é segura.** Fora da lista, ou para um bicho de que a fonte não fala, ele diz que não tem informação.
     - Só aparece para quem tem bicho presente no [Bestiário](ADR-030-Modulo-Bestiario.md), que mostra o atalho na aba Bichos. Não mexe em pontos.
     - **Fora da lista por falta de fonte aberta:** zamioculca (só um caso em gato, sem descrição), hortênsia e samambaia. A mamona entrou depois, com Domina e outros (2024) e Pohanka (2026). As cítricas são citadas só por alergia de contato e ficaram de fora para não banalizar o aviso.
     - **Falta:** um veterinário ler a lista.
4. **Horta** (pedida por Matheus em 24/12/2026): a aba Horta, com os canteiros, a fase de cada um e quanto rendeu no ano.
   - **O canteiro é uma planta** com `plantio` (cultura, pés, plantado em, colher em). Conta como uma planta só na rega, tenha 3 ou 200 pés: **nada muda nos pontos**, e plantar, marcar fase e colher não pagam.
   - **As fases são da pessoa:** Brotou, Floriu e No ponto são marcos do diário (`broto`, `flor`, `ponto`), e nenhuma é obrigatória. Trocar no mesmo dia corrige a marcação.
   - **A previsão de colheita também é da pessoa.** O app não diz quando plantar nem quanto demora. O calendário de plantio por região espera uma fonte confiável.
   - **Colheita:** quantidade e unidade ficam na anotação do diário, com a cultura do dia. A soma do ano separa as unidades: maço não vira quilo. Com um prazo, a mesma colheita já vai para "Em casa", no Caldeirão.
   - **Encerrar ou plantar de novo** guarda o plantio em `plantiosAntigos`. O canteiro vazio descansa: não pede água nem cuidado.
   - **Dados:** campos opcionais nos registros que já existem, sem SQL. Contas em `src/lib/jardim/horta.ts`, testes em `tests/jardim/horta*.test.mjs`.

## Fora do escopo

Identificar planta por foto e sugestão por IA (funcionalidade futura do app todo), previsão do tempo, sensor de umidade e diagnóstico de praga ou doença.
