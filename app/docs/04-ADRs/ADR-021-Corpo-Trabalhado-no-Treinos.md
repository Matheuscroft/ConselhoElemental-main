---
title: "ADR-021: Corpo trabalhado no Treinos (músculos de cada exercício)"
date: "2026-12-18"
status: "Aceito — desenho e pesquisa dos quatro catálogos aprovados por Matheus em 18/12/2026. Construído e publicado em 18/12/2026 (`59fc488`). Sem SQL. Não muda XP, Prana nem pontuação"
---

# ADR-021: Corpo trabalhado no Treinos (músculos de cada exercício)

## Contexto

Matheus sempre quis usar os músculos de cada exercício para ver, ao longo de uma semana ou de um mês, o que estimulou e o que deixou de estimular, separando força, cardio e alongamento, num desenho do corpo.

O que existe hoje não serve para isso:

- **Musculação (124 exercícios):** distribuição muscular vazia. Só há músculos primários e secundários.
- **Calistenia (70):** a distribuição vem de 6 moldes por categoria. Flexão comum e flexão diamante têm o mesmo perfil.
- **Yoga (41):** 4 moldes por família, mais uma "ativação muscular" em texto livre, com uns 60 rótulos, que mistura o músculo que trabalha com o que alonga.
- **Cardio e lutas (138):** 7 moldes. Corrida, ciclismo, taekwondo e karatê usam o mesmo.
- `normalizeMuscleDistribution` (`src/lib/workout/exercise-catalog.ts`) só conhece 14 grupos e descarta oblíquos, tibial e serrátil. Quando não sobra nada, vira "core 100%".
- A mesma ideia está escrita três vezes: `regioesDoExercicio` (`src/lib/workout/exercise-muscles.ts`), o "Perfil muscular estimado" (`src/components/workout/NativeSessionDetails.tsx`) e `musculosDoExercicio` (`src/lib/enfermaria/treinos.ts`, fase 4 do [ADR-020](ADR-020-Modulo-Enfermaria.md)). Cada uma tem o seu limiar de 25%.

Matheus pediu que nenhum músculo que participa fique de fora e que os números venham de pesquisa.

**XP e pontuação só mudam com aprovação de Matheus.** Esta decisão é só de tela: o perfil muscular não entra em nenhuma conta de pontos (conferido em 18/12/2026) e continua assim.

## Decisão

### 1. Série fracionada, e não pizza de percentuais

Os estudos de eletromiografia (EMG) medem cada músculo separadamente, em relação ao máximo dele. Não existe um percentual que some 100% e seja o "certo". A EMG também nem sempre prevê crescimento: a elevação pélvica ativa muito mais o glúteo que o agachamento, mas 9 semanas de cada um deram o mesmo ganho de glúteo (Wilburn 2023).

O método de contagem com mais apoio é a **série fracionada** (Pelland et al., Sports Medicine, 2026): a série vale **1** para o músculo que o exercício treina diretamente e **0,5** para o que treina de forma indireta. Cada músculo do exercício recebe o próprio peso, e nenhum tira do outro.

- **1 (direto)** e **0,5 (indireto)** somam no mapa.
- **"Também participa"** (segura a posição, como a lombar no agachamento) aparece no exercício, mas não soma. A meta-análise não conta estabilizadores.

### 2. Como cada tipo conta

| Aba | Quem entra | Unidade | Filtro |
|---|---|---|---|
| Força | musculação, calistenia e a lista "trabalha" da yoga | séries × peso | só séries com esforço 7/10 ou mais (o aquecimento fica de fora). Sem esforço informado, vale o padrão do treino |
| Cardio e esportes | corrida, ciclismo, natação, condicionamento, lutas | minutos ativos × peso | todos os minutos |
| Mobilidade e alongamento | a lista "alonga" da yoga, exercícios de mobilidade | minutos sustentados × peso (alonga principal = 1, alonga também = 0,5) | todos os minutos |

- O esforço 7/10 aproxima a ideia de série feita perto do limite, que é a que as pesquisas de volume contam, e resolve as variações fáceis sozinho: a flexão na parede conta para quem ela custa e não conta para quem é forte.
- Tipos diferentes não se somam: série e minuto não se convertem.
- O "metade" do alongamento é convenção do app. O que faz o alongamento render é o tempo acumulado na semana, com ganho a partir de uns 5 minutos por semana (Thomas 2018).
- O Cadáver e o relaxamento não entram no mapa; aparecem só como "minutos de relaxamento".

### 3. Grupos musculares

Entram, além dos 17 atuais:

- **Deltoide anterior, lateral e posterior**, no lugar de "ombros".
- **Peito superior (clavicular) e peito esternal**, no lugar de "peito".
- **Flexores do quadril** (iliopsoas e reto femoral na flexão do quadril).

