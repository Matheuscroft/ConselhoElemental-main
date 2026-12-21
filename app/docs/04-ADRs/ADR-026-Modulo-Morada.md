---
title: "ADR-026: Módulo Morada (casa, bens e veículos)"
date: "2026-12-20"
status: "Rascunho — Matheus aprovou em 20/12/2026 as listas de limpeza com a conta B (itens + tempo) e a criação de Veículos, e em 21/12/2026 o nome Morada. Área de Veículos, regras das listas, pontos dos cuidados e fase 1 a decidir. Sem SQL"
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

## Princípios

1. **Do objeto, não da tarefa.** O módulo organiza os cuidados por bem e por cômodo. A tarefa continua sendo um ciclo ou encargo do motor que já existe.
2. **O histórico é o ganho.** "Última troca de óleo em 12/08, com 41.200 km, R$ 280, na oficina X" vale mais que o lembrete.
3. **Convite, nunca cobrança.** Cuidado atrasado não tira ponto; aparece primeiro e só.
4. **Pagar num lugar só.** Andar de bike é exercício e paga no Treinos. Cuidar da bike paga aqui. Dinheiro fica no Cofre.
5. **Pouco cadastro.** Modelos prontos de bens e de listas; a pessoa só ajusta.

## Desenho

### 1. Bens e cuidados

- **Bem:** algo que a pessoa tem e cuida. Tipos com modelos: eletrodoméstico, ar-condicionado, caixa d'água, filtro, planta, casa (o imóvel) e veículo. Campos: nome, tipo, cômodo (opcional), marca e modelo (opcionais), nota.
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
- **Cada lista tem** cômodo (opcional), subárea (Limpeza por padrão; pode ser Organização ou Jardinagem) e esforço (o modelo sugere; vale dali para frente, como no Ofício).
- **Ritmo opcional:** "todo sábado" ou "a cada 7 dias, da última vez". Com ritmo, a lista aparece na Lista Diária como os ciclos de período; sem ritmo, é usada quando a pessoa quiser.
- **"Começar faxina"** abre a lista com o cronômetro correndo. A pessoa marca os itens e encerra. Sem cronômetro, dá para só marcar os itens.
- **Lista pela metade** paga o que foi feito. Os itens que ficaram aparecem primeiro na próxima vez.
- **Faxina rápida (fase 2):** "tenho 15 minutos" monta uma lista com os itens mais atrasados de todos os cômodos.

### 5. Faxina por cômodo, em rodízio (fase 2)

- Cada item de lista pode ter seu próprio ritmo dentro do cômodo: banheiro toda semana, vidros todo mês, atrás da geladeira a cada 6 meses.
- O rodízio espalha os itens longos pelas semanas para não acumular tudo num dia. Reaproveita o rodízio dos ciclos (`HabitRotation`).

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

- **Proposta (a aprovar):**
  - **uma conclusão por dia por lista**, com a régua aplicada uma vez sobre os minutos do dia, como no Ateliê; cada item paga no máximo uma vez por dia;
  - **trava contra lista inflada:** os itens pagam no máximo 1 a cada 2 minutos cronometrados (sem cronômetro, a trava não se aplica, e a parte do tempo já é zero);
  - **teto:** o teto por esforço do capítulo 02 §2.4 sobre o total, ou sem teto. Nos exemplos acima nenhum bate no teto (esforço 2 = 25, 3 = 50, 4 = 100);
  - **área:** 100% na subárea da lista (Casa & Ambiente › Limpeza por padrão);
  - a Prana não muda e a Faísca de Fogo paga normal, como nos outros módulos;
  - o cálculo fica numa função própria (`lib/morada/pontos.ts`), fora de `calculateTaskScore`, como no Ofício.

### Cuidados dos bens (proposta)

| O quê | Como entra | Valor |
|---|---|---|
| Cuidado feito pela pessoa | Ciclo "a cada N, da última vez" | Base 5, como um ciclo comum e as contas do Cofre |
| Cuidado feito por profissional | O mesmo ciclo, marcado "profissional" | Base 5 |
| Documento ou prazo (IPVA, seguro) | Encargo com data | Como qualquer encargo |
| Leitura de hodômetro, cadastro de bem, custo | — | Não pagam |

Cuidado "da última vez" fica fora da Harmonia do dia (regra do ADR-009).

## Sem pagar duas vezes (proposta)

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

## Dados (proposta, sem SQL)

| Coleção | O que guarda |
|---|---|
| `morada_bens` | Bem: tipo, nome, cômodo, marca, modelo, nota, arquivado |
| `morada_leituras` | Leitura de uso: bem, data, valor (km ou horas) |
| `morada_cuidados` | Cuidado: bem, título, intervalo em dias e/ou em uso, `actionId` do ciclo |
| `morada_historico` | Conclusão de cuidado: data, quem fez, valor, leitura, nota |
| `morada_listas` | Lista: título, cômodo, subárea, esforço, itens (título, ordem, ritmo próprio na fase 2) |
| `morada_faxinas` | Sessão: lista, data, minutos, itens marcados |

A sincronização segue o padrão por registro (ADR-005). O SQL é mostrado a Matheus antes de qualquer migração.

## Fases

0. **Decisões** — área de Veículos, a proposta de pontuação das listas (uma por dia, trava, teto), pontos dos cuidados, tamanho da fase 1.
1. **Base** — listas de limpeza com cronômetro e a conta B, modelos por cômodo, bens com cuidados por tempo e histórico, cartão no Santuário.
2. **Faxina por cômodo** — ritmo por item, rodízio, faxina rápida de 15 minutos.
3. **Estábulo e uso** — subárea Veículos, prazo por km e horas, leituras, km vindos do Treinos, documentos e custo com o Cofre.
4. **Inventário** — foto da nota fiscal, garantia com data, manual por link.

## Decisões em aberto (Matheus)

1. **Nome da seção dos veículos:** Estábulo (sugestão). O módulo já se chama Morada (decisão 4).
2. **Área de Veículos:** subárea Terra › Logística › Veículos (leitura deste ADR) ou área própria.
3. **Listas:** uma conclusão por dia por lista, a trava de 1 item a cada 2 minutos e o teto por esforço.
4. **Cuidados:** base 5, igual para "eu" e "profissional".
5. **Fase 1:** listas e bens juntos, ou só as listas primeiro.

## Fora do escopo

- Estoque de produtos de limpeza e lista de compras (talvez com o Espelho, fase 3 dele).
- Pets: seres sob cuidado pedem desenho próprio.
- Contas da casa (luz, água, aluguel): já são do Cofre.
- IA: funcionalidade futura do app todo.
