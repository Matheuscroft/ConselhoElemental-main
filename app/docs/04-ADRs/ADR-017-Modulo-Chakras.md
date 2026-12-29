---
title: "ADR-017: Módulo Chakras"
date: "2026-12-16"
status: "Aceito — desenho e decisões aprovados por Matheus em 16/12/2026; fase 1 construída em 16/12/2026, publicada no mesmo dia (`57e4479`); fase 2 publicada no mesmo dia (`af07e87`); fase 3 publicada no mesmo dia (`f3ba96a`), já na interface em vitral; textos em rascunho"
---

# ADR-017: Módulo Chakras

## Contexto

Matheus quer um módulo de chakras em **Espiritualidade** (`area-espiritualidade`, Água), depois da astrologia ([ADR-013](ADR-013-Modulo-Astrologia.md)) e do Oráculo ([ADR-014](ADR-014-Modulo-Oraculo.md)). A pessoa conhece os sete, percebe como cada um está e sabe o que fazer.

Um teste sozinho se responde uma vez e se esquece. O app já registra sono, humor, dinheiro, trabalho e treino, então o módulo põe a percepção da pessoa ao lado da vida que ela já anota:

**observar → comparar com a vida → cuidar de um → observar de novo**

## Decisões de Matheus (16/12/2026)

1. **Nome: Chakras** (`/chakras`), em Espiritualidade.
2. **Pontos: nenhum.** Ler, escolher o foco, praticar ou anotar não dá XP nem mexe em Prana. Yoga feita em Treinos e ciclos comuns seguem as regras que já têm. **Mudança decidida por Matheus em 23/12/2026:** a respiração e a meditação guiadas passam a pagar como as do Altar (base 5, [ADR-031](ADR-031-Modulo-Altar.md)). Publicado no mesmo dia; o que foi feito antes não paga.
3. **Tom de reflexão.** Sem diagnóstico, sem "bloqueado", sem promessa de cura.
4. **A origem é dita na tela:** as cores do arco-íris e os temas psicológicos são leitura ocidental moderna.

O desenho abaixo foi aprovado em conjunto, em três fases. O que está marcado como **proposta** ainda pode mudar na construção; os textos são rascunho até Matheus revisar. O SQL é mostrado a ele antes de ser aplicado.

## Os sete

| ID | Nome | Sânscrito | Tema | Elemento na tradição | No app (fase 3) | Yoga do catálogo (fase 2) |
|---|---|---|---|---|---|---|
| `raiz` | Raiz | Muladhara | segurança | Terra | Repouso, Cofre, Caldeirão | `tadasana`, `malasana` |
| `sacral` | Sacral | Svadhisthana | prazer, emoção | Água | Maré, Hidratação | `baddha-konasana`, `eka-pada-rajakapotasana` |
| `plexo` | Plexo solar | Manipura | vontade | Fogo | Ofício, Encargos | `navasana`, `kumbhakasana` |
| `cardiaco` | Cardíaco | Anahata | vínculos | Ar | áreas Relacionamentos e Família | `ustrasana`, `salamba-bhujangasana` |
| `laringeo` | Laríngeo | Vishuddha | expressão | Éter | área Comunicação, Idiomas | `matsyasana`, `setu-bandhasana` |
| `frontal` | Frontal | Ajna | clareza | Mente | área Estudos, Oráculo | `balasana` |
| `coronario` | Coronário | Sahasrara | sentido | Além dos elementos | área Espiritualidade, Astrolábio | `sukhasana`, `savasana` |