Os ids antigos `shoulders` e `chest` continuam válidos, porque ajustes guardados em treinos e sessões os usam. Na conta, cada um se reparte entre as partes novas por uma proporção fixa. Também precisam conhecer os ids novos: `normalizeMuscleDistribution` (que passa a aceitar oblíquos, tibial e serrátil), o validador do backup (`src/lib/backup/fitness-audit.ts`) e a tabela `MUSCULOS_DA_PARTE` do lembrete da Enfermaria. Ficam de fora por enquanto: pescoço, manguito rotador (vai com o deltoide posterior) e braquial (vai com o bíceps).

### 4. De onde vem o perfil de cada exercício, nesta ordem

1. O ajuste que a pessoa fez no treino (`muscleDistributionOverride`), lido como pesos.
2. Exercício do catálogo: o perfil **atual** do catálogo, e não a cópia guardada na sessão. Assim, quando o catálogo melhora, o histórico melhora junto.
3. Exercício criado pela pessoa: a cópia da sessão; sem ela, o perfil atual do exercício.
4. Sem perfil: não se adivinha. As séries e os minutos sem perfil aparecem numa linha à parte.

Uma função só, `perfilDoExercicio`, em `src/lib/workout/exercise-muscles.ts`, serve à figura do exercício, ao lembrete da fase 4 da Enfermaria (que usa os músculos de peso 1), ao mapa e ao "Perfil muscular estimado" de cada sessão. Os dois últimos passam a usar a mesma conta, para nunca discordarem (aprovado por Matheus).

### 5. A tela

- Um painel no Treinos, ao lado de "Volume ao longo do tempo".
- **Mapa estático de frente e de costas**, na silhueta do boneco da Enfermaria (`src/lib/enfermaria/desenho.ts`), com uma região por grupo muscular. Sem lado, porque o exercício não tem lado. A `FiguraExercicio` não serve: é uma pose animada de um exercício só.
- **Quatro níveis relativos ao próprio período**, sem meta: nada (contorno tracejado), pouco (até 1/3 da região mais trabalhada, hachura rala), médio (hachura densa), muito (acima de 2/3, cheio). Uma cor só, a do elemento do Treinos. As hachuras são horizontais, para não confundir com os pontos e as listras diagonais da Enfermaria.
- **Texto como caminho principal:** cada região tem foco e toque ("Dorsais: 9 séries na semana, 18% da força. Última vez: terça, 16/12"). Abaixo do mapa, as listas "Mais trabalhados" e "Pouco ou nada", com "última vez há N dias" olhando até 90 dias para trás. Tocar numa região lista os exercícios que contaram.
- O número principal são as séries (ou os minutos), e o percentual vem ao lado como fatia do total do período. No detalhe do exercício aparece "série inteira", "meia série" ou "também participa", e não um percentual.
- **Período:** semana ou mês de calendário, respeitando o início de semana escolhido (o mesmo `periodWindows` do volume). A comparação é em texto, e o período em andamento é comparado com o mesmo trecho do anterior.
- Palavras neutras: "não apareceu", nunca "negligenciado". Mostra, não orienta.
- **Boneco 3D (Matheus, 18/12/2026):** não entra aqui. Se um dia vier, será depois deste mapa e como um boneco único para o Treinos e a Enfermaria ([ADR-020](ADR-020-Modulo-Enfermaria.md)), separado em músculos, sem substituir o texto e o toque por região.

## Tabelas

**Base:** **C** = estudo de crescimento muscular (ressonância ou ultrassom ao longo de semanas, a evidência mais forte); **E** = EMG ou carga nas articulações; **B** = biomecânica (o músculo move a articulação), sem estudo citado. "Costas altas" = trapézio e romboides.

### Musculação

