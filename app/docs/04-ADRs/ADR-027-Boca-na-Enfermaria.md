---
title: "ADR-027: Boca na Enfermaria (mapa dos dentes)"
date: "2026-12-20"
status: "Aceito — desenho e pontos aprovados por Matheus em 22/12/2026. Fase 1 (dentes e rotina da boca) publicada em 22/12/2026, sem SQL. Fase 2 (aparelho e planos) publicada em 23/12/2026, também sem SQL. Fase 3 (fotos do sorriso) publicada em 23/12/2026, sem SQL"
---

# ADR-027: Boca na Enfermaria (mapa dos dentes)

## Contexto

Matheus quer um lugar para os dentes:

- lembrar de escovar e de passar fio dental;
- saber quais dentes a pessoa tem;
- registrar cárie, restauração, canal e implante;
- acompanhar o aparelho;
- não perder a volta ao dentista.

Quase tudo isso já cabe na [Enfermaria (ADR-020)](ADR-020-Modulo-Enfermaria.md). O que falta é ver a boca **dente por dente**. Por isso a proposta é uma lente dentro da Enfermaria, e não um módulo novo. Ao tocar em "Boca e dentes" no boneco, abre-se um mapa dos dentes (odontograma).

**XP e pontuação só mudam com aprovação de Matheus.** Nenhuma fórmula nova: só valem regras que já existem. O que ele decidiu está em "Decisões de Matheus".

A boca tem uma tela própria, `/enfermaria/boca`, porque faz algo que o resto da Enfermaria não faz: sugere e acompanha hábitos de todo dia (Matheus, 22/12/2026). Os dados, o consentimento e o "apagar tudo" são os da Enfermaria.

## Princípios

Valem os da Enfermaria, com o dente no lugar da parte:

1. **Registra, não diagnostica.** O app guarda o que a pessoa ou o dentista disse. Não sugere cárie, não lê raio-X e não indica tratamento.
2. **O mapa só mostra o que foi registrado.** Dente sem registro fica neutro. Neutro quer dizer "nada anotado", e não "saudável".
3. **Sem nota de saúde bucal.** Nenhuma porcentagem, ranking de sorriso ou comparação com outras pessoas.
4. **Boca de cada um.** Dente que falta, siso que nunca nasceu e dente de leite que ficou não são defeitos. O motivo é opcional.
5. **Não duplicar.** O problema continua sendo o problema da Enfermaria, a consulta continua sendo o atendimento, o remédio fica na Botica e o hábito é um ciclo comum.

## O que já existe e serve

| Já existe | Onde | Serve para |
|---|---|---|
| Parte "Boca e dentes", ligada à Odontologia | `src/lib/enfermaria/corpo.ts` | A porta de entrada do mapa |
| Problemas comuns da boca: cárie, gengivite, periodontite, bruxismo, afta, ATM | `COMUNS` em `corpo.ts` | As fichas do problema novo no dente |
| Problema com situação, notas e linha do tempo | ADR-020 | Cárie no dente 36, "investigando" a dor no siso |
| Atendimento que se repete (ciclo) e "Tem retorno?" | ADR-020 | Limpeza a cada 6 meses e manutenção do aparelho |
| Exame com foto e PDF no espaço `saude` | ADR-020, fase 2 | Panorâmica, tomografia, periapical |
| Parte ausente ou com prótese | ADR-020, fase 3 | O modelo para dente ausente, implante e ponte |
| Resumo para o médico | ADR-020, fase 3 | Leva a boca para o dentista |
| Subárea Saúde bucal | `sub-saude-fisica-bucal` | Área dos ciclos e encargos da boca |
| Ciclo de módulo com meta no dia (`dailyTracking`), como o da Hidratação | Ciclos | Contar 2 ou 3 escovações |

## Desenho

### O mapa dos dentes

