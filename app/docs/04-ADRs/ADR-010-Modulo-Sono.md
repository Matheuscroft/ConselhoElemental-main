---
title: "ADR-010: Módulo Sono"
date: "2026-12-10"
status: "Aceito — decisões de Matheus em 10/12/2026; fase 1 implementada"
---

# ADR-010: Módulo Sono (no app, **Repouso**)

## Contexto

O app não tem registro de sono. A área já existe: **Sono & Recuperação** (`area-sono`, Terra), com as subáreas Rotina de sono, Higiene do sono, Descanso ativo e Energia & Vitalidade (`src/constants/areas-with-subareas.ts`). Dois módulos esperam por ele: o Ofício (cruzamento com o sono, item L.4 das pendências) e o Prana (recuperação pelo sono, item D.5).

Matheus usa uma Galaxy Fit 3, que manda os dados para o Samsung Health. O app é um PWA, e **nenhum navegador lê o Samsung Health, o Health Connect do Android ou o Apple Saúde**: esses dados só chegam a apps nativos. Por isso:

- **Sem pulseira** (ou sem app nativo), a pessoa informa a hora aproximada em que dormiu e acordou. Serve para todo mundo e é a base do módulo.
- **Com a Galaxy Fit 3**, o caminho possível no PWA é importar o arquivo que o próprio Samsung Health exporta (Configurações › Baixar dados pessoais: um ZIP com CSVs, entre eles o do sono e o das fases). A leitura é feita no aparelho; o arquivo não vai para o servidor.
- **Leitura automática** (Health Connect no Android, Apple Saúde no iPhone, SDK da Samsung) exige o app nativo: outro jeito de distribuir o app, com declaração de uso de dados de saúde nas lojas. Até onde se sabe, o SDK da Samsung pede ainda aprovação de parceiro e a Galaxy Fit 3 só funciona com Android.

O capítulo [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md) vale aqui: registro voluntário, dono é o usuário, nada de diagnóstico.

## Decisões de Matheus (10/12/2026)

1. **Pontos de Terra**, na área Sono & Recuperação.
2. **Só paga quem bate a meta.** Dormir menos que a meta não dá ponto. Não há ponto por registrar.
3. **Fora da Harmonia do dia** (regra B, como a Hidratação e o Ofício).
4. **Prana fica para depois.** O registro já guarda o que o Prana vai precisar (duração e qualidade), sem calcular nada.
5. **Mostrar os dias em que a meta não foi batida e os malefícios disso**, na tela do módulo.
6. **App nativo fica para outro momento, em aberto**: nem descartado, nem com data.
7. **Valor: 5 de Terra** por noite que bate a meta, por enquanto.
8. **A meta não normaliza sono insuficiente.** Ela se adapta à pessoa e à rotina, mas nunca fica abaixo do que traz benefício à saúde pela recomendação para a idade; quem não bate só não ganha ponto. Sem folga para o registro manual.
9. **Cochilo não soma** para a meta.
10. **Faísca de Fogo vale**, como em qualquer conclusão.
11. **Os marcos valem** (20 de Terra com todas as noites da semana na meta, 80 no mês), como em qualquer ciclo.
12. **O módulo se chama Repouso** (tela `/repouso`); o ciclo continua "Sono da noite".
13. **Tabela da meta confirmada, com uma linha a mais para crianças** (até 12 anos, 9 a 12 h).
14. **A data de nascimento vai para a conta** (`user.repouso.nascimento`) quando a pessoa usa o módulo, para o mínimo por idade valer em todos os aparelhos. "Apagar todos os registros" a tira de lá.

### Como as decisões 1 a 3, 7 e 10 entram no motor

Sem regra nova, como a Hidratação: um ciclo diário **"Sono da noite"** (`sourceModule: 'modulo_sono'`) que se conclui sozinho quando a noite registrada alcança a meta e paga a base do ciclo comum, **5 de Terra**, sem régua de tempo (como a Maré), mais a Faísca de Fogo. Abaixo da meta, o ciclo fica sem conclusão e nada é pago.

- A noite pertence ao **dia em que a pessoa acorda** (dormiu às 23:30 do dia 9 e acordou às 7:00 do dia 10: é a noite do dia 10).
- Registrar uma noite passada (até 7 dias atrás) paga como nos ciclos, pelas regras comuns (decisão da Botica, 06/12/2026).
- Editar a noite para baixo da meta desfaz a conclusão e tira os pontos; editar para cima conclui.
- O módulo funciona sem o ciclo, mas sem o ciclo não há pontos (um motor de pontuação só). Uma noite passada só paga se o ciclo já valia naquele dia.
- Nenhum caminho conclui o ciclo sem a noite na meta: a conclusão do Core confere o registro.
- O registro manual vai até 7 dias atrás, e há uma noite por dia.