| Exercícios | 1 (direto) | 0,5 (indireto) | Também participa | Base |
|---|---|---|---|---|
| Supino reto (barra, halteres, Smith, máquina, chão, polia em pé) | peito esternal, peito superior | deltoide anterior, tríceps | core (em pé) | E: peito superior quase tão ativo quanto o esternal no supino reto (Lauver 2016; EMG de alta densidade, 2021). Deltoide lateral só cerca de 5% da máxima: fica fora (Campos 2020) |
| Supino inclinado | peito superior | peito esternal, deltoide anterior, tríceps | — | E: a 30–45° o peito superior passa do esternal, que cai (Lauver 2016; 2021) |
| Supino declinado | peito esternal | peito superior, deltoide anterior, tríceps | — | E/B |
| Supino fechado | tríceps, peito esternal | peito superior, deltoide anterior | — | B |
| Crucifixo, crossover, peck deck | peito esternal (de baixo para cima: peito superior) | deltoide anterior, peito superior | bíceps | E: deltoide anterior cerca de 19% da máxima no crucifixo (Campos 2020) |
| Desenvolvimento (halteres, barra, máquina, Smith) | deltoide anterior | deltoide lateral, tríceps, peito superior | costas altas, serrátil, core (em pé) | E: maior ativação do deltoide anterior (33%) e lateral alta (28%) (Campos 2020); a barra pela frente puxa mais o peito (Coratella) |
| Elevação lateral | deltoide lateral | deltoide posterior, costas altas | — | E: a lateral foi o exercício com mais deltoide posterior (24%) (Campos 2020; Coratella 2020) |
| Elevação frontal | deltoide anterior | peito superior | — | E (Coratella 2020) |
| Remadas (curvada, Pendlay, baixa, articulada, unilateral, peito apoiado) | dorsais, costas altas | deltoide posterior, bíceps | lombar (curvada, Pendlay), core (unilateral), antebraços | E: na remada baixa as costas altas ficam no máximo (Lehman 2004); na remada invertida, dorsais, bíceps, trapézio e deltoide posterior ficam acima de 60% da máxima. O deltoide posterior **falta hoje no catálogo** |
| Crucifixo inverso, face pull | deltoide posterior, costas altas | — | bíceps (face pull) | B |
| Rotação externa na polia | deltoide posterior | costas altas | — | B. O manguito rotador não existe como grupo |
| Puxadas e barra fixa (aberta, neutra, supinada, assistida) | dorsais | bíceps, costas altas, deltoide posterior | antebraços, core | C: a puxada fez o bíceps ganhar força parecido com a rosca (Gentil); E: a pegada muda pouco os dorsais (Lehman 2004; Buonsenso 2024) |
| Pulldown com braços estendidos, pullover | dorsais | tríceps (cabeça longa), peito esternal (pullover) | core | B |
| Agachamento livre, Smith, goblet, hack, leg press | quadríceps, glúteos, adutores | — | posteriores, lombar (livre), panturrilha, core | C: o agachamento fez crescer quadríceps, glúteos e **adutores**, e não os posteriores (Kubo 2019). Hoje os adutores estão como secundários e os posteriores contam: inverter |
| Agachamento frontal | quadríceps, glúteos, adutores | — | costas altas, core | C/E |
| Búlgaro, afundo | quadríceps, glúteos | adutores | posteriores, panturrilha, core | B |
| Levantamento terra convencional | glúteos, posteriores, lombar | quadríceps, adutores, costas altas, antebraços | core | E (revisão sistemática de EMG no terra, 2020) |
| Romeno, stiff, good morning | posteriores, glúteos | adutores, lombar | antebraços, core | E: no romeno a lombar se ativa menos que os posteriores (revisão de 2020); o stiff puxa mais o glúteo (Coratella 2022) |
| Terra sumô | glúteos, quadríceps, adutores | posteriores, lombar, costas altas, antebraços | core | B/E |
| Elevação pélvica (barra, Smith) | glúteos | posteriores, quadríceps, adutores | core | E: glúteo muito maior que no agachamento e quadríceps parecido (Contreras 2015); C: cresce menos a coxa que o agachamento (Wilburn 2023), por isso o quadríceps fica com 0,5. O quadríceps **falta hoje** |
| Coice de glúteo, extensão de quadril na máquina | glúteos | posteriores | core | B |
| Abdutora | glúteos | — | core | B |
| Adutora | adutores | — | core | B |
| Cadeira extensora | quadríceps | — | — | B |
| Mesa flexora | posteriores | panturrilha | — | B: a panturrilha também dobra o joelho |
| Panturrilha em pé ou sentada | panturrilha | — | — | B |
| Roscas (direta, alternada, Scott, inclinada, concentrada, polia, Bayesian, Spider) | bíceps | antebraços | — | B |
| Rosca martelo, inversa, Zottman | bíceps, antebraços | — | — | B: o braquial e o braquiorradial fazem mais |
| Tríceps (polia, testa, máquina, coice, acima da cabeça) | tríceps | — | antebraços; deltoides (acima da cabeça) | B. Hoje o antebraço conta como secundário: baixar para "também participa" |
| Encolhimento | costas altas | antebraços | — | B |
| Caminhada do fazendeiro | antebraços, costas altas | core, oblíquos | glúteos, quadríceps, panturrilha | B. O trapézio **falta hoje** |
| Abdominal na polia ou na máquina | abdômen | oblíquos | — | B |
| Pallof, woodchop | oblíquos, abdômen | — | deltoides | B. Os oblíquos **faltam hoje** |
| Punho (flexão, extensão, rolo) | antebraços | — | — | B |
| Isométricos | os mesmos do exercício equivalente (prancha: abdômen 1, oblíquos 0,5; também participam deltoide anterior, glúteos e quadríceps) | | | B |