- **Desenho novo em SVG** com as duas arcadas, a de cima e a de baixo, e cada dente separado. Figura neutra, sem traços de idade.
- **Direita e esquerda são as da pessoa**, como no boneco: olhando de frente, o lado direito dela aparece à esquerda da tela. O nome do lado aparece sempre por extenso.
- **32 dentes permanentes**, na numeração de dois dígitos usada na odontologia (FDI): de 11 a 18 em cima à direita, de 21 a 28 em cima à esquerda, de 31 a 38 embaixo à esquerda e de 41 a 48 embaixo à direita. Cada dente tem nome por extenso: "Primeiro molar inferior esquerdo (36)".
- **Toque:** com 16 dentes numa fileira, cada um fica menor que os 44 px de [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md). Por isso o toque escolhe o dente mais próximo e abre uma folha com os vizinhos, para corrigir, como no boneco. Também dá para ampliar um quadrante, que é um quarto da boca.
- **Lista ao lado do desenho:** tudo o que se faz no mapa também se faz pela lista de dentes, por quadrante, com teclado e leitor de tela.
- **Siso:** os quatro aparecem como os outros. Quem não tem marca "ausente" ou "incluso". O app não pergunta nada na primeira abertura.

### Estado de cada dente

Três camadas, todas opcionais:

**1. O dente está lá?** (uma escolha)

| Presença | No mapa |
|---|---|
| Sem registro | o dente, sem marca nenhuma |
| Incluso (não nasceu ou está preso no osso, comum no siso) | só o contorno, pontilhado |
| De leite que ficou | menor, com o nome "de leite" |
| Ausente | contorno tracejado; mostra o que está no lugar |

Não há "presente": um dente sem registro já aparece na boca, e marcar os 28 ou 32 um por um não diria nada a mais.

Para o dente ausente, o que está no lugar: **nada**, **implante**, **ponte** (dente que se apoia nos vizinhos) ou **prótese removível**. O motivo (extraído, nunca nasceu, caiu) é opcional, com "desde" no ano ou no mês. É a mesma ideia do "sem a parte ou com prótese" do boneco.

**2. O que já foi feito nele** (vários, cada um com "desde" opcional)

Restauração, canal, coroa, faceta, selante, pino. O mapa mostra um sinal pequeno para cada um, com cor **e** forma, porque cor sozinha não pode informar. O que a pessoa anota como já feito é só registro e nunca paga (Matheus, 22/12/2026).

**3. O que está planejado** (vários; fase 2)

Implante, coroa, canal, extração, faceta, clareamento, ou um nome livre. Cada plano tem uma situação:

| Situação do plano | Quer dizer |
|---|---|
| Pensando | A pessoa cogita, sem indicação |
| Indicado | O dentista indicou; o app só anota o que foi dito |
| Em andamento | Já começou |
| Feito | Passa a "o que já foi feito" quando a pessoa confirma |
| Desisti | Sai do mapa e fica no histórico |

Um plano pode valer para vários dentes (os quatro sisos numa ida só) ou para a boca toda (clareamento). Com o plano em aberto, o mapa mostra uma bandeirinha do lado de dentro do dente.

**O estado só muda quando a pessoa muda.** Concluir uma etapa não troca o dente sozinho: o app pergunta, por exemplo, "O dente 36 agora tem implante?". Dá para encerrar o plano sem anotar nada no dente, desistir e retomar.

### Problemas no dente

- O problema da Enfermaria ganha os **dentes** como local opcional, além da parte "Boca e dentes". Uma cárie fica no 36; uma gengivite pode ficar na boca toda, sem dente.
- No mapa, o dente com problema segue as cores e os padrões das situações do ADR-020: ativo preenchido, investigando pontilhado, em recuperação listrado, acompanhando só o contorno e resolvido sem pintura.
- As fichas de nomes comuns continuam as da boca. Sem sintomas, para não virar autodiagnóstico.

### Atendimentos e o que foi feito

- O atendimento ganha os **dentes** como campo opcional ("restauração no 36 e no 37").
- Depois do "Fui" num atendimento de Odontologia com dentes, o app pergunta uma vez: **"Fizeram algo nestes dentes?"**, com os tipos de "o que já foi feito" (restauração, canal…). A resposta entra no dente com o dia e com a ligação ao atendimento, sem ser digitada de novo. "Nada desta vez" também é resposta, e o dente continua aberto para anotar depois. Cada dente responde por si: numa mesma ida, um pode ser restaurado e outro, extraído.
- A **limpeza** é um atendimento que se repete, como o "Dentista a cada 6 meses" que o ADR-020 já previa.