## Desenho

### Registro

1. **Dormi** e **acordei**: hora e minuto, com o dia sugerido (ontem à noite e hoje de manhã). Atravessar a meia-noite é o caso normal.
2. Opcionais, sem obrigar:
   - **qualidade** numa régua de 5 degraus;
   - quanto tempo levou para pegar no sono;
   - quantas vezes acordou;
   - nota.
3. **Cochilo** é um registro à parte (tipo `cochilo`). Não conta para a meta da noite (decisão 9).

"Noite" é o **período principal de sono**, seja qual for o horário: quem trabalha de madrugada e dorme das 8:00 às 15:00 registra isso como a sua noite, e ela pertence ao dia em que acordou.

O **tempo dormido** é:
- **manual**: acordei − dormi − tempo para pegar no sono (se informado);
- **importado**: o tempo de sono que a pulseira mediu, sem os minutos acordado.

### Meta

Uma meta de horas por noite (decisão 8). A faixa permitida vem da idade, pela data de nascimento que o perfil já guarda, segundo as recomendações de duração de sono (AASM/SRS 2015 para adultos, AASM 2016 para adolescentes, National Sleep Foundation 2015 para a faixa máxima):

| Idade | Faixa da meta | Padrão |
|---|---|---|
| até 12 anos | 9 a 12 h | 10 h |
| 13 a 17 anos | 8 a 10 h | 9 h |
| 18 a 64 anos | 7 a 9 h | 7 h 30 |
| 65 anos ou mais | 7 a 8 h | 7 h 30 |
| sem data de nascimento | 7 a 9 h | 7 h 30 |

- A pessoa ajusta a meta dentro da faixa, de 15 em 15 min, conforme o corpo e a rotina. **Nunca abaixo do mínimo da faixa.** A rotina (turnos, filhos, horário do trabalho) muda *quando* a pessoa dorme, não o mínimo que ela precisa.
- A fonte aparece no app ao lado da meta. O cartão sobre o sono curto cita o consenso AASM/SRS 2015, o NHLBI e o CDC.
- A meta de cada noite fica gravada no próprio registro, como na Hidratação, para que mudar a meta ou fazer aniversário não reescreva o passado.
- Opcional: horário-alvo de dormir e de acordar, só para a regularidade da fase 2. Não muda os pontos.

### Tela inicial (`/repouso`)

- Faixa de dias, a mesma dos Ciclos, com a noite de cada dia: duração, horários, qualidade, origem (manual ou pulseira). Editar e apagar.
- Semana e mês em barras: duração de cada noite com a linha da meta.
- **Noites abaixo da meta** (decisão 5): nos últimos 7 e 30 dias, quais noites ficaram abaixo, quanto faltou em cada uma e o total que faltou no período.
- **O que o sono curto faz**: um cartão explicativo, curto, com a fonte citada no próprio app (consenso da American Academy of Sleep Medicine e da Sleep Research Society, 2015, de pelo menos 7 h por noite para adultos; materiais do CDC). Assuntos: atenção e tempo de reação, memória e aprendizado, humor e irritabilidade, fome e apetite, imunidade, risco de acidente com sono ao dirigir, e o efeito acumulado de várias noites curtas.
  - O tom é informativo, sem susto: fala do sono curto em geral, **nunca** "você corre risco de…", e não sugere diagnóstico.
  - Aparece quando há noites abaixo da meta, mas a pessoa pode abrir quando quiser e dispensar.
  - Muitas noites ruins seguidas (proposta: 14 noites seguidas abaixo da meta ou com a qualidade no degrau mais baixo; dia sem registro não quebra a contagem) mostram, só nesta tela, uma sugestão discreta de conversar com um profissional de saúde, como o apoio da Maré. Nunca notificação.
- Atalho a partir da subárea Rotina de sono, em Sono & Recuperação, nos Pilares.

### Santuário e Ciclos

- Cartão `sono` no painel: 1×1 a duração da última noite e um toque para registrar; 2×1 a semana; 2×2 a semana com a meta e as noites abaixo dela.
- Cartão nos Ciclos: a noite de hoje, a meta e o botão "Registrar a noite". O ciclo é marcado pelo registro: o checkbox abre o registro da noite, porque só a duração decide se a meta foi batida.
- Botões "Colocar nos Ciclos" e "Tirar dos Ciclos" no topo da tela, como na Maré e na Leitura.

### Importação do Samsung Health (fase 2)