### Calistenia

As variações de flexão e de agachamento diferem na dificuldade, e não nos músculos; a dificuldade é tratada pelo esforço 7/10.

| Exercícios | 1 (direto) | 0,5 (indireto) | Também participa | Base |
|---|---|---|---|---|
| Flexão tradicional, negativa, com pausa, descida lenta, explosiva, com joelhos, na parede, inclinada, aberta, arqueiro | peito esternal, peito superior | deltoide anterior, tríceps | core, serrátil | C/E (Calatayud 2015) |
| Flexão fechada, diamante | tríceps, peito esternal | peito superior, deltoide anterior | core, serrátil | B |
| Flexão declinada (pés no alto) | peito superior | peito esternal, deltoide anterior, tríceps | core | B, como o supino inclinado. Hoje o ombro está como primário: trocar |
| Flexão pike | deltoide anterior | tríceps, peito superior, deltoide lateral | serrátil, core | B, como o desenvolvimento |
| Flexão escapular | serrátil | — | core, peito | E: o "plus" da flexão é o que mais ativa o serrátil, com pouco trapézio (Ludewig 2004) |
| Paralelas | peito esternal, tríceps | deltoide anterior, peito superior | core | E: peito e tríceps são os principais; o cotovelo mais dobrado pede mais tríceps (Çinarli 2021; McKenzie 2022) |
| Barra fixa (pronada, neutra, negativa, assistida) | dorsais | bíceps, costas altas, deltoide posterior | peito esternal, antebraços, core | E (Youdas 2010). Deltoide posterior **falta hoje** |
| Barra peito à barra | dorsais, costas altas | bíceps, deltoide posterior | peito esternal, antebraços, core | B: puxar mais alto exige mais da escápula |
| Chin-up (supinada), negativa, isometria no topo, braços flexionados | dorsais | bíceps, costas altas, peito esternal | antebraços, core | E: bíceps e peito mais altos que na pronada (Youdas 2010) |
| Transição para muscle-up | dorsais | bíceps, costas altas, peito esternal, tríceps, deltoide anterior | antebraços, core | B |
| Remada australiana | dorsais, costas altas | deltoide posterior, bíceps | glúteos, core, antebraços | E: dorsais, bíceps, trapézio e deltoide posterior acima de 60% da máxima na remada invertida |
| Elevação escapular na barra, remada escapular, depressão escapular, suspensão ativa | costas altas, dorsais | — | antebraços | B |
| Suspensão passiva (dead hang) | antebraços | — | dorsais, ombros | B: só a pegada trabalha |
| Agachamento livre, descida lenta, com salto, pistol | quadríceps, glúteos, adutores | panturrilha (com salto) | posteriores, panturrilha, core | C (Kubo 2019, agachamento com barra) |
| Búlgaro, avanço caminhando, avanço reverso, step-up | quadríceps, glúteos | adutores | posteriores, panturrilha, core | B |
| Avanço lateral, agachamento sumô | glúteos, adutores, quadríceps | — | posteriores, panturrilha, core | B |
| Elevação pélvica (bilateral e unilateral) | glúteos | posteriores, quadríceps, adutores | core | E/C, como a elevação pélvica com barra (Contreras 2015; Wilburn 2023) |
| Isometria na parede (wall sit) | quadríceps | glúteos | core | B |
| Panturrilha no step (bilateral e unilateral) | panturrilha | — | core, glúteos | B |
| Elevação de ponta dos pés na parede | tibial | — | — | B |
| Abdominal curto (crunch), toque nos tornozelos | abdômen | oblíquos | — | E (Escamilla 2006) |
| Abdominal bicicleta, elevação lateral de joelhos na barra | oblíquos, abdômen | flexores do quadril | dorsais e antebraços (na barra) | E/B |
| Abdominal reverso, elevação de pernas (chão, com pausa, na barra), elevação de joelhos na barra, V-up, isometria de joelhos na barra | abdômen, flexores do quadril | oblíquos | dorsais e antebraços (na barra) | E: entre os que mais ativam abdômen e oblíquo interno, com flexor do quadril alto (Escamilla 2006; Andersson 1997) |
| Hollow body | abdômen | flexores do quadril, oblíquos | — | B |
| Prancha frontal | abdômen | oblíquos | deltoide anterior, serrátil, glúteos, quadríceps | E |
| Prancha lateral | oblíquos | abdômen, lombar | glúteos, deltoide lateral | E: mais oblíquo externo e lombar que a frontal, abdômen parecido |
| Dead bug | abdômen | flexores do quadril | ombros | B |
| Dragon flag | abdômen | flexores do quadril, oblíquos, dorsais | glúteos | B |
| Arch hold | lombar | glúteos, costas altas, posteriores | deltoide posterior | B |
| Parada de mãos na parede | deltoide anterior | tríceps, costas altas, deltoide lateral | serrátil, antebraços, core | E: trapézio, serrátil e deltoides acompanham a progressão; os flexores do punho têm a maior ativação relativa (estudos de parada de mãos; revisão sistemática de 2025) |
| Tuck planche | deltoide anterior | peito superior, tríceps, serrátil | core, antebraços, bíceps | B (há um estudo de EMG da prancha planche nas argolas; só li o resumo) |
| Apoio nas paralelas | tríceps | peito esternal, deltoide anterior, dorsais | core | B: cotovelo travado e ombro empurrado para baixo |
| Front lever tuck | dorsais | costas altas, deltoide posterior, abdômen | antebraços, tríceps | B (não achei estudo) |
| L-sit tuck | abdômen, flexores do quadril | tríceps, dorsais | deltoide anterior, quadríceps | B |
| Burpee controlado | quadríceps, glúteos | peito esternal, tríceps, deltoide anterior | core, panturrilha | B |