- O elemento aparece só como tradição. **Não muda a área nem o elemento de nada no app:** Relacionamentos e Família continuam de Água, embora o cardíaco seja de Ar.
- **Fonte do elemento**, conferida em 16/12/2026: *Ṣaṭ-cakra-nirūpaṇa* na tradução de Arthur Avalon (John Woodroffe), *The Serpent Power*, 1919 ([texto no archive.org](https://archive.org/stream/TheSerpentPowerByArthurAvalon/The%20Serpent%20Power%20by%20Arthur%20Avalon_djvu.txt), lido por OCR, páginas aproximadas).
  - Terra (verso 5, com nota), Água (verso 15, com nota), Fogo (verso 19), Ar (verso 22) e Éter (versos 28-29): confirmados no texto e nas notas.
  - Mente no Ajna: confirmada só pelo comentário (versos 32 e 40), não pelo verso.
  - **Sahasrara: os versos não lhe dão elemento nenhum** (versos 41-49, lidos em 16/12/2026; o 40 e o 43 ficaram sem ler). "Além dos elementos" tem apoio num comentário do livro, não nos versos: no trecho sobre a escola Samaya, citando o Pandit Ananta Shastri, o *Bindu* no Sahasrara fica acima dos 25 *tattvas* (p. 252-253). Matheus manteve a expressão em 16/12/2026.
- **Origem:** o sistema ocidental atual se formou entre o fim do século XIX e o século XX, e as cores do arco-íris não estão nas fontes indianas ([Kurt Leland, revista Quest](https://www.theosophical.org/publications/quest-magazine/the-rainbow-body-how-the-western-chakra-system-came-to-be)). A tela "Sobre os chakras" diz isso em poucas palavras.

## A leitura (fase 1)

São 21 frases sobre as **últimas duas semanas**, três por chakra: falta, equilíbrio e excesso. Cada resposta vai de 0 a 4: Nunca, Raramente, Às vezes, Muitas vezes, Sempre. Há também "Prefiro não responder".

- **Três passos de sete frases**, uma de cada chakra por passo, com os tipos misturados. A tela não diz qual frase é de qual chakra nem de qual tipo, para a pessoa não responder pelo resultado.
- Dá para voltar e mudar. O que ficou pela metade é um rascunho só do aparelho; a leitura entra na conta quando é concluída.
- No fim, uma nota opcional.

### Frases (rascunho, em revisão)

| Chakra | Falta | Equilíbrio | Excesso |
|---|---|---|---|
| Raiz | Senti falta de chão: casa, dinheiro ou rotina me preocuparam. | Senti uma base firme para o dia a dia. | Resisti a mudanças, mesmo pequenas ou boas. |
| Sacral | Fiz as coisas no automático, com pouco prazer. | Tive momentos de prazer e leveza. | Fui pelo impulso e me arrependi depois. |
| Plexo solar | Duvidei da minha capacidade de decidir ou de começar. | Decidi o que queria e dei o passo seguinte. | Me irritei quando algo não saiu do meu jeito. |
| Cardíaco | Me fechei, mesmo perto de quem gosto. | Dei e recebi carinho com naturalidade. | Cuidei dos outros e me deixei para depois. |
| Laríngeo | Engoli algo que eu queria dizer. | Falei o que penso com clareza e respeito. | Falei mais do que ouvi. |
| Frontal | Tive dificuldade de enxergar o que era importante. | Vi as coisas com clareza e confiei na minha percepção. | Fiquei remoendo os mesmos pensamentos. |
| Coronário | Senti que faltava sentido no que eu fazia. | Senti que faço parte de algo maior que eu. | Me refugiei em ideias ou na espiritualidade para adiar o que era prático. |

Nenhuma frase fala de sintoma do corpo. Cada frase tem um ID estável (`raiz-falta`, `raiz-equilibrio`, `raiz-excesso`).

### Como cada chakra sai

Com F (falta), E (equilíbrio) e X (excesso), a primeira regra que servir:

| Ordem | Regra | Estado | Na tela |
|---|---|---|---|
| 1 | alguma das três sem resposta | `sem-sinal` | Sem sinal claro |
| 2 | F ≥ 3 e X ≥ 3 | `oscilando` | Oscilando |
| 3 | F ≥ 3 | `recolhido` | Recolhido |
| 4 | X ≥ 3 | `intenso` | Intenso |
| 5 | E ≥ 2 | `em-fluxo` | Em fluxo |
| 6 | o resto | `sem-sinal` | Sem sinal claro |

"Sem sinal claro" não é um quinto resultado: é a tela admitindo que as respostas não bastam.

- **Nunca aparece número, porcentagem, nota geral ou "chakra mais fraco".** Os limites são uma regra do app, não uma medida validada, e a tela diz que é um retrato das respostas.
- Textos com "suas respostas sugerem". O estado vem sempre escrito, nunca só pela cor.

### O foco

O app sugere **um** chakra para cuidar. Entram os recolhidos, intensos e oscilando. Ganha o maior valor de `max(F, X) − E`; no empate, o mais próximo da raiz. Esse valor é interno e não aparece.

A pessoa pode trocar por qualquer um dos sete ou ficar sem foco. Se nenhum pedir cuidado, o app não sugere nada e diz isso.

### O que fazer: um gesto (rascunho, em revisão)

| Chakra | Recolhido | Intenso |
|---|---|---|
| Raiz | Arrume um canto da casa e fique dois minutos sentindo os pés no chão. | Mude uma coisa pequena: outro caminho, outro horário. |
| Sacral | Faça dez minutos de algo só porque é gostoso. | Espere dez minutos antes de atender a um impulso e note o que ele pedia. |
| Plexo solar | Escolha uma tarefa pequena e termine hoje. | Deixe uma coisa ser feita do jeito de outra pessoa. |
| Cardíaco | Mande uma mensagem para alguém de quem você sente falta. | Diga um não gentil ou peça ajuda em uma coisa. |
| Laríngeo | Escreva o que ficou sem dizer. Enviar é opcional. | Numa conversa, faça uma pergunta e ouça até o fim. |
| Frontal | Escreva em uma frase o que mais importa hoje. | Anote o pensamento que se repete e caminhe um pouco sem o celular. |
| Coronário | Fique cinco minutos em silêncio, olhando o céu ou uma planta. | Resolva uma pendência prática que você vem adiando. |

Oscilando mostra os dois, e a pessoa escolhe. Em fluxo ou sem sinal claro, se ela escolher esse foco, também vê os dois.

### Reler

- O app convida a uma leitura por lunação (`periodoEm('moon', dia)`, em `src/lib/metas-do-ceu/periodos.ts`). O convite só aparece dentro do módulo.
- A pessoa pode ler quando quiser. Nada marca atraso, sequência ou falta.
- A leitura nova aparece ao lado da anterior, chakra por chakra: "Recolhido → Em fluxo". Sem "melhorou" nem "piorou".

### Telas da fase 1

- **Agora:** a figura com os sete pontos no estado da última leitura, o foco com o gesto e "Fazer a leitura". Sem leitura, os pontos ficam neutros e a tela convida a conhecer ou a ler.
- **Os sete:** as fichas, com nome, sânscrito, tema, elemento na tradição e como pode aparecer em falta, em equilíbrio e em excesso.
- **Histórico:** as leituras, da mais nova à mais antiga, com a comparação, apagar uma e apagar todas.
- **Sobre os chakras:** a origem, o que a leitura é e o que não é.

A figura é desenho próprio, sem gênero definido. Os pontos usam as cores do arco-íris, por serem as mais reconhecidas, com contraste conferido (proposta). Os sete pontos são botões com nome e estado, alcançáveis pelo teclado. Com movimento reduzido, nada pulsa.

## Práticas (fase 2)

- **Respiração guiada:** ritmo lento, sem reter o ar e sem respiração acelerada. A tela diz para parar em caso de tontura ou desconforto. Ritmos e durações são propostos a Matheus antes.
- **Meditação guiada:** por texto, com tempo escolhido. Som só se couber no motor de `src/lib/audio`.
- **Yoga:** liga às poses que já existem; nada de catálogo paralelo. A ficha da pose continua dona dos cuidados e do nível. Seis das treze são de nível intermediário, então a tela mostra o nível e oferece primeiro a de iniciante, quando houver.
- **Ciclo:** "Colocar nos Ciclos" cria um ciclo comum, que segue a regra dos ciclos. O módulo não cria hábito paralelo nem fonte de pontos.
- Registrar a prática é opcional e não paga nada.

### O que a construção da fase 2 fixou

- **Aprovado por Matheus em 16/12/2026:** respiração pelo nariz, sem reter o ar, em dois ritmos (Suave 4 s e 4 s; Longo 4 s e 6 s, começa no Suave), por 2, 3 ou 5 minutos; meditação por 3, 5 ou 10 minutos. A respiração termina num ciclo inteiro.
- **Meditação:** texto sem som, seis linhas por chakra (rascunho, em revisão), em `src/lib/chakras/praticas.ts`.
- **Acesso:** "Ver práticas" no foco e nas fichas de "Os sete" (`/chakras?pratica=raiz`).
- **Registro:** opcional, depois de respirar ou meditar; linha `pratica` em `chakra_entries`, listada no Histórico e apagável. "Apagar todas as leituras" não a leva. Yoga se registra em Treinos.
- **Ciclo:** "Colocar nos Ciclos" cria o ciclo diário "Prática do chakra …", em Espiritualidade › Meditação, com os valores padrão de um ciclo comum e sem `sourceModule`; o módulo o reconhece por `sourceRefId` `chakra:<id>`.
- **Treinos:** o link com `exercise` passou a abrir a ficha da postura (antes só preenchia a criação de treino).

## Paralelos com o app (fase 3)

- Na ficha de cada chakra, o que os módulos da tabela já sabem das mesmas duas semanas. **Só leitura**, calculado na hora, sem gravar em nenhum módulo.
- Quem não usa um módulo não ouve falar dele. O Cofre respeita "ocultar valores"; a proposta é nunca mostrar valor em dinheiro aqui.
- O dado do app **nunca muda o estado** do chakra, que é só a resposta da pessoa. Se os dois divergirem, a tela mostra os dois e não diz quem está certo.
- Maré e Lua ao lado das leituras, com os mínimos que a Maré e o Oráculo já usam (`MINIMO_DE_DIAS`). "Coincide com", nunca "causa".
- Cartão no Santuário com o convite ou o gesto, **sem** estado, frase ou nota.

### O que a construção da fase 3 fixou

- **Na ficha** (`src/lib/chakras/paralelos.ts`): as duas semanas que terminam no dia da última leitura (sem leitura, as últimas), com o estado respondido ao lado. Só contagens; a média aparece no sono e o nome do humor na Maré (com `MINIMO_DE_DIAS`). Nenhum valor em dinheiro. Módulo sem nenhum registro não é citado.
- **No histórico:** a Lua e a Maré do dia de cada leitura e, com o mínimo de dias, "Coincide com um humor em torno de …" nas duas semanas.
- **Cartão no Santuário** (`chakras`, largo por padrão): o gesto do foco; com dois gestos, só "Há um gesto para escolher"; sem leitura ou sem foco, um convite neutro. Não mostra nome de chakra, estado, frase nem nota, e não avisa da lunação (esse convite continua só no módulo). O texto do gesto pode deixar adivinhar o tema.

## Dados

- Tabela nova por registro no `progress_sync`, no molde de `20261211120000_sync_oraculo.sql`: `chakra_entries`, com `kind` em `leitura`, `pratica` e `nota`, para uma migração só atender às fases. **O SQL é mostrado a Matheus antes de ser aplicado.**
- Em `progress_sync.tables()`, acrescentar à lista em vigor, como faz `20261216180000_sync_financas.sql`, sem reescrever a lista à mão.
- A leitura guarda: `id`, `dia` (local, `AAAA-MM-DD`), `feitaEm`, `versao` das frases, `respostas` por ID de frase, `estados` (a cópia do resultado), `foco` opcional e `nota` opcional. Com a cópia, mudar a regra ou um texto não reescreve leituras antigas.
- Estado em `leiturasDosChakras` (`src/stores/app/chakras.ts`), regras puras em `src/lib/chakras/`, textos estáticos carregados só nesta página.
- Entra na cópia de segurança, na restauração e na exclusão da conta, como as leituras do Oráculo.
- O módulo abre pelo menu e pela subárea **Meditação** (`sub-espiritualidade-meditacao`) — proposta, porque Autoconhecimento já abre o Oráculo.

## Privacidade e cuidado

- Respostas, estados e notas são íntimos: não aparecem em notificação, no Santuário nem em texto para IA. IA no módulo fica como funcionalidade futura.
- O módulo não deduz que a pessoa está mal. "Sobre os chakras" e o fim da leitura trazem a linha "Precisa conversar?", com o mesmo contato do CVV usado na Maré, sempre igual, sejam quais forem as respostas.
- O app não sugere trocar cuidado de saúde por prática.

## O que a construção da fase 1 fixou

- **Textos novos, também em rascunho:** "Os sete" tem descrições próprias de falta, equilíbrio e excesso (`src/lib/chakras/chakras.ts`), para a ficha não mostrar as frases da leitura nem dirigir a resposta.
- **Ordem das frases:** fixa, a mesma para todos, com os tipos e os chakras misturados em cada passo (`src/lib/chakras/frases.ts`).
- **Concluir** pede uma escolha nas 21 frases, nem que seja "Prefiro não responder". O foco sugerido já vem gravado na leitura e pode ser trocado.
- **Rascunho:** no aparelho, por personagem; não vai para a conta nem para a cópia.
- **O que não é leitura** (práticas e notas, fases 2 e 3) entra na mesma lista com o campo `tipo` (`pratica` ou `nota`), que vira o `kind` da linha. A fase 1 guarda essas linhas sem mostrar nem apagar.
- **Convite da lunação:** aparece em "Agora" quando a última leitura é anterior à Lua Nova em curso.
- **Aba** "Sobre" (o título dentro dela é "Sobre os chakras"). A entrada pela subárea Meditação e as cores do arco-íris nos pontos ficaram como estavam propostas.

## Fases

1. **Base:** os sete, a leitura, o resultado, o foco com o gesto, o histórico com comparação, sincronização e cópia de segurança.
2. **Práticas:** respiração, meditação, yoga e ciclos.
3. **Paralelos:** módulos, Maré, Lua e o cartão no Santuário.

Fora do escopo: cristais como cura (desde 26/12/2026, a pedido de Matheus, cada chakra mostra pedras e comidas pela cor, com o aviso; ver [ADR-031](ADR-031-Modulo-Altar.md), seção 55), frequências sonoras "de cura", comparação entre pessoas e qualquer promessa de saúde.

## Testes da fase 1

- A tabela de regras inteira, com os limites (2 e 3), respostas em branco e as duas pontas altas.
- O foco: maior valor, empate pela raiz, nenhum candidato e troca pela pessoa.
- 21 frases, com IDs únicos, três por chakra, e cada passo com uma de cada chakra.
- Leitura antiga igual depois de mudar a versão das frases.
- Ida e volta no sync e na cópia de segurança; linha que não é leitura não aparece e não é apagada.
- Concluir, refazer e apagar não mudam XP, Prana nem ciclos.