### Aparelho e outros estados da boca

Aparelho é um estado da boca, e não um problema, assim como a prótese é um estado do corpo.

- **Tipos:** fixo, alinhador transparente, móvel, contenção e placa noturna (para bruxismo).
- **Campos:** arcada (de cima, de baixo ou as duas), desde, previsão de término opcional e até quando, ao terminar. Os aparelhos que terminaram ficam no histórico, para a linha do tempo mostrar "aparelho de 2024 a 2026, contenção desde então".
- **"Pretendo pôr":** quem ainda não usa marca o aparelho como pensado ou indicado. Ele não aparece no mapa até estar em uso.
- **No mapa:** um traço discreto sobre a arcada, com forma própria para cada tipo: fio com bráquetes, fio por dentro, arco da frente ou faixa translúcida.
- **O que se repete vira ciclo**, ligado ao aparelho como os ciclos de tratamento ligados a um problema:
  - manutenção mensal (atendimento que se repete);
  - troca do alinhador a cada 14 dias;
  - elástico todo dia;
  - contenção ou placa toda noite.
- **Os lembretes do aparelho só são oferecidos a quem usa um,** e param quando o último daquele tipo termina ou é apagado. O histórico e os pontos ficam. A manutenção que se repete não para sozinha: é um atendimento, e a pessoa encerra por lá.
- **A troca do alinhador** conta da última troca, como a da escova. O intervalo é da pessoa (de 2 a 90 dias; sugestão: 14).

### Fotos do sorriso

Fotos opcionais antes, durante e depois do aparelho ou de um tratamento, para a pessoa comparar.

- **Quatro ângulos:** sorriso, dentes juntos, lado direito e lado esquerdo. Cada um só se compara com ele mesmo.
- **Tirar ou escolher:** a câmera é a mesma do Espelho ([ADR-024](ADR-024-Modulo-Espelho.md)), com uma moldura deitada, do tamanho da boca. Dá para escolher uma foto antiga do aparelho e dizer o dia dela.
- **Encaixar:** depois da foto, a pessoa aproxima e arrasta até a boca caber na moldura, com a foto anterior por cima, bem clara. Só o pedaço encaixado é guardado, e não o rosto inteiro.
- **Comparar:** uma cortina entre dois dias, a escolha de qual foto é o antes e qual é o depois, e o tempo passando de uma à outra.
- **Só por toque:** a tela da Boca diz quantas fotos há e de quando é a mais nova, sem mostrar nenhuma. Quem abre a Boca para marcar a escovação pode ter alguém ao lado.
- **Sem análise:** o app não dá nota, não escreve legenda sobre os dentes e não manda a foto para IA. As fotos não entram no resumo para o médico, no Santuário nem em recados.
- **Precisa de conta e internet,** porque a foto fica no servidor. Apagar tira o arquivo do servidor, e "Apagar tudo da Enfermaria" leva todas.

### Implante e outros tratamentos em etapas

Um plano no dente pode ter **etapas**. A etapa se marca à mão ou ganha uma ida ao dentista pelo botão "Marcar": quando a ida acontece, a etapa conta como feita, e desfazer o "Fui" a devolve. Quem paga, quando paga, é a ida. Para o implante, o app oferece um roteiro para a pessoa aceitar, tirar ou mudar:

1. Avaliação e tomografia
2. Extração, se houver
3. Enxerto, se o dentista indicar
4. Cirurgia do pino
5. Espera até a coroa (a pessoa anota a previsão; o app não calcula)
6. Moldagem
7. Coroa

O app não diz quais etapas a pessoa precisa. O roteiro só poupa digitação. Canal com coroa e extração do siso podem ter roteiros parecidos, mais curtos.

### Rotina da boca

