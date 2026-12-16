---
title: "ADR-016: Módulo Finanças, o Cofre"
date: "2026-12-16"
status: "Aceito — fase 1 implementada e publicada em 16/12/2026, com o SQL aplicado; fase 2 feita e publicada em 16/12/2026; fase 3 não começou"
---

# ADR-016: Módulo Finanças, o Cofre

## Contexto

Matheus quer um módulo que ajude a pessoa a gerenciar seus recursos: dívidas, assinaturas e contas. Não precisa ter tudo o que um aplicativo de finanças tem. Ele também perguntou se dá para buscar os dados nos aplicativos de banco pelo Open Finance.

A área já existe: **Finanças** (`area-financas`, Terra), com as subáreas Orçamento, Controle de gastos, Investimentos, Reserva de emergência, Aposentadoria, Renda extra e Impostos. Hoje "Pagar a internet" e "Renovar a PSN" já podem ser ciclos de período ([ADR-009](ADR-009-Tarefas-de-Periodo.md)), mas sem valor, sem total do mês e sem dívida.

A ideia é cuidar dos **compromissos**: o que já está combinado e vai sair. São poucos itens, mudam pouco e dão a resposta que mais ajuda: quanto sobra de verdade. Ao redor deles há um **saldo**, com o que entra e o que sai. Anotar cada compra do dia é possível, mas o módulo funciona sem isso.

## Open Finance (pesquisado em 16/12/2026)