### Yoga

"Trabalha" conta na aba Força; "alonga" conta na aba Mobilidade e alongamento.

| Postura | Trabalha 1 | Trabalha 0,5 | Alonga (principal) | Alonga (também) | Base |
|---|---|---|---|---|---|
| Montanha | — | abdômen, lombar | — | — | E (Ni 2014) |
| Árvore | — | glúteos, panturrilha, quadríceps, abdômen | adutores (perna dobrada) | — | E: glúteo abaixo do Guerreiro III (Lehecka 2021) |
| Guerreiro II | quadríceps, glúteos | adutores, deltoide lateral, abdômen | adutores | flexores do quadril | E (Lehecka 2021; Wang 2013: carga alta no joelho e no quadril) |
| Guerreiro I | quadríceps, glúteos | abdômen, lombar, deltoide anterior | flexores do quadril, panturrilha (perna de trás) | dorsais | E: o Guerreiro I e a Cadeira são os que mais ativam o glúteo (Ni 2014) |
| Guerreiro III | glúteos, posteriores, lombar | abdômen, quadríceps, panturrilha, deltoides | — | posteriores (perna de apoio) | E: o mais alto em glúteo máximo e médio, junto com a meia-lua (Lehecka 2021) |
| Cadeira | quadríceps, glúteos | lombar, deltoide anterior, abdômen | — | dorsais (braços para cima) | E (Ni 2014: glúteo e eretor; Wang 2013) |
| Afundo alto | quadríceps, glúteos | abdômen, deltoide anterior, panturrilha | flexores do quadril (perna de trás) | — | E (Wang 2013: entre as de maior carga) |
| Afundo baixo | — | quadríceps, glúteos | flexores do quadril, quadríceps (perna de trás) | — | B |
| Ângulo lateral estendido | quadríceps, glúteos | adutores, oblíquos, deltoide lateral | adutores, oblíquos, dorsais (lado de cima) | — | B |
| Triângulo | — | quadríceps, oblíquos, abdômen, deltoide lateral | posteriores (perna da frente), adutores | oblíquos | B |
| Pirâmide | — | quadríceps, lombar | posteriores, panturrilha | — | B |
| Águia | quadríceps, glúteos | adutores, abdômen, panturrilha | costas altas, deltoide posterior, glúteos | — | B |
| Guirlanda | — | quadríceps, glúteos, abdômen | adutores, glúteos, panturrilha, lombar | — | B |
| Pinça em pé | — | — | posteriores | lombar, panturrilha | B |
| Meia flexão em pé | lombar | costas altas, glúteos | posteriores | — | E: um dos que mais ativam o eretor (Ni 2014) |
| Pinça sentada | — | — | posteriores, panturrilha | lombar | B |
| Abertura sentada de pernas | — | — | adutores, posteriores | lombar | B |
| Borboleta | — | — | adutores | glúteos, lombar | B |
| Postura fácil | — | lombar, abdômen | — | adutores, glúteos | B |
| Herói | — | lombar | quadríceps, tibial | — | B |
| Torção sentada | — | oblíquos | oblíquos, glúteos | costas altas | B |
| Pombo | — | — | glúteos (perna da frente), flexores do quadril (perna de trás) | quadríceps | B |
| Pombo real | — | lombar, costas altas | flexores do quadril, quadríceps, abdômen, peito, dorsais | glúteos | B |
| Cachorro olhando para baixo | deltoide anterior | tríceps, oblíquos, abdômen, serrátil | posteriores, panturrilha | dorsais | E: um dos que mais ativam o oblíquo externo, com as pranchas (Ni 2014) |
| Prancha alta | abdômen | oblíquos, tríceps, deltoide anterior, serrátil | — | — | E (Ni 2014) |
| Cobra | lombar | glúteos, tríceps, costas altas | abdômen, flexores do quadril | peito | B |
| Esfinge | — | lombar, costas altas | — | abdômen, flexores do quadril | B |
| Cachorro olhando para cima | lombar | tríceps, deltoide anterior, costas altas, glúteos, quadríceps | abdômen, flexores do quadril, peito | — | E (medido por Ni 2014) |
| Gafanhoto | lombar, glúteos | posteriores, costas altas, deltoide posterior | — | — | B |
| Camelo | — | lombar, glúteos, quadríceps | flexores do quadril, quadríceps, abdômen | peito, deltoide anterior | B |
| Meia ponte | glúteos | posteriores, lombar, quadríceps | flexores do quadril | peito | B |
| Roda | tríceps, glúteos, lombar | deltoide anterior, costas altas, quadríceps, posteriores | abdômen, flexores do quadril, peito, dorsais, quadríceps | — | B |
| Peixe | — | lombar, costas altas | peito | abdômen | B |
| Vela | — | abdômen, lombar, tríceps, costas altas | costas altas | — | B |
| Barco | abdômen, flexores do quadril | oblíquos, quadríceps, lombar | — | — | B, como o V-up |
| Gato-vaca | — | abdômen, lombar | — | lombar, abdômen | B: mobilidade da coluna |
| Criança | — | — | lombar, glúteos | dorsais, quadríceps | B |
| Filhote estendido | — | — | dorsais, peito, deltoides | costas altas | B |
| Bebê feliz | — | — | adutores, glúteos, lombar | posteriores | B |
| Borboleta deitada | — | — | adutores | peito | B |
| Cadáver | — | — | — | — | Não entra no mapa; conta só como "minutos de relaxamento" |