- A pessoa escolhe o ZIP exportado (ou os CSVs do sono). O app lê no aparelho, mostra quantas noites achou e o período, e só grava depois do "Importar".
- Guarda as fases quando existem (profundo, leve, REM, acordado, em minutos) e o id do registro no Samsung Health, para importar de novo sem duplicar.
- Se a mesma noite já tiver um registro manual, a da pulseira substitui a manual e o recálculo da meta vale para os pontos daquele dia.
- Os nomes exatos dos arquivos e das colunas são conferidos com um export real de Matheus antes de escrever o leitor.

### Dados

- Tabela própria por registro, no esquema `progress_sync`, como `books` e `mood_entries` (lista em `src/lib/sync/records.ts`). O SQL é mostrado a Matheus antes de ser aplicado.
- Campos de cada registro:
  - `id`;
  - tipo (`noite` | `cochilo`);
  - dia local do acordar (`YYYY-MM-DD`);
  - início e fim (instantes);
  - minutos dormidos;
  - meta da noite em minutos;
  - origem (`manual` | `samsung_export`; depois `health_connect` | `healthkit`);
  - id externo (nulo no manual);
  - qualidade (1..5, opcional);
  - minutos para pegar no sono e despertares (opcionais);
  - minutos por fase (nulos sem pulseira);
  - nota.
- A meta e a escolha de estar nos Ciclos ficam na configuração do módulo no progresso, como a Botica em `user.botica`.
- Dado sensível (saúde, pela LGPD): apagar todos os registros, exportar em CSV ou JSON só por ação da pessoa, a nota nunca aparece em notificação.

## Sonhos (fase 2, construída em 22/12/2026)

Matheus (22/12/2026): o sonho faz parte do sono e é místico, então tem de estar **evidente** no módulo, com recados, como parte do lado místico do app. Entra como a **fase 2**, antes da importação do Samsung Health. Pontos decididos por Matheus em 22/12/2026. Construída na branch `feat/sonhos`, ainda sem publicar; o que saiu diferente do rascunho está em "Como ficou", abaixo.

### Desenho

- **Terceira aba** da tela `/repouso`, ao lado de Noite e Histórico: **Sonhos**. O atalho nos Pilares e no Mais passa a dizer "Sono e sonhos".
- **Ao salvar a noite**, a tela pergunta "Sonhou com algo?" e abre a anotação, quando o sonho ainda está fresco.
- **Registro:** texto livre, etiquetas (lugar, quem apareceu, tom: bom, estranho, pesadelo) e dois selos opcionais, **lúcido** e **recorrente**. O app não interpreta nem diagnostica.
- **Sonho sem noite** (acordou de madrugada e anotou): vale como registro avulso naquele dia.
- **Dados:** o mesmo `sleep_entries`, com `tipo: 'sonho'`; sem tabela nova e sem migração. O sonho se liga à noite do mesmo dia.
- **Luas do mês:** o dia com sonho anotado ganha uma marca, com a fase da lua da noite.
- **Cruzamentos** (Maré, noites curtas e pesadelos) só com o mínimo de 3 dias de cada lado e a ressalva de coincidência.
- **Privacidade:** o texto do sonho nunca sai do módulo (nem em cartão do Santuário, nem em recado, nem em notificação); entra em "Apagar todos os registros" e só vai para o arquivo exportado se a pessoa marcar.

### Como ficou

- **Marca nas luas do mês:** uma estrela no dia com sonho anotado e um círculo no dia em que a pessoa tentou lembrar. **A fase da lua da noite não entrou** (o app não tem esse cálculo para o Repouso; fica para a fase 3, junto dos padrões).
- **Cruzamentos** com Maré e noites curtas **não entraram**: ficam para a fase 3, com o mínimo de 3 dias de cada lado.
- **Sonho avulso:** o registro tem o dia em que a pessoa acordou, com ou sem noite registrada; vários sonhos no mesmo dia valem um só ponto.
- **Tentativa ("não lembro"):** uma por dia, guardada como `sonho.lembrou: false`; some sozinha quando um sonho com texto entra no mesmo dia. Dá para marcá-la na aba Sonhos e na pergunta que aparece ao guardar a noite.
- **Ciclo:** "Anotar o sonho" (Espiritualidade › Autoconhecimento, Água, +5), ligado e desligado nos ajustes do Repouso e nos Ciclos, fora da Harmonia do dia. Só um sonho com texto, do próprio dia, conclui o ciclo, venha o pedido de onde vier.
- **Dados:** a mesma tabela `sleep_entries`, sem migração. Nenhuma parte do módulo que lê noites e cochilos passou a ver o sonho.

- **À vista desde o Santuário (26/12/2026):** Matheus não achava os sonhos nem a projeção, porque o cartão do Santuário abre direto o registro da noite, que não tem abas. O registro ganhou "Anotar um sonho" no alto, e a aba Sonhos diz onde marcar sonho lúcido e projeção.

### Recados (ADR-023)

