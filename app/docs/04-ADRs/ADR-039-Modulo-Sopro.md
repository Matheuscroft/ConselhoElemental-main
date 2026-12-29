---
title: "ADR-039: Sopro (respirar, ouvir, meditar e imaginar)"
date: "2026-12-26"
status: "Fase 1 publicada em 26/12/2026; fase 2 construída a pedido de Matheus em 27/12/2026; textos e desenhos em rascunho, à espera de Fábio"
---

# ADR-039: Sopro

## Contexto

Matheus quer pensar no Prana (D.5) e, antes, estruturar respirações e meditações. Elas estavam espalhadas: um guia de respiração e meditação por chakra, uma lista de práticas no Altar sem guia, o Yoga nidra sugerido à noite e respirações dentro de algumas tradições. Em 26/12/2026 ele aprovou o nome **Sopro** e o protótipo clicável.

## Decisão

Um módulo próprio em `/sopro`, em Ar, na área Respiração.

- **Quatro portas:** Respirar (o ar como guia), Ouvir (o som), Meditar (a atenção) e Imaginar (a imagem). São 25 práticas, contando as duas do grupo da noite.
- **Antes de dormir:** relaxar, e o preparo para sonho lúcido e projeção astral.
- **Pelo momento:** acalmar, focar, dormir, acordar, firmar os pés, só uma pausa, viajar por dentro.
- **Só para conhecer:** as respirações que prendem ou aceleram o ar e os estados profundos. O app conta o que são e **não conduz**.
- **O guia em tela cheia:** três segundos de chegada, a cena desenhada na hora, a fala, a voz do próprio aparelho se a pessoa quiser, pausa e saída.

Quem faz o quê: **o Sopro conduz; o Altar explica e guarda o que pede objeto, símbolo ou rito; o Repouso guarda o sonho.** Trataka fica só no Altar, porque pede vela.

## Regras

- **Pontos: nenhuma regra nova.** Cada prática do Sopro `vale` uma do Altar (respiração, meditação, mantra, visualização, nidra ou aterramento) e entra no diário de lá pela mesma conta `altar-v1`: base 5 com a régua de tempo, a mesma prática uma vez por dia entre Altar, Chakras e Sopro, repetir só soma minutos. **Prana não muda.**
- **Onde fica guardado:** em `altarRegistros`, com o campo `guia`. Não há tabela nova nem SQL.
- **Só conta o que a pessoa anota.** Sair antes de um minuto não oferece registro; depois disso, valem os minutos completos.
- **Quem dorme no meio** encontra na casa do Sopro o convite para anotar, com o dia em que fez. O convite fica só no aparelho e some em um dia e meio.
- **Nada prende nem acelera a respiração**, e o teste confere. Com ritmo, a prática termina soltando o ar; quem pausa volta puxando.
- **Sem promessa de efeito.** 432 e 528 Hz aparecem como gosto. O estudo do suspiro duplo é citado como um estudo só ([PMC9873947](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/)).
- **Projeção astral:** avisa da paralisia do sono e para quem ela não serve. O app nunca pede para acordar de madrugada.
- **Volta:** meditação e imaginação terminam trazendo a pessoa de volta; as da noite levam ao sono e não tocam sino no fim.
- **Sons:** vento, mar, chuva, tigela, tambor e uma nota são feitos no aparelho, sem arquivo. O app não traz músicas; em "A sua música" fica calado.

## As ligações (fase 2, 27/12/2026)

O mapa fica num arquivo só, `lib/sopro/ligacoes.ts`, e o convite é sempre o mesmo, `components/sopro/Convite.tsx`.

| Onde | O que aparece | Quando |
| --- | --- | --- |
| Altar, na folha da prática | "Fazer com o guia" | nas seis práticas que têm guia |
| Altar, num passo de ritual | "Guia do Sopro", à escolha de quem monta | em respiração, visualização, meditação e silêncio |
| Altar, modelos | Ritual do Ar | sempre |
| Altar, Explorar | a ponte "O sopro da vida" | sempre |
| Repouso | antes de dormir; preparar um sonho | à noite, sem ter deitado; na aba Sonhos |
| Chakras | mais jeitos | na respiração e na meditação |
| Maré | respirar um pouco | hoje, com humor abaixo de neutro |
| Treinos | desacelerar | logo depois de terminar |
| Ofício, Liceu e Foco | uma pausa com guia, juntar a atenção, respirar nesta pausa | só com o tempo em pausa |
| Ciclos | "Fazer com o guia" | hoje, no ciclo de uma prática do Altar que ainda não foi feita |
| Santuário | um cartão com a prática da hora | só para quem o adicionar em Organizar |

- **A volta** leva ao lugar de onde a pessoa veio, e só aceita endereço de dentro do app.
- **O guia no ritual não muda os pontos:** o ritual continua valendo só como ritual.
- **O selo do sonho não vem marcado.** Preparar não é ter acontecido: quem fez o preparo na véspera encontra a pergunta ao anotar o sonho, e marca se quiser.
- **O cartão do Santuário nunca entra sozinho,** nem no painel novo nem no de quem já usa.
- **O tempo em pausa continua guardado.** Onde fechar o foco apagaria a contagem, como no poder do objeto, não há convite.

## Fases

1. **O módulo com as quatro portas e o guia** (este documento).
2. **As ligações** com o Altar e os outros módulos, descritas acima.
3. **Prana**, com Matheus e exemplos de dias reais (D.5). Prática forte não pode render mais.

## O que falta conferir

- O olhar de Fábio nos desenhos, no ícone e nas portas em arco.
- Som, voz e tela acesa num celular de verdade.
- Os textos, por quem pratica.