### Cardio e lutas

Formas, kata e sequências usam os músculos da arte. Uma sessão de MMA no chão soma também a linha do agarre.

| Atividades | 1 (direto) | 0,5 (indireto) | Também participa | Base |
|---|---|---|---|---|
| **Corrida** no plano (contínua, intervalada, leve, longa, tempo run, fartlek, progressiva, esteira, pista, rua, prova, corrida e caminhada, e também a caminhada simples, com os mesmos pesos) | quadríceps, glúteos, posteriores, panturrilha | flexores do quadril, adutores, tibial | abdômen, oblíquos, lombar | E: com mais velocidade todos sobem, sobretudo os que cruzam duas articulações (posteriores, reto femoral, panturrilha) (Kyröläinen 2005) |
| Corrida com subida (tiros em subida, ondulado, trilha, montanha, cross-country, ultratrail) | quadríceps, glúteos, panturrilha, flexores do quadril | posteriores, adutores, tibial | abdômen, lombar | E: na subida, glúteo e quadríceps sobem com a inclinação e o quadril dobra mais. A descida é excêntrica para o quadríceps, e a média do percurso cobre isso |
| **Ciclismo** sentado (ar livre, ergométrica, estrada, indoor, rolo, pista, gravel, passeio, deslocamento, e-bike) | quadríceps, glúteos | posteriores, panturrilha, tibial | flexores do quadril, abdômen, lombar | B/E: quadríceps e glúteo empurram o pedal; posteriores, panturrilha e tibial acompanham o giro (Hug e Dorel registram 10 músculos da perna na pedalada) |
| Ciclismo em pé ou técnico (subidas, mountain bike, ciclocross, BMX, trial) | quadríceps, glúteos | posteriores, abdômen, lombar, bíceps, antebraços | panturrilha, tibial, costas altas | E: em pé, glúteo, vasto, reto femoral, posteriores, bíceps, reto abdominal e eretores trabalham mais (estudo de subida sentado versus em pé, 2020) |
| **Natação**: crawl, nado livre, águas abertas, técnica e os formatos sem nado definido (intervalada, contínua, tiros, leve) | dorsais, tríceps, deltoide anterior | deltoide posterior, peito esternal, oblíquos, quadríceps, flexores do quadril, glúteos | abdômen, panturrilha | E: os estudos de crawl medem dorsal, deltoides e tríceps nos braços; quase nada nas pernas (revisões de 2015 e 2023) |
| Borboleta | dorsais, peito esternal, tríceps, deltoide anterior | abdômen, lombar, glúteos, quadríceps | — | B |
| Peito | adutores, quadríceps, glúteos, peito esternal | dorsais, posteriores, tríceps | abdômen | B: a pernada de peito fecha as pernas, o que explica os adutores |
| Costas | dorsais, tríceps, deltoide posterior | quadríceps, flexores do quadril, abdômen, oblíquos | — | B |
| Medley | dorsais, tríceps | deltoides, peito esternal, quadríceps, adutores, glúteos, abdômen | — | B: soma dos quatro nados |
| Pernada com prancha | quadríceps, flexores do quadril, glúteos | posteriores, panturrilha, abdômen | — | B |
| Pernada com nadadeiras | quadríceps, flexores do quadril, glúteos, posteriores | panturrilha, abdômen | — | B: a nadadeira aumenta a carga na perna |
| Braçada com pull buoy, com palmares | dorsais, tríceps, deltoide anterior | peito esternal, deltoide posterior | abdômen | B |
| **Lutas de chute** (taekwondo, karatê, kung fu, hapkido, pencak silat, savate, krav maga) | quadríceps, flexores do quadril, glúteos | posteriores, adutores, panturrilha, oblíquos, abdômen, deltoide anterior, tríceps | lombar | E: no chute circular o reto femoral dispara primeiro, e glúteo e eretores fecham o movimento (Sun 2024) |
| Lutas de chute, soco e clinch (muay thai, kickboxing, sanda, lethwei, MMA) | quadríceps, flexores do quadril, glúteos | posteriores, adutores, panturrilha, oblíquos, abdômen, deltoide anterior, tríceps, peito esternal, costas altas, bíceps, antebraços | lombar | E/B. No MMA, somar a linha do agarre se o treino for de chão |
| **Boxe** | deltoide anterior, tríceps, oblíquos | peito esternal, serrátil, quadríceps, glúteos, panturrilha, costas altas | abdômen | E: o soco forte começa na perna (o reto femoral sobe 27% no soco de força máxima) e passa pelo trapézio, deltoide anterior e tríceps (estudos de soco reto e jab) |
| **Lutas de agarre** (jiu-jitsu, judô, luta olímpica, greco-romana, livre, sambo, jiu-jitsu tradicional) | antebraços, costas altas, dorsais, bíceps | abdômen, oblíquos, glúteos, quadríceps, adutores, posteriores, lombar | peito esternal, deltoides | E: a resistência da pegada é central; no judô, a pegada é dinâmica, de pé, e no jiu-jitsu é isométrica, no chão (Bonitch-Góngora 2014; Escobar-Molina 2023). Greco-romana: sem pernas no ataque, as pernas descem para "também participa" |
| Sumô | quadríceps, glúteos, adutores | antebraços, costas altas, abdômen, panturrilha | — | B: base baixa e empurrão |
| Capoeira | quadríceps, glúteos, flexores do quadril | deltoide anterior, tríceps, abdômen, oblíquos, adutores, posteriores | antebraços | B: ginga, chutes e apoios de mão (aú, bananeira) |
| Aikido | — | quadríceps, glúteos, antebraços | abdômen | B: base baixa e projeções; pouca força contínua |
| Kendo, esgrima | quadríceps, glúteos, panturrilha | antebraços, deltoide anterior, tríceps | abdômen | B: afundo e avanço da perna da frente; braço da arma |