No alto da tela da boca. Nada vem ligado: a pessoa escolhe o que quer e quantas vezes por dia.

| Hábito | Como entra |
|---|---|
| Escovar os dentes | Ciclo diário com meta no dia (sugestão: 3; de 1 a 5) |
| Passar fio dental | Ciclo diário com meta no dia (sugestão: 1) |
| Limpar a língua, enxaguante | Ciclos diários, opcionais |
| Trocar a escova | Uma manutenção a cada 90 dias da última vez (a pessoa muda o intervalo e a última troca), guardada com as do Espelho e mostrada só aqui |
| Voltar ao dentista | Um atendimento "a marcar" com prazo de 6 meses, que aparece 14 dias antes |
| Elástico, contenção, placa | Ciclos diários, só para quem marcou o aparelho em uso (fase 2) |
| Trocar o alinhador | Ciclo a cada 14 dias da última troca (de 2 a 90), só com alinhador em uso (fase 2) |

- São ciclos com `sourceModule: 'modulo_enfermaria'`, `sourceRefId: 'boca:<hábito>'` e área Saúde Física › Saúde bucal. Continuam da pessoa se a Enfermaria for apagada.
- **Marcar nos dois lugares (Matheus, 22/12/2026):** cada escovação se marca na boca ou no cartão do ciclo. Ao chegar à meta do dia, o ciclo conclui sozinho; abaixo dela, a conclusão se desfaz. A caixinha do ciclo marca de uma vez o que falta para a meta, como na Hidratação.
- **Mudar a meta** vale de hoje em diante; os dias que passaram ficam com a meta que tinham.
- **Parar um hábito** encerra o ciclo ontem e guarda o histórico; ligar de novo reabre o mesmo ciclo.
- Os lembretes são os que os ciclos já têm. A boca não manda notificação própria.
- **A escova só aparece na Boca (Matheus, 22/12/2026):** usa o registro e o ciclo das manutenções do Espelho, sem criar outro, mas o Espelho não a mostra nem a sugere. Quem já a usava lá a encontra aqui, com o histórico. O recado de prazo é da Enfermaria e não diz o que é. Também não entra em "Desta semana" (Matheus, 23/12/2026): é um aviso, não algo a cumprir na semana; a troca do alinhador entra.

### Onde aparece

- **Enfermaria › Corpo:** a folha de "Boca e dentes" ganha "Abrir a Boca: dentes e rotina", ao lado dos problemas da boca. O mapa é uma tela da Enfermaria, e o endereço não leva número de dente nem nome de problema.
- **Folha do dente:** estado, problemas, o que já foi feito, atendimentos e a linha do tempo dele.
- **Pilares:** a subárea Saúde bucal abre a tela da boca.
- **Resumo para o médico:** ganha uma seção "Boca", opcional: os dentes ausentes e o que está no lugar, o que já foi feito, os planos em andamento e o aparelho.
- **Temporal e Santuário:** nada novo. O atendimento aparece como no ADR-020, sem especialidade nem nome por padrão.
- **Recados (Matheus, 23/12/2026):** saem pela Enfermaria ([ADR-023](ADR-023-Recados-do-Santuario.md)), sem dizer dente, dentista nem aparelho. A volta ao dentista avisa de 14 dias antes do prazo em diante, como qualquer atendimento para marcar; a troca da escova e a do alinhador avisam depois do dia, num recado só. Escovação, planos e fotos não têm recado. Testes em `tests/enfermaria/boca-recados.test.mjs`.
- **Treinos:** nada. A boca já fica fora do lembrete do ADR-020.

## Pontuação (aprovada por Matheus em 22/12/2026)

Nenhuma fórmula nova. Tudo segue regras em vigor:

