---
title: "ADR-041: Vícios, dentro da Enfermaria"
date: "2026-12-27"
status: "Protótipo aprovado por Matheus em 27/12/2026: dentro da Enfermaria, desligado por padrão, sem pontos e sem Prana"
---

# ADR-041: Vícios

## Contexto

Em 26/12/2026 Matheus perguntou se valia anotar vícios, como cigarro e bebida, e depois lembrou das redes sociais. O assunto é de saúde, então mora na [Enfermaria](ADR-020-Modulo-Enfermaria.md) e segue o cuidado do [ciclo menstrual](ADR-037-Ciclo-Menstrual.md). O desenho partiu de fontes de saúde e de um protótipo que ele aprovou em 27/12/2026.

## Decisão

Uma página da Enfermaria, em `/enfermaria/vicios`, que a pessoa liga se quiser.

- **O que acompanhar:** cigarro, cigarro eletrônico, bebida, redes sociais, apostas, ou outro com o nome que a pessoa der. Dá para ter mais de um.
- **O que a pessoa quer:** só observar, diminuir (com um limite por dia) ou parar.
- **Um toque anota:** "Fumei", "Bebi", "Hoje foi sem". Dá para desfazer e para arrumar um dia passado.
- **Deu vontade:** abre a onda em tela cheia, por cinco minutos. O mar sobe, passa por baixo do barco e clareia, com o ar entrando em quatro segundos e saindo em seis, sem segurar. No meio aparece o plano que a pessoa fez, e no resto a frase do porquê.
- **O que puxa:** estresse, briga, tédio e outros, com um plano para a próxima vez.
- **Onde pedir ajuda:** só serviços gratuitos (unidade básica, CAPS AD, SAMU 192 e CVV 188), conforme o vício.

## Regras

- **Um deslize não zera nada.** Cada dia é uma luz num arco de 30 dias: aceso (sem), apagado (com) ou vazado (sem anotar). Não existe sequência que volta ao começo, porque a sensação de "estraguei tudo" é o que mais leva de volta ao uso (Marlatt).
- **Dia sem anotar não conta como "sem".** A página pergunta "E ontem?" e aceita a resposta.
- **Dinheiro:** só conta os dias anotados e nunca fica negativo.
- **Mais à noite, mais com café:** só aparece com três anotações ou mais e sem empate.
- **Bebida:** quem escolhe diminuir ou parar lê antes que parar de uma vez, para quem bebe muito todos os dias, pode ser perigoso. A emergência vem em primeiro lugar na ajuda.
- **Comida fica de fora:** contar deslize com comida pode fazer mal a quem tem transtorno alimentar.
- **Pontos e Prana:** nada dá, nada tira. O vício também não mancha a aura dos [Corpos](ADR-032-Corpos.md) sozinho: lá só conta o que a pessoa marcar.
- **O app não faz diagnóstico**, não diz que alguém é dependente e não substitui tratamento.

## Privacidade

- Vale o aviso da Enfermaria: nada é gravado antes do "Concordo".
- Fica na conta, como o resto da Enfermaria, sem criptografia de ponta a ponta.
- O cartão do Santuário começa desligado. Ele se chama "A onda" e tem só um desenho: não diz o vício nem quantos dias.
- Não aparece no Meu diário, no caderno das sessões, nos recados nem nos avisos. O endereço não leva dado nenhum.
- "Desligar" esconde e guarda. "Apagar" tira tudo daquele vício, com confirmação. Exportar, apagar tudo e retirar o consentimento da Enfermaria incluem os vícios.

## Como foi feito

Sem SQL: os ajustes (`vicio:<tipo>`) e os dias (`vicio:<tipo>:<dia>`) são registros `nota` em `saudeRegistros`. Regras e fontes em `src/lib/enfermaria/vicios.ts`, telas em `src/components/enfermaria/Vicios.tsx` e `GuiaDaOnda.tsx`, o mar em `cena-da-onda.ts` e testes em `tests/enfermaria/vicios.test.mjs`. O cartão entra por `CARTOES_A_PEDIR`, em `src/lib/santuario/painel.ts`.

## Fontes

- Ministério da Saúde, CAPS; e Agência Gov, 2026, sobre parar de fumar no SUS.
- Cartilha antitabagismo, Unifei, 2022: a vontade de fumar raramente passa de cinco minutos. A frase só aparece para o cigarro.
- TelessaúdeRS, abstinência de álcool.
- Larimer, Palmer e Marlatt, 1999, prevenção da recaída; e Smokefree.gov, sobre a vontade.
- CVV, relatório de 2026.

## O que não ficou

- Ligações com Maré, Repouso, Cofre e Sopro. O plano "Respirar no Sopro" é só um lembrete.
- Remédio para parar de fumar: já cabe na Botica.
- Tempo de tela lido do aparelho.
- Avisos no celular, adiados por Matheus no app todo.