## Consequências

- O catálogo de exercícios ganha, por exercício, as listas de pesos (1, 0,5, também participa) e, na yoga, a lista "alonga". Os moldes por categoria, família e atividade saem.
- Correções que a pesquisa trouxe ao catálogo atual: adutores sobem e posteriores descem nos agachamentos (Kubo 2019); deltoide posterior entra em remadas, puxadas e barras; quadríceps entra na elevação pélvica; trapézio na caminhada do fazendeiro; oblíquos no Pallof e no woodchop; o antebraço deixa de contar nos exercícios de tríceps; flexores do quadril nas elevações de pernas, no abdominal reverso, no V-up, no L-sit e nos chutes; peito superior como principal na flexão declinada.
- Na yoga, o campo de foco pode continuar na ficha, mas deixa de decidir em que aba a postura conta.
- **Limites:** há estudo de crescimento ou de ganho de força para poucos exercícios (agachamento, elevação pélvica, puxada, supino, flexão). O resto vem de EMG ou de biomecânica, e cada linha diz qual é a base. Habilidades de calistenia, quase toda a yoga e o cardio têm pouca pesquisa. Os números de EMG decidem se o músculo entra com 1, 0,5 ou "também participa", e não um percentual exato.
- **Sem SQL:** tudo é cálculo sobre o histórico de treinos (`nativeHistory`) que já está no aparelho. O catálogo é código. A escolha entre semana e mês fica no aparelho.
- **Ao construir:** a regra entra também no capítulo [04-Modalidades-e-Metricas-Treino](../01-Domain-Core/04-Modalidades-e-Metricas-Treino.md), com testes para `perfilDoExercicio`, para a soma por período e para a repartição dos ids antigos.

## Fontes

