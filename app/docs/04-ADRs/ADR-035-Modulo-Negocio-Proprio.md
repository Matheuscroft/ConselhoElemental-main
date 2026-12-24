---
title: "ADR-035: Módulo Negócio próprio"
date: "2026-12-24"
status: "Módulo separado da Carreira aprovado por Matheus em 24/12/2026 (\"pode começar\"). Desenho nosso; fase 1 construída"
---

# ADR-035: Módulo Negócio próprio

## Contexto

Matheus, 24/12/2026: "no negócio próprio algo como empreendedorismo, gostei dos currículos, portfólios, clientes etc". Item AJ.3 das pendências. No mesmo dia ele aprovou o módulo separado da [Carreira](ADR-034-Modulo-Carreira.md).

O que já existe: o [Ofício](ADR-008-Modulo-Oficio.md) conta e paga as horas, inclusive de quem trabalha por conta própria. O [Cofre](ADR-016-Modulo-Financas.md) guarda o dinheiro. A área Empreendedorismo, em Fogo, não tinha página.

## Decisão

O módulo acompanha cada trabalho, da proposta ao pagamento. Fica em Fogo › Empreendedorismo, em `/negocio`, com quatro abas:

- **Trabalhos:** cliente, o que está incluído com quantidade e preço, prazos, etapa e pagamentos. Etapas: montando a proposta, proposta enviada, em andamento, entregue, não fechou.
- **Clientes:** só o nome é obrigatório. Pode ser alguém do Laços.
- **Serviços:** o que a pessoa oferece, com o preço, e os dados que saem na proposta.
- **Metas:** as mesmas da Carreira, com passos e prazo, separadas por uma marca. Um lançamento é uma meta com data.

## Regras

- **Pontos:** nenhum valor novo. As horas pagam no Ofício. A entrega ou o passo que vira encargo paga como qualquer encargo. Dinheiro, proposta enviada e trabalho fechado não pagam nada.
- **Dinheiro:** ao anotar um pagamento, a pessoa escolhe se ele entra também no Cofre. Um valor ajustado no Cofre vale aqui. Apagado de lá, fica o que foi anotado no trabalho. Tirar o pagamento daqui tira do Cofre; apagar o trabalho inteiro não mexe no Cofre.
- **A receber:** soma o que falta dos trabalhos em andamento e entregues. Proposta não conta.
- **Preço combinado:** cada trabalho guarda o próprio preço. Mudar o serviço depois não muda o que já foi combinado.
- **Proposta:** a pessoa lê e então manda, copia ou imprime. Entram os dados do negócio, o nome do cliente, o texto, os itens, o total e os prazos. Não entram as anotações "só para você", o contato do cliente nem os pagamentos.
- **Valores escondidos:** a escolha do Cofre vale nas telas de trabalho. A proposta mostra os valores, porque é o que vai sair.
- **Cliente apagado:** os trabalhos ficam, só com o nome.
- **Sem avisos**, como Matheus pediu em 24/12/2026 para todo o app.

## Como foi feito

Cada coisa é um item de `listasItens` sob `ID_DO_NEGOCIO`, com o campo `negocio`. Sem SQL. Regras em `src/lib/negocio/regras.ts`, ações em `src/stores/app/negocio.ts`, telas em `src/components/negocio/`. Testes em `tests/negocio/`. O papel da proposta reusa o do Bestiário.

## O que não ficou

- Mais de um negócio por pessoa.
- Estoque, nota fiscal, impostos e custos por trabalho.
- Levar um trabalho entregue para o portfólio da Carreira.

## Em aberto

- Desenho final do ícone, por Fábio, e um celular de verdade.
- Nome: fica "Negócio próprio" até Matheus preferir outro.