| O quê | Como entra | Paga |
|---|---|---|
| Escovar, fio dental, língua, enxaguante | Ciclo comum | Como qualquer ciclo, uma vez no dia, ao chegar à meta |
| Trocar a escova | Cuidado do Espelho ([ADR-024](ADR-024-Modulo-Espelho.md)) | Base 5, como as outras manutenções |
| Ida ao dentista que já tinha passado quando foi anotada | Só registro | Não paga |
| Limpeza e consulta que se repetem | Atendimento que se repete (ADR-020) | Como um ciclo comum, base 5, só no "Fui" |
| Manutenção do aparelho | Atendimento que se repete (ADR-020) | Idem |
| Consulta ou retorno único, inclusive uma ida para restaurar | Encargo (ADR-020) | Como qualquer encargo, só no "Fui" |
| Elástico, alinhador, contenção, placa | Ciclo comum | Como qualquer ciclo |
| Cirurgia (extração de siso, pino do implante) | Procedimento (ADR-020) | Não paga |
| Mapa, estado do dente, plano, aparelho, foto, "o que foi feito" | Só registro | Não paga |

- **Só paga o que for feito de agora em diante** (Matheus, 22/12/2026): o que a pessoa anota como já feito é só registro. Vale para os dentes e para uma ida de Odontologia cadastrada direto como "Já fui" num dia que passou: ela entra no histórico sem encargo e sem pontos. Uma ida marcada antes, ou a de hoje, paga no "Fui" como sempre.
- **"O que foi feito" não paga à parte.** A ida ao dentista já pagou no "Fui"; registrar a restauração é só registro.
- **Prana:** nada.

## Privacidade

Vale tudo o que o ADR-020 diz sobre dado de saúde.

- **O mesmo consentimento.** A boca entra no da Enfermaria, sem tela nova.
- **Nada em endereço, log ou notificação.** Número de dente, problema e plano não vão em URL, log, notificação ou mensagem de erro.
- **Fotos do sorriso e radiografias** ficam no espaço privado `saude`, redesenhadas no aparelho, como as outras fotos do módulo.
- **Exportar, apagar e cópia de segurança.** Entram no exportar e no apagar tudo da Enfermaria e na cópia de segurança, em texto legível, como o resto do módulo.
- **Nada vai para IA.** A leitura de radiografia por IA fica fora, junto com as outras funcionalidades de IA do app.

## Ligações com outros módulos

- **Ciclos e encargos:** como no ADR-020, `sourceModule: 'modulo_enfermaria'`.
- **Botica:** o remédio receitado depois de uma extração segue o caminho da receita (ADR-020, fase 2).
- **Espelho ([ADR-024](ADR-024-Modulo-Espelho.md)):** a troca da escova usa o motor de manutenções dele, mas mora na Boca. Clareamento e faceta ficam aqui, como plano no dente, porque são feitos por dentista.
- **Listas ([ADR-028](ADR-028-Modulo-Listas.md)):** a troca da escova tem "Pôr na lista", que leva "Escova de dente" para o mercado (Matheus, 23/12/2026). Só vai se a pessoa tocar, em qualquer dia; comprar não marca a troca nem paga, e "Troquei" não tira o pedido da lista.
- **Cofre:** nenhuma ligação por enquanto. O custo do tratamento pode ir numa nota.

## Dados (sem SQL)

Tudo cabe nas tabelas e nos `kind` que a Enfermaria já tem ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)):

| Registro | Tabela e `kind` | Id | Campos novos em `data` |
|---|---|---|---|
| Dente | `health_items`, `parte` | `dente:<número>` (`dente:36`), igual em todos os aparelhos | `parte: 'boca-dentes'`, `dente`, presença, motivo, o que está no lugar, desde, o que já foi feito (com o atendimento de origem), nota |
| Plano | `health_items`, `parte` | `plano:<uuid>` | `parte: 'boca-dentes'`, `plano` (tipo), nome, dentes, situação, etapas (nome, feita, previsão, atendimento ligado), nota, criado em, fechado em |
| Aparelho | `health_items`, `parte` | `aparelho:<uuid>` | `parte: 'boca-dentes'`, `aparelho` (tipo), arcada, pretende, desde, previsão, até, nota |
| Foto do sorriso | `health_items`, `parte` | `sorriso:<uuid>` | `parte: 'boca-dentes'`, `sorriso` (ângulo), dia, arquivo (caminho no espaço `saude`), criada em |
| Problema | `health_items`, `problema` | o de sempre | `dentes?: number[]` |
| Atendimento | `health_records`, `atendimento` | o de sempre | `dentes?: number[]`, `soRegistro?: true` (ida de Odontologia que já tinha passado) |