- Pelland et al., 2026, série fracionada e volume semanal (Sports Medicine 56): https://link.springer.com/article/10.1007/s40279-025-02344-w
- Lauver et al., 2016, ângulo do banco no supino: https://pubmed.ncbi.nlm.nih.gov/25799093/
- Supino reto e inclinado, EMG de alta densidade, 2021: https://pubmed.ncbi.nlm.nih.gov/34644424/
- Campos et al., 2020, deltoides em quatro exercícios: https://pmc.ncbi.nlm.nih.gov/articles/PMC7706677
- Coratella et al., 2020, elevação lateral e frontal: https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819/
- Lehman et al., 2004, puxadas e remada baixa: https://link.springer.com/article/10.1186/1476-5918-3-4
- Buonsenso et al., pegada na puxada: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12452428/
- Gentil et al., puxada versus rosca: https://pubmed.ncbi.nlm.nih.gov/26244600/
- Kubo et al., 2019, profundidade do agachamento e volume muscular: https://link.springer.com/doi/10.1007/s00421-019-04181-y
- Contreras et al., 2015, elevação pélvica versus agachamento: https://pubmed.ncbi.nlm.nih.gov/26214739/
- Wilburn et al., 2023, 9 semanas de agachamento versus elevação pélvica: https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2023.1279170/full
- Revisão sistemática de EMG no levantamento terra, 2020: https://pubmed.ncbi.nlm.nih.gov/32107499/
- Coratella et al., 2022, romeno e stiff: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8835508/
- Calatayud et al., 2015, supino e flexão: https://pubmed.ncbi.nlm.nih.gov/24983847/
- Youdas et al., 2010, barra pronada e supinada: https://pubmed.ncbi.nlm.nih.gov/21068680/
- McKenzie et al., 2022, paralelas: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9603242/
- Çinarli et al., 2021, ângulo do cotovelo nas paralelas: https://dlib.si/stream/URN:NBN:SI:DOC-YPXBNDWF/0872ad76-1dc8-4250-8264-a13958a9da48/TEXT
- Ludewig et al., 2004, serrátil nas flexões: https://pubmed.ncbi.nlm.nih.gov/14977678/
- Escamilla et al., 2006, exercícios abdominais: https://pubmed.ncbi.nlm.nih.gov/16494072/
- Andersson et al., 1997, abdômen e flexores do quadril: https://pubmed.ncbi.nlm.nih.gov/9118976/
- Pranchas suspensas e estáveis, 2017: https://pubmed.ncbi.nlm.nih.gov/28922049/
- Revisão sistemática sobre a parada de mãos, 2025: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12745452/
- EMG da prancha planche nas argolas: https://cris.unibo.it/retrieve/handle/11585/1006120/29a9fbf9-f411-4439-b9c4-ded3751aa649/electromyographic_analysis_of_the_support_scale_in.9.pdf
- Ni et al., 2014, músculos do tronco em 11 posturas de yoga: https://scholarship.miami.edu/esploro/outputs/journalArticle/Core-muscle-function-during-specific-yoga/991031576452002976
- Lehecka et al., 2021, glúteos em posturas de equilíbrio: https://pmc.ncbi.nlm.nih.gov/articles/PMC8168988
- Salem et al., 2013, demanda de 21 posturas em idosos: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3814077/
- Wang et al., 2013, cargas em posturas em pé: https://pmc.ncbi.nlm.nih.gov/articles/PMC3557154
- Thomas et al., 2018, tempo de alongamento e amplitude: https://pubmed.ncbi.nlm.nih.gov/29506306/
- Kyröläinen et al., 2005, velocidade da corrida: https://pubmed.ncbi.nlm.nih.gov/16194986/
- Corrida no plano e em subida: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5899144/
- Ciclismo em subida, sentado versus em pé, 2020: https://pmc.ncbi.nlm.nih.gov/articles/PMC7449332
- Hug e Dorel, 2013, pedalada: https://www.frontiersin.org/articles/10.3389/fphys.2013.00232/pdf
- Revisão de EMG nos quatro nados, 2015: https://www.pubmed.gov/25556010/
- Revisão de EMG no crawl, 2023: https://www.jssm.org/jssm-22-1.xml-Fulltext
- Sun, Wang e Dong, 2024, chute circular: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10853464/
- Soco reto de força versus de velocidade: https://ojs.ub.uni-konstanz.de/cpa/article/view/552/491
- Lockwood e Tant, jab: https://ojs.ub.uni-konstanz.de/cpa/article/view/3649/3430
- Bonitch-Góngora e Almeida, 2014, pegada no judô: https://doaj.org/article/3371a194e8074b8b97fefb7ace05fce5
- Escobar-Molina et al., 2023, pegada no judô e no jiu-jitsu: https://pmc.ncbi.nlm.nih.gov/articles/PMC10563762
