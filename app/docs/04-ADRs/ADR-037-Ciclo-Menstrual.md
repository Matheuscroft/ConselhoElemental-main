---
title: "ADR-037: Ciclo menstrual, dentro da Enfermaria"
date: "2026-12-24"
status: "Aprovado por Matheus em 24/12/2026: dentro da Enfermaria, desligado por padrão e guardado na conta"
---

# ADR-037: Ciclo menstrual

## Contexto

O [ADR-020](ADR-020-Modulo-Enfermaria.md) deixou o ciclo menstrual para um desenho próprio, e o item AJ.1 pedia que fosse opcional e com cuidado especial de privacidade. A ideia de antes fazer uma tela para escolher módulos (AJ.14) caiu como pré-requisito: Matheus lembrou que os cartões do Santuário já se tiram um a um.

## Decisão

Uma página da Enfermaria, em `/enfermaria/ciclo`, que a pessoa liga se quiser.

- **Desligado:** não há cartão no Santuário, nem oferta dele ao organizar o painel, nem item no menu Mais. O app não pergunta gênero nem oferece o ciclo na entrada. A Enfermaria mostra só uma linha, "Para quem quiser acompanhar".
- **Ligado:** a página mostra o dia do ciclo, a previsão, o que anotar hoje, o mês e os ciclos anteriores. O cartão "Meu ciclo" entra no Santuário e se tira ou move como os outros.
- **Desligar** esconde tudo e guarda o que foi anotado. **Apagar tudo** é outro botão, com confirmação.

## Regras

- **Um dia:** fluxo (veio, leve, médio, intenso ou só um escape), como a pessoa se sentiu e uma nota. Só hoje e dias passados. Sem nada marcado, o registro sai.
- **Uma menstruação** junta dias com até três dias de distância, para um dia esquecido não abrir outra. O escape não conta como começo.
- **Previsão:** com dois ciclos completos, usa a mediana dos últimos seis. Antes disso, usa o que a pessoa disse. Sem nenhum dos dois, não há previsão. Sempre aparece como faixa de dias.
- **Fora da conta:** ciclos com menos de 15 ou mais de 60 dias, em que o mais provável é faltar anotação. Depois de 90 dias da última, a previsão some.
- **Dá para esconder a previsão**, por exemplo na gravidez, no uso contínuo de anticoncepcional ou na menopausa.
- **O app não fala** em período fértil, ovulação, gravidez ou diagnóstico, e a página diz que a previsão não serve para evitar nem planejar gravidez.
- **Pontos:** nenhum. Nada vira ciclo, encargo, recado ou aviso.

## Privacidade

- Vale o aviso da Enfermaria: nada é gravado antes do "Concordo".
- Fica na conta, como o resto da Enfermaria, sem criptografia de ponta a ponta. Matheus escolheu assim para não se perder ao trocar de aparelho.
- O cartão do Santuário diz só o dia e a data provável: sem fluxo, sintoma ou nota.
- Não aparece no Meu diário, no caderno das sessões nem no Temporal. O endereço não leva dado nenhum.
- Exportar, apagar tudo e retirar o consentimento da Enfermaria incluem o ciclo.

## Como foi feito

Sem SQL: os ajustes (`ciclo:ajustes`) e os dias (`ciclo:dia:<dia>`) são registros `nota` em `saudeRegistros`. Regras em `src/lib/enfermaria/ciclo-menstrual.ts`, telas em `src/components/enfermaria/CicloMenstrual.tsx` e testes em `tests/enfermaria/ciclo-menstrual.test.mjs`. `CARTOES_A_PEDIR`, em `src/lib/santuario/painel.ts`, são os cartões que só existem para quem ligou o módulo.

## O que não ficou

- Ligações com Lua, Maré, Repouso e Treinos.
- Anticoncepcional: já cabe na Botica.
- Resumo para levar à consulta.
- Avisos no celular, adiados por Matheus no app todo.