- **Acesso direto:** só instituições autorizadas pelo Banco Central participam. Um app como o nosso depende de um agregador.
- **Pluggy, para os usuários de um app:** [a partir de R$ 2.500 por mês](https://www.pluggy.ai/precos), com até 500 conexões ativas, teste de 15 dias e ambiente de testes gratuito.
- **Meu Pluggy, para uso pessoal:** [gratuito](https://www.pluggy.ai/meu-pluggy), com até 5 conexões de contas do mesmo titular e atualização a cada 24 horas. Não permite uso comercial nem uso dentro de um produto para outras pessoas. Se Matheus e Fábio podem usar, cada um com a própria conta, é pergunta para a Pluggy.
- **Belvo:** R$ 1.500 por mês, só para alguns setores, [segundo o blog da Securo](https://blog.usesecuro.com/alternativas-ao-pluggy-conectar-bancos), que é de outra empresa. Não conferido com a Belvo.

**Proposta:** as fases 1 e 2 não dependem de banco. O banco conectado é a fase 3, e para todos os usuários só se houver receita que pague o agregador.

## Decisões de Matheus (16/12/2026)

1. O módulo se chama **Cofre** (rota `/cofre`).
2. **Entradas de dinheiro:** a pessoa cadastra o salário com valor e dia, e edita quando vier diferente.
3. **Pagar a conta pelo ciclo debita do saldo**, com o valor editável.
4. **5 pontos por conta paga**, os de um ciclo comum.
5. **Revisão do Cofre:** sim.

Ele também perguntou como ficam as entradas e saídas avulsas e se a Revisão daria Ar. As propostas estão em "Saldo, entradas e saídas" e em "Pontuação".

Na mesma data ele aprovou a divisão da Revisão (70% Terra, 30% Ar) e a aplicação do SQL (seção "Dados").

## Desenho da fase 1

### Saldo, entradas e saídas

A pessoa informa quanto tem hoje, e o Cofre acompanha dali em diante:

**saldo = último saldo informado + entradas − saídas**

É **um saldo só**, a soma do que ela tem para usar. Informar é opcional: sem ele, o módulo mostra as entradas e as contas, sem saldo.

| O que acontece | Como entra no Cofre | Trabalho da pessoa |
|---|---|---|
| Salário e outras rendas que se repetem | Cadastro com valor e dia. No dia, soma sozinho | Só editar se vier diferente |
| Pix recebido, venda, reembolso | Botão **Entrou**: valor, dia e descrição opcional | Anotar, se quiser |
| Conta paga | "Paguei", no Cofre ou no ciclo. Debita o valor | Um toque; editar se vier diferente |
| Assinatura ou débito automático | Debita sozinho no dia | Nada |
| Pix enviado, compra à vista | Botão **Saiu**: valor, dia e descrição opcional | Anotar, se quiser |
| Compra no cartão | Não debita na hora. Debita quando a fatura é paga | Nada |

- **Acertar saldo.** A pessoa digita quanto tem de verdade no banco. O Cofre passa a usar esse número e mostra a diferença como "não anotado". Assim ninguém precisa registrar cada cafezinho: um acerto por semana basta.
- **O que entra ou sai sozinho** é suposição. Cada um pode ser editado ou marcado como "não aconteceu" (o salário atrasou, a cobrança falhou).
- **Passar dinheiro entre contas da própria pessoa** não se registra, porque o saldo é um só.
- **Um lançamento com data anterior ao último saldo informado** fica no histórico e não muda o saldo, que já o incluía.

### Assinaturas

- **Campos:** nome, valor, repetição (semanal, mensal, trimestral, semestral ou anual), próxima cobrança, categoria e onde é cobrada.
- **Teste grátis:** com a data em que acaba. O aviso aparece 3 dias antes.
- **Renovação anual:** o aviso aparece 15 dias antes, com tempo para cancelar.
- **Totais:** por mês e por ano. A anual entra no total mensal dividida por 12, marcada como média.
- **Estados:** ativa, pausada e cancelada. A cancelada sai dos totais e fica no histórico.
- **Mudança de preço:** o valor novo vale dali para a frente, e o antigo fica guardado.

### Contas fixas

- Aluguel, luz, internet, fatura do cartão, IPTU. O valor pode ser **fixo** ou **estimado** (a luz muda todo mês).
- **"Paguei"** usa o dia de hoje e o valor previsto, e debita do saldo. Dá para editar o valor e o dia, e para desfazer.
- Dia 29, 30 ou 31 em mês mais curto vira o último dia do mês.
- Conta atrasada continua na lista, sem punição.

### Dívidas

Dois tipos:

- **Parcelada:** valor da parcela, quantas faltam e quando vence. Os juros são opcionais.
- **De saldo:** saldo de hoje, juros ao mês e quanto a pessoa paga por mês. Juros zero serve para dívida com alguém da família.

Cada dívida mostra quanto falta, o mês previsto para quitar e os juros até lá. Se o pagamento não cobre os juros do mês, a tela diz isso e não mostra data. Pagar a parcela debita do saldo do Cofre e diminui a dívida.

**Simulador:** "E se eu pagar R$ X a mais por mês?" compara duas ordens. A parcela de uma dívida quitada passa para a próxima.

- **Maior juro primeiro:** paga menos juros no total.
- **Menor saldo primeiro:** quita a primeira dívida mais cedo.

Exemplo calculado, com R$ 200 a mais por mês, que também serve de teste:

| Dívida | Saldo | Juros ao mês | Pagamento |
|---|---|---|---|
| Cartão | R$ 3.000 | 12% | R$ 450 |
| Empréstimo | R$ 8.000 | 3% | R$ 400 |
| Loja | R$ 900 | 5% | R$ 150 |

| Ordem | Tudo quitado em | Juros | Primeira quitada |
|---|---|---|---|
| Sem pagar a mais | 19 meses | R$ 6.421,83 | 8º mês |
| Maior juro primeiro | 14 meses | R$ 4.191,95 | 8º mês |
| Menor saldo primeiro | 14 meses | R$ 4.467,42 | 3º mês |

O app mostra as duas e não escolhe pela pessoa. É uma **estimativa**: não inclui multa, IOF, tarifas nem limites legais de juros, e a tela avisa. Quem vale é o contrato.

### Visão do mês

**Saldo de hoje + ainda entra − ainda sai = sobra no fim do mês.**

- **Ainda entra:** as rendas cadastradas com dia até o fim do mês.
- **Ainda sai:** contas, assinaturas e parcelas que vencem no mês e não foram pagas. Uma cobrança anual aparece inteira no mês em que vence.
- **O que já passou:** quanto entrou e quanto saiu no mês.
- **Próximos 7 dias:** o que vence, mesmo que já seja no mês seguinte.

**Sem contar duas vezes.** Uma assinatura ou compra parcelada cobrada no cartão já está dentro da fatura. Em "onde é cobrada", a pessoa pode escolher uma fatura cadastrada em contas fixas. Nesse caso o item aparece dentro da fatura, não soma de novo no mês e não debita do saldo por conta própria.

### Onde aparece

- **Página do módulo:** a visão do mês no topo, com Entrou, Saiu e Acertar saldo; depois Contas, Assinaturas, Dívidas e Entradas.
- **Santuário:** um cartão com o que vence nos próximos dias. Por padrão, sem valores.
- **Ciclos:** as contas que a pessoa escolher colocar lá.
- **Mais:** uma entrada em Domínios, como os outros módulos.

### Ligação com os Ciclos

- Cada conta **semanal, mensal ou anual** pode ganhar um ciclo de período, por escolha da pessoa. Marcar num lugar marca no outro.
- **Concluir o ciclo debita o valor do saldo.** O aviso mostra "Internet paga · R$ 99,90 · Editar". Desmarcar devolve o valor.
- Numa conta de valor **estimado**, como a luz, o ciclo pergunta o valor antes, já preenchido com o previsto.
- Trimestral e semestral ficam só no módulo: o ciclo de período não tem essas repetições.
- Quem já tem o ciclo "Pagar a internet" pode **ligar a conta a ele**, sem criar outro.
- Assinatura cobrada sozinha não vira ciclo, porque não há o que fazer.
- **Conta paga antes do mês** (resolvido): a janela do ciclo de período não passa de um mês para o outro. Por isso a conclusão do ciclo de uma conta leva o vencimento que pagou (`contaPeriodo`) e conta nesse período, seja qual for o dia em que foi feita. O id dela é `<id do ciclo>:<período>`, então um vencimento não pontua duas vezes. Conclusões sem esse carimbo, como as dos outros ciclos, continuam contando pela data.
- **Conta colocada nos Ciclos depois de paga no mês:** o ciclo aparece em aberto. Marcá-lo paga os 5 pontos e não debita de novo. O ponto não é dado sozinho.

## Pontuação

**Nenhum ponto depende de dinheiro.** Valor, saldo, sobra, economia e dívida quitada não pagam XP nem mexem em Prana. Se pagassem, o app premiaria quem ganha mais, e os números são digitados pela própria pessoa.

- **Conta paga** (aprovado por Matheus, 16/12/2026): 5 pontos, os de um ciclo comum, em Terra (Finanças › Controle de gastos), e só se a conta estiver nos Ciclos. O ciclo nasce sem tempo previsto, para valer os 5 sem a régua de tempo. Atrasada vale igual, e fica fora da Harmonia do dia, como todo ciclo de período.
- **Revisão do Cofre** (aprovada): ciclo opcional, 1× por semana, 10 minutos previstos, base 5 e a régua de tempo dos Ciclos. Em três passos: conferir o que entrou e saiu, acertar o saldo e olhar os próximos 7 dias.
  - **Divisão: 70% Terra** (Finanças › Orçamento) **e 30% Ar** (Planejamento & Estratégia). Usa a divisão de áreas que já existe ([02-Motor §3.3](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md)), sem regra nova.
  - Com os 10 minutos previstos a régua dá 11,25, e o motor arredonda o total do ciclo: **11 pontos**, 7,7 em Terra e 3,3 em Ar.
  - Não usa a Clareza do Planejamento ([ADR-009](ADR-009-Tarefas-de-Periodo.md)), que vale só para encargos.
- **Cadastrar, anotar entrada ou saída, acertar saldo, cancelar assinatura e simular:** nada.

## Privacidade

- **O app nunca pede** senha de banco, número de cartão, CPF ou chave Pix. Não existe campo para isso.
- **Ocultar valores:** um botão troca os números por "•••" no módulo, no Santuário e nos avisos dos Ciclos. A escolha fica no aparelho.
- **Avisos:** na fase 1, só dentro do app. Se um dia houver notificação, o texto será genérico, como na Botica, sem nome nem valor.
- Nada vai para IA. A pessoa pode apagar tudo do módulo, e os dados entram na cópia da conta.

## Dados

- **Duas tabelas novas** no `progress_sync`, no molde de `period_goals`, em `20261216180000_sync_financas.sql`. **Aplicado em 16/12/2026** como `sync_financas`, antes de publicar o app. O nome Cofre não entra nelas, para poder mudar depois.
  - `finance_items`, o que se repete ou está combinado: `kind` é `income`, `bill`, `subscription` ou `debt`.
  - `finance_entries`, o que aconteceu: `kind` é `in`, `out` ou `balance` (o saldo informado).
- **Dinheiro em centavos, número inteiro**, para não acumular erro de arredondamento. Só reais; uma assinatura em dólar é cadastrada pelo valor em reais.
- **O id do pagamento vem da conta e do período** (`<id da conta>:2026-12`; na semanal, o dia do vencimento). Dois aparelhos que marcam a mesma conta caem no mesmo registro, e o valor sai do saldo uma vez só. Mudar o dia do vencimento não perde o histórico. O lançamento avulso tem id sorteado.
- **O que entra ou sai sozinho não grava nada** no dia: é calculado das datas. Só vira registro se a pessoa editar ou marcar "não aconteceu".
- O que é calculado (saldo, totais, sobra, mês de quitação) não é guardado.

## Fases

1. **Compromissos e saldo:** tudo o que está em "Desenho da fase 1". Testes:
   - datas de vencimento em meses curtos e na virada do ano;
   - saldo: acerto, lançamento anterior ao saldo informado, renda que entra sozinha, "não aconteceu";
   - cartão: sem contar duas vezes, e debitar só na fatura;
   - ciclo que debita, desmarcar que devolve, conta paga antes do mês e um pagamento só em dois aparelhos;
   - o exemplo do simulador e a dívida que não diminui;
   - ida e volta no sync e XP igual ao de um ciclo comum.
   **Feita em 16/12/2026**, com os testes em `app/tests/cofre/`. Regras puras em `src/lib/cofre/`, estado em `src/stores/app/cofre.ts`, tela em `/cofre`. O que ficou diferente ou de fora:
   - o aviso do pagamento diz "Pago: Internet · R$ 99,90 · Editar";
   - "Ocultar valores" esconde números na tela e nos avisos; os campos de editar um item ou um pagamento mostram o valor;
   - a escolha de ocultar e a de mostrar valores no Santuário ficam no aparelho;
   - o simulador passa a parcela quitada para a próxima nas três linhas, inclusive em "Sem pagar a mais".
2. **Metas e extrato:** reserva de emergência e metas de economia; importar o extrato em OFX ou CSV, lido no aparelho; sugerir assinaturas a partir de cobranças que se repetem. Guardar ou não as transações é decisão dessa fase.
   **Feita em 16/12/2026**, testes em `app/tests/cofre/fase2.test.mjs`:
   - **Transações:** o arquivo é lido no aparelho e não é guardado. Só vira lançamento a linha que a pessoa marcar; o que já está no Cofre não aparece de novo. CPF, número de conta e outros números longos saem da descrição.
   - **Fatura de cartão** só serve para sugerir assinaturas: as compras saem do saldo quando a fatura é paga.
   - **Assinatura sugerida:** cobrada em meses seguidos, com valor parecido (até 15% de diferença), a última há menos de 45 dias. Pede um extrato de dois meses ou mais.
   - **Metas e reserva:** mais um tipo em `finance_items` (`goal`). Guardar sai do saldo e retirar volta; o guardado é calculado desses lançamentos. A reserva mostra quantos meses de gastos fixos cobre e preenche o alvo com 3, 6 ou 12 meses se a pessoa quiser, sem recomendar um. Nenhum ponto.
   - **SQL:** `20261216200000_sync_financas_metas.sql` só alarga o tipo aceito. **Aplicado em 16/12/2026**, antes de publicar.
3. **Banco conectado:** teste com o Meu Pluggy nas contas de Matheus, com as chaves só no servidor. Antes, confirmar os termos com a Pluggy.

## Fora do escopo

- Cobrar o registro de cada compra do dia.
- Saldo separado por banco (fica para quando houver extrato ou banco conectado).
- Recomendar investimento, empréstimo ou banco.
- Pagar, transferir ou agendar pelo app.
- Cotação de moedas e de ações.
- Contas divididas entre pessoas.