Calculados e em tom de convite, com texto sempre genérico, que nunca cita o sonho:

1. De manhã, havendo noite registrada ou vela apagada e nenhum sonho anotado: "Anotou o sonho? Ele escapa rápido."
2. À noite, na hora de dormir: convite a acender a vela (usa o lembrete de dormir que já existe).
3. "O diário de sonhos está quieto": **só para quem já guardou 3 sonhos e parou há 14 dias**, e dispensar esconde por 30 dias. Isso troca o "desligado por padrão" do rascunho: o recado só chega a quem já usa o diário, então não vira cobrança para quem nunca o abriu.

O segundo recado (à noite) **não foi feito**: o lembrete de dormir do Repouso já cobre a hora de acender a vela, e um recado diário de noite viraria cobrança. O "Não lembro" do recado da manhã fica na aba que o recado abre.

### Pontos (decisão de Matheus, 22/12/2026)

Salvar um sonho **vale 5 de Água**, e "não lembro" **não pontua**, mas fica marcado como tentativa.

- **Ciclo opcional "Anotar o sonho"**, de base comum **5 de Água**, uma vez por dia, que se conclui sozinho ao salvar o primeiro sonho do dia. Fora da Harmonia do dia (como o Sono da noite), com marcos e Faísca de Fogo comuns, sem Prana; sem o ciclo nos Ciclos, não há pontos.
- **Área e elemento:** o elemento vem da área do ciclo. Escolha minha, a conferir: **Espiritualidade › Autoconhecimento**, que já é Água. A área Sono & Recuperação é Terra e daria Terra.
- **"Não lembro do sonho":** um toque, sem texto, marca o dia com `lembrou: false`. Não conclui o ciclo e não paga. Aparece no histórico e nas luas do mês com uma marca própria ("tentou lembrar"), e conta como tentativa nos padrões, nunca como sonho.
- **O que conta como sonho:** o registro precisa de **texto** (só etiqueta não basta), para o ponto não virar um toque vazio. Escolha minha, a conferir.
- **Dia com os dois:** se houver "não lembro" e depois um sonho com texto no mesmo dia, vale o sonho e o ciclo se conclui. Editar um sonho para tirar o texto, ou apagá-lo, desfaz a conclusão.
- **Recado da manhã** ("Anotou o sonho?") oferece também "Não lembro", que registra a tentativa.
- **Risco a pesar:** pontuar pode estimular sonho que não houve. O limite de uma vez por dia e o texto obrigatório reduzem isso; o "não lembro" sem pontos ajuda a manter o hábito honesto.

## Fases

1. **Base, manual:** tabela, registro da noite e do cochilo, meta, ciclo "Sono da noite" com os pontos de Terra ao bater a meta, tela `/sono` com faixa de dias, semana, noites abaixo da meta e o cartão explicativo, cartão no Santuário e nos Ciclos, testes.
2. **Sonhos:** a aba, o registro, o "não lembro", os recados e o ciclo de Água com 5 pontos (seção Sonhos acima).
3. **Importação e padrões:** importação do Samsung Health; mês; regularidade (variação da hora de dormir e de acordar); cruzamentos com Maré, Treino, Ofício (fecha o L.4) e Hidratação, com o mínimo de 3 dias de cada lado e a ressalva de coincidência, como nos outros módulos; exportar.
4. **Em aberto, sem data:** app nativo com leitura automática do Health Connect e do Apple Saúde. Decisão de produto à parte.
5. **Depois, com o Prana (D.5):** recuperação do Prana pelo sono, regra de Matheus.

### Fase 3, padrões: como ficou (24/12/2026)

- **Regularidade:** quanto, em média, a hora de dormir e a de acordar se afastam do horário de costume nos últimos 30 dias, com 5 noites no mínimo. Até 30 min a tela diz "bem regulares"; até 1h, "variam um pouco"; acima, "variam bastante". Os cortes são escolha minha, a conferir. O fim de semana é comparado à semana com 3 noites de cada lado. O horário-alvo opcional não foi feito.
- **O que anda junto** (90 dias, 3 dias de cada lado): humor, energia, foco e desgaste do dia depois de noite na meta e depois de noite curta; a duração da noite depois de treino, de jornada acima de 8h e de meta de água; pesadelos depois de cada tipo de noite. Dia sem noite registrada não entra.
- **Lua:** a fase aparece escrita na noite e no sonho, e o sono médio por fase é uma curiosidade do Histórico. Não virou desenho nas luas do mês, porque ali a lua cheia já quer dizer meta batida.
- **Falta** a importação do Samsung Health, que espera um arquivo real.

## Perguntas em aberto para Matheus

Nenhuma. As respostas de 10/12/2026 são as decisões 7 a 14.