- **O catálogo dos 32 dentes é código do app,** sem tabela, com número, nome, arcada, quadrante e tipo (incisivo, canino, pré-molar, molar).
- **Calculados, não guardados:** a aparência do mapa, a linha do tempo do dente e a seção "Boca" do resumo.
- **Cada plano e cada aparelho é um registro próprio** (mudou na construção da fase 2; o desenho anterior guardava os planos dentro do dente e os aparelhos num registro `boca`). Assim um plano vale para vários dentes ou para a boca toda, mexer num dente não toca nos planos dele, e dois aparelhos da pessoa editando coisas diferentes não se sobrescrevem.
- **Por que a boca não usa `parte:boca-dentes`:** o formulário de "Corpo de cada um" (`prepararParteDoCorpo`) monta o registro da parte do zero, só com falta, órgãos e nota, e o apaga quando os três estão vazios. Uma versão antiga que salvasse a parte "Boca e dentes" apagaria os aparelhos. Com ids próprios (`dente:<número>`, `plano:`, `aparelho:` e `sorriso:`), esse formulário nunca encontra os registros da boca.
- **Versões antigas do app** recebem registros `parte` com `dente`, `plano`, `aparelho` ou `sorriso`:
  - "Seu corpo" (`resumoDoCorpo`) e `ausencias()` já os ignoram, porque a boca não é membro e não tem órgão retirado (conferido no código em 20/12/2026);
  - editar um problema numa versão antiga apaga os campos que o formulário não mostra, e apagaria `dentes`. O mesmo defeito já apagava os remédios e ciclos ligados ao problema, e o resultado e os arquivos de um exame. Corrigido na loja em 22/12/2026: o que o formulário não manda fica como estava. A correção deve ser publicada antes do mapa.

## Fases

1. **Dentes e rotina:**
   - Desenho e lista, com o estado de cada dente (presença, o que está no lugar, o que já foi feito).
   - Problemas e atendimentos ligados a dentes, e "Fizeram algo nestes dentes?" depois do "Fui".
   - Folha do dente com a linha do tempo, e a seção "Boca" no resumo.
   - Rotina da boca, marcada aqui ou nos Ciclos.
   - Testes em `tests/enfermaria/boca.test.mjs`.
2. **Aparelho e planos:** aparelhos da boca com os ciclos ligados, planos por dente com situação ("pretendo pôr aparelho", implante), roteiro do implante e de outros tratamentos em etapas. Testes em `tests/enfermaria/boca-planos.test.mjs`.
3. **Fotos do sorriso,** com comparação. Testes em `tests/enfermaria/boca-sorriso.test.mjs`.

## Decisões de Matheus (22/12/2026)

1. **Lugar:** dentro da Enfermaria, com tela própria, porque sugere escovar e passar fio.
2. **Pontos:** só paga o que for feito de agora em diante. O que se anota como já feito fica só de registro.
3. **Escovação:** marca-se na boca ou nos Ciclos, e conclui quando a pessoa chega à meta que ela mesma escolheu.
4. **Desenho das arcadas:** a primeira versão, já boa, é da IA; Fábio vê depois.

Sem objeção dele, seguem as propostas: nome do dente por extenso com o número ao lado, e as faces do dente fora.

5. **Troca da escova:** sai do Espelho e fica só na Boca (Matheus, 22/12/2026, depois da publicação da fase 1).

## Fora do escopo

- Diagnóstico ou triagem de sintomas, e leitura de radiografia (por IA ou não).
- Mapa de dentes de leite completo e perfis de filhos.
- Faces do dente, dentes extras (supranumerários) e medida da gengiva (periograma).
- Agendamento com clínica e integração com plano odontológico.
- Orçamento do tratamento no Cofre.
- Comparação de sorrisos entre pessoas.
- Modelo em 3D da boca.
