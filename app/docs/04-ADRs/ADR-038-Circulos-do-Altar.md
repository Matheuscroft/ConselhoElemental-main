---
title: "ADR-038: Círculos do Altar (rituais em grupo e egrégora)"
date: "2026-12-24"
status: "Rascunho — fase 10 do Altar, pedida por Matheus em 24/12/2026. O desenho é proposta nossa, construída enquanto ele revisa"
---

# ADR-038: Círculos do Altar (rituais em grupo e egrégora)

## Contexto

A fase 10 do [ADR-031](ADR-031-Modulo-Altar.md) pede rituais e egrégora compartilhados. É a primeira vez que o app liga contas de pessoas diferentes. Até aqui, cada linha do servidor pertencia a uma conta só e ninguém mais a lia.

Crença é dado sensível. Quem entra num círculo conta aos outros que pratica algo, e isso não pode acontecer sem querer.

## Decisão

Um **círculo** é um grupo pequeno, fechado e por convite. Não há busca, perfil público, lista de amigos nem mensagens soltas.

| Peça | O que é |
|---|---|
| **Círculo** | nome e intenção comum. Até 30 pessoas; cada conta participa de até 10 |
| **Convite** | um código que vale 7 dias, criado por quem cuida do círculo. Antes de entrar, a pessoa vê o nome do círculo, quem cuida e o que os outros vão ver |
| **Nome no círculo** | cada um escolhe o seu. O app não mostra o nome do perfil nem o e-mail |
| **Encontro** | um ritual com dia e hora. Cada pessoa faz de onde estiver; a hora aparece no fuso de cada uma |
| **Presença** | "fiz", com uma palavra opcional para o grupo. Vai de uma hora antes até sete dias depois da hora marcada |
| **Egrégora** | a soma das presenças das últimas quatro semanas. A luz cresce com o grupo |

### O que o círculo vê

- O nome que a pessoa escolheu, os encontros que ela marcou, as presenças que confirmou e a palavra que escreveu.
- Do ritual, só nome, intenção e passos. Ligação com ciclo, plantas, caminho e símbolo não saem do aparelho.

O diário, a nota do ritual, como a pessoa ficou, os outros rituais, os caminhos e os pontos **nunca** vão para o círculo.

### Sem cobrança

- Nada de ranking, sequência ou lista de quem faltou. A egrégora fala do grupo, nunca de quem não veio.
- Nenhum recado, painel ou tela fora do Altar fala de círculos.

### Sair

- Sair apaga as presenças e as palavras da pessoa. Os encontros que ela marcou ficam, sem o nome dela.
- Quem cuida pode tirar alguém, e o convite aberto cai junto, para o código antigo não servir de volta.
- Se quem cuida sai ou apaga a conta, quem está há mais tempo passa a cuidar. Sem ninguém, o círculo deixa de existir.

## Pontos

**Nenhuma regra nova.** Fazer o ritual do círculo anota no diário da pessoa como qualquer ritual e paga o que um ritual já paga (base 5, com os elementos dos passos). O ritual leva a mesma identidade para todos: feito sozinho e em grupo no mesmo dia, paga uma vez só. Criar círculo, convidar, marcar encontro e confirmar presença não pagam.

## Servidor

- Esquema próprio, `altar_grupo`, fora da API: nenhuma tabela é lida ou escrita direto pelo app, nem com a conta aberta.
- Tudo passa por funções `circulo_*`, que conferem quem chama e só devolvem o que a pessoa pode ver. O identificador da conta dos outros nunca é devolvido.
- Os limites ficam no servidor: tamanho dos textos, passos, pessoas, encontros futuros e prazo do convite.
- Apagar a conta apaga a participação, as presenças e as palavras.
- Os círculos não entram na sincronização nem na cópia de segurança: pertencem ao grupo, não ao aparelho. Sem internet, a tela diz isso.

Migração: `20270115120000_circulos_do_altar.sql`. Só cria; não muda nem apaga dado existente.

## Fora do escopo

- Conversa, foto, voz e vídeo.
- Passos em tempo real, com todos na mesma tela.
- Círculos públicos ou sugeridos.
- Aviso com o app fechado, que espera o H.3.

## Para Matheus confirmar

1. O nome "círculo".
2. Que o ritual em grupo pague como o ritual comum, uma vez por dia.
3. Os limites: 30 pessoas, convite de 7 dias, presença até 7 dias depois.
