---
title: "ADR-020: Módulo Enfermaria (saúde pelo mapa do corpo)"
date: "2026-12-17"
status: "Aceito — desenho e pontos aprovados por Matheus em 17/12/2026, com o nome Enfermaria. Fase 1 publicada em 17/12/2026 (migração sync_enfermaria aplicada). Fase 2 publicada em 18/12/2026 (migração arquivos_da_saude aprovada por Matheus e aplicada no mesmo dia). Fase 3 publicada em 18/12/2026, sem SQL novo. Fase 4 aprovada e publicada em 18/12/2026, sem SQL. Fechamento (tratamento no problema, sem pagar duas vezes, detalhes no Temporal) em 18/12/2026, sem SQL"
---

# ADR-020: Módulo Enfermaria (saúde pelo mapa do corpo)

## Contexto

Matheus quer um módulo de saúde que ligue as partes do corpo às doenças e às especialidades médicas: um boneco em que se toca no ombro e se vê o que há ali, que mostra uma lesão em recuperação e que aparece sem a perna de quem não tem a perna. Também quer guardar consultas, retornos, receitas, tratamentos e exames.

O básico, nas palavras dele, são as especialidades ligadas às partes do corpo.

A área já existe: **Saúde Física** (`area-saude-fisica`, Terra), com Check-ups médicos, Saúde bucal, Saúde da pele, Coluna e postura, Visão, Saúde hormonal, Exames de rotina e Medicamentos e tratamentos. Só a última tem módulo, a Botica. Fisioterapia é subárea de `area-saude`.

Hoje uma consulta vira um encargo solto, a receita fica na galeria do celular e o retorno se perde. O módulo junta tudo em volta do problema:

**localizar → cuidar → acompanhar → lembrar**

O nome Enfermaria foi escolhido por Matheus e lembra a ala de cura de uma escola de magia. Evita "Saúde", que já é uma aba do Treinos.

**XP e pontuação só mudam com aprovação de Matheus.** O desenho foi aprovado em 17/12/2026, e o SQL da fase 1 também, no mesmo dia.

## Princípios

1. **Registra, não diagnostica.** O app guarda o que a pessoa ou o profissional disse. Não sugere doença, não interpreta exame e não indica tratamento.
2. **O boneco só mostra o que foi registrado.** Sem registro, a parte fica neutra. Neutra quer dizer "nada anotado", e não "saudável".
3. **Sem nota de saúde.** Nenhuma porcentagem de recuperação, pontuação do corpo ou comparação com outras pessoas.
4. **Corpo de cada um.** Uma parte ausente não é defeito nem doença, e o app não pergunta o motivo.
5. **Não duplicar.** Remédio mora na Botica, medida do corpo em "Meu corpo", humor na Maré. A Enfermaria aponta para eles.

## Desenho

### O boneco

- Desenho novo em SVG, de **frente e costas**, com cada parte separada. O manequim de "Meu corpo" é uma imagem única, só de frente, e continua lá. A figura dos exercícios tem partes, mas só as vistas de lado e de frente; serve de referência de estilo.
- Figura neutra, sem traços de sexo nem de idade.
- **Direita e esquerda são as da pessoa.** De frente, o ombro direito dela aparece à esquerda da tela. Por isso o nome do lado aparece sempre por extenso.
- **Toque:** escolhe a parte mais próxima e abre uma folha com as vizinhas, para corrigir. Cotovelo e punho são menores que os 44 px exigidos em [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md).
- **Lista ao lado do desenho:** tudo o que se faz no boneco também se faz por uma lista de partes, com teclado e leitor de tela.

### Partes do corpo

| Grupo | Partes |
|---|---|
| Cabeça | cabeça, olhos, ouvidos, nariz e garganta, boca e dentes |
| Tronco, frente | pescoço, peito, barriga, pelve |
| Tronco, costas | coluna cervical, coluna torácica, coluna lombar, costas, glúteos |
| Braços (direito e esquerdo) | ombro, braço, cotovelo, antebraço, punho e mão |
| Pernas (direita e esquerda) | quadril, coxa, joelho, perna, tornozelo e pé |
| Sem ponto no desenho | **corpo todo**, pele, mente |

"Corpo todo" recebe diabetes, pressão alta, alergia e o que mais não tem um lugar. Os três últimos são botões ao lado do boneco.

### Especialidades

Cada parte leva a uma ou mais especialidades, com uma linha sobre o que cada uma cuida. Começo do catálogo:

| Parte | Quem procurar |
|---|---|
| Ombro, cotovelo, quadril, joelho e tornozelo | Ortopedia, Fisioterapia, Reumatologia |
| Colunas | Ortopedia, Neurocirurgia, Fisioterapia |
| Cabeça | Neurologia |
| Olhos | Oftalmologia |
| Ouvidos, nariz e garganta | Otorrinolaringologia |
| Boca e dentes | Odontologia |
| Pescoço | Endocrinologia (tireoide), Cirurgia de cabeça e pescoço |
| Peito | Cardiologia (coração), Pneumologia (pulmões), Mastologia (mamas) |
| Barriga | Gastroenterologia (estômago, fígado e intestino), Nefrologia (rins) |
| Pelve | Ginecologia, Urologia, Coloproctologia |
| Pele | Dermatologia |
| Corpo todo | Clínica médica, Medicina de família, Endocrinologia, Reumatologia, Alergia e imunologia |
| Mente | Psiquiatria, Psicologia |

- **Clínica médica e Medicina de família aparecem em todas as partes**, para quem não sabe por onde começar.
- O título é "Quem cuida desta parte", e não "Você precisa de". Uma dor pode vir de outro lugar, e a tela diz isso.
- A folha traz uma linha fixa: em emergência, ligue 192 (SAMU).
- Pelve mostra todas as especialidades, sem perguntar o sexo.
- O catálogo vai dentro do app, igual para todos. Os nomes médicos foram conferidos em 17/12/2026 com a lista A da Resolução CFM nº 2.472/2026 (55 especialidades); fisioterapia, fonoaudiologia, odontologia e psicologia aparecem marcadas como profissões de saúde com conselho próprio. O texto ainda deve ser revisto por alguém da saúde.

### Problemas

É o centro do módulo. Pode ser doença, lesão, dor sem nome ainda ou algo a acompanhar.

| Campo | Detalhe |
|---|---|
| Nome | Obrigatório, como a pessoa chama: "ombro travando", "hérnia de disco" |
| Local principal | Uma parte, com o lado quando houver |
| Também afeta | Outras partes. Na hérnia de disco: coluna lombar, e afeta a perna direita |
| Situação | Ver abaixo |
| Desde | Opcional; aceita só o mês ou só o ano |
| Especialidade e profissional | Opcionais |
| Notas | Linhas com data, que formam a linha do tempo |

| Situação | No boneco |
|---|---|
| Ativo | preenchido |
| Investigando | pontilhado |
| Em recuperação | listrado |
| Acompanhando (crônico, controlado) | só o contorno |
| Resolvido | não pinta; fica no histórico |

- Cada situação tem cor **e** padrão, porque cor sozinha não pode informar. As cores saem dos tokens do design system.
- Vários problemas na mesma parte: vale a primeira situação na ordem da tabela, e a folha mostra quantos são.
- Uma parte só "também afetada" aparece mais clara, ligada ao local principal.
- A situação só muda quando a pessoa muda. O app não declara ninguém recuperado.
- Cadastrar leva três passos: parte, nome e situação.

### Consultas e retornos

Uma coisa só, o **atendimento**, para o que foi marcado virar histórico sem ser digitado de novo.

- **Tipos:** consulta, retorno, exame, sessão, procedimento ou cirurgia, e pronto atendimento.
- **Situação:** a marcar, marcado, aconteceu ou cancelado.
- **Campos:** dia e hora, profissional, especialidade, local, problemas ligados, o que perguntar e o que foi dito.
- **O que se repete** (terapia toda semana, fisioterapia, dentista a cada 6 meses) vira um **ciclo**, com a agenda que os Ciclos já têm. Cada dia do ciclo é um atendimento.
- Passado o dia de um marcado, o app pergunta uma vez: **"Foi à consulta?"**, com "Fui", "Não fui", "Foi cancelada" e "Remarcar".
- Depois do "Fui": **"Tem retorno?"** A resposta cria um retorno *a marcar*, com prazo opcional ("até 15/01").
- Um retorno a marcar aparece no início do módulo 14 dias antes do prazo e continua lá, sem tom de cobrança, até ser marcado ou dispensado.
- **O app não agenda com a clínica.** Só anota. Agendar de verdade depende de integração com cada clínica ou plano e está fora do escopo.

**Profissionais:** nome, especialidade, local e telefone opcional. Servem para não digitar de novo.

### Receitas e tratamentos (fase 2)

- **Receita:** dia, profissional, problema, validade opcional, fotos ou PDF e os itens da Botica que nasceram dela.
- "Cadastrar na Botica" abre o assistente da Botica. O app **não lê** a receita nem preenche dose.
- Apagar a receita não apaga o item da Botica, e apagar o item não apaga a receita.
- **Tratamento** não é uma entidade nova. No problema, aparecem juntos os itens da Botica, os ciclos (fisioterapia, exercício em casa) e os atendimentos ligados a ele.
- **Como ficou (18/12/2026):** a seção "Tratamento" do problema junta os itens da Botica ligados direto a ele e os das receitas dele, e os ciclos da pessoa ligados a ele; itens arquivados e ciclos encerrados saem. Ligar não muda pontos.

### Exames (fase 2)

- **Pedido:** dia, profissional, problema e a lista de exames, uma linha por exame.
- **Cada exame:** a fazer, marcado, feito ou com resultado. Resultado aceita texto, fotos e PDF.
- O app não diz se um valor está bom ou ruim.
- **Como ficou (18/12/2026):** o exame é o próprio atendimento do tipo exame, sem um registro `exame` à parte: o pedido é a lista de exames da ida (cada linha vira um atendimento com encargo), e o resultado (texto, dia em que saiu, fotos e PDF) fica nele. "Feito" continua sendo o "Fui"; guardar o resultado não paga. O `kind` `exame` da tabela fica reservado.

### Corpo de cada um (fase 3)

- **Parte ausente** é um estado do corpo, e não um problema. Marcar uma parte marca as que vêm depois dela: sem o joelho, ficam sem desenho a perna, o tornozelo e o pé.
- A pessoa escolhe como o boneco aparece: **sem a parte** ou **com prótese**.
- A parte onde o membro termina continua clicável, para registrar coto, prótese ou dor fantasma.
- Órgão ausente (rim, útero, vesícula) entra na lista da parte, sem mudar o desenho.
- **Como ficou (18/12/2026):** um registro `parte` por parte, com id previsível (`parte:joelho:esquerdo`), para dois aparelhos não criarem dois. Só braços e pernas, com lado, podem faltar; se duas marcas se cruzam no mesmo membro, vale a mais perto do tronco. Parte ausente fica só no contorno tracejado e não se toca; com prótese, fica tracejada e se toca. A parte antes da falta (o coto) mostra o que vem depois e deixa mudar. Os órgãos que podem ser marcados estão no catálogo, ligados à parte. A lista "Seu corpo" fica abaixo do boneco. Nada disto paga.

### Estrutura e doenças comuns (fase 3)

- Ao registrar, dá para dizer **onde exatamente**: músculo, articulação, osso, nervo, tendão ou ligamento, pele ou órgão. É opcional, e "não sei" é uma resposta.
- Cada parte oferece uma lista curta de problemas comuns (cerca de 5 a 10), só para poupar digitação. A pessoa sempre pode escrever o dela.
- A lista é de nomes. Sem sintomas, para não virar autodiagnóstico, e sem importar a CID inteira.
- **Como ficou (18/12/2026):** os nomes comuns aparecem como fichas no problema novo, enquanto o nome está vazio; "onde exatamente" fica em "Mais detalhes" e aparece na página do problema. A lista de nomes ainda precisa da revisão de alguém da saúde.

### Resumo para o médico (fase 3)

Texto montado no próprio aparelho, como a lista da Botica: problemas em aberto, atendimentos recentes, exames e, se a pessoa quiser, os remédios em uso. Sai só quando ela pede. O app não envia nada.

**Como ficou (18/12/2026):** fica na aba Papéis. A pessoa escolhe o período (6 meses, 1 ano ou 2 anos) e se inclui as partes ausentes e os órgãos e os remédios dos Elixires. Entram os problemas em aberto, os atendimentos e exames feitos no período (com o texto do resultado), os tratamentos que se repetem (quantos dias e de quando a quando) e as receitas em validade. As anotações ficam de fora: são da pessoa. A página do problema ganhou a **linha do tempo**, calculada, com o que aconteceu: quando começou, atendimentos feitos, sessões, resultados, receitas e anotações.

### Caderno das sessões (23/12/2026)

Pedido de Matheus para a terapia; vale para todo atendimento que se repete, menos exame. O atendimento único continua com "O que perguntar" e "O que foi dito".

- **Para levar:** uma lista que a pessoa vai juntando entre uma sessão e outra. Marcar guarda em "Já levei".
- **Sessões:** os dias em que a pessoa foi e os dias anotados. Em cada um, o que ficou (até 4.000 letras) e o combinado até a próxima (até 1.000). Uma anotação por dia.
- **Combinado até a próxima:** o da anotação mais nova, com um "Fiz" só para acompanhar.
- **Onde:** seção "Caderno das sessões" na aba Agenda, página `/enfermaria/sessoes/<id>`, cartão do ciclo (só o link) e, logo depois do "Fui" na Enfermaria, a pergunta "Quer anotar como foi?".
- **Não paga** e não marca a ida: o "Fui" continua sendo a conclusão do ciclo.
- **Privacidade:** o texto não aparece nos Ciclos, no Temporal, nos recados nem no resumo para o médico. Apagar o atendimento leva o caderno; apagar um problema só o leva junto com o atendimento.
- **Dados, sem SQL:** `health_records`, `kind` `nota`, sem `problemaId`: uma anotação por dia (`sessao:<atendimento>:<dia>`) e um registro por linha a levar, para dois aparelhos se somarem.

### Lembrete no Treinos (fase 4) — aprovado por Matheus em 18/12/2026

**O que é:** um lembrete, e não uma orientação. O app não sabe o que a pessoa pode ou não fazer, e diz isso.

- **Onde:** antes de iniciar: na prévia do treino, acima de "Seu programa"; no cartão do treino em "Meus treinos", acima de "Executar agora" (que pula a prévia); e no plano do dia, acima dos treinos planejados ainda não feitos:
  > Você tem um registro no ombro direito. O app só lembra: quem sabe o que você pode fazer é quem te acompanha. · Ver na Enfermaria
- **Sem o nome do problema:** fora da Enfermaria aparece só a parte do corpo, como nos encargos ("Exame 1 de 2"). Quem olha a tela na academia não lê "hérnia". O link leva só o id.
- **Quais problemas:** os ativos, os em recuperação e os investigando (Matheus, 18/12/2026: uma dor ainda sem nome também merece o lembrete), pelo lugar onde ficam e pelas partes que "também afetam" (a hérnia na lombar que afeta a perna lembra num treino de perna). Acompanhando e resolvido não lembram. Partes ausentes, próteses e órgãos retirados não lembram: são o corpo, e não um problema.
- **Quando um treino usa uma parte:** pelos músculos de cada exercício, os mesmos que acendem a figura (os primários ou, sem eles, os que têm 25% ou mais da distribuição). Secundários não contam, para o lembrete não aparecer em todo treino. Se o treino não tem músculos informados, vale a modalidade: corrida e ciclismo usam as pernas e a lombar; natação, ombros e lombar.
- **Tabela de correspondência (músculo → parte do corpo), sem lado:**

  | Parte da Enfermaria | Músculos do Treinos |
  |---|---|
  | Ombro | ombros, deltoide posterior, peito, dorsais |
  | Braço | bíceps, tríceps |
  | Cotovelo | bíceps, tríceps, antebraço |
  | Antebraço, punho e mão | antebraço |
  | Peito | peito, serrátil |
  | Barriga | abdômen, oblíquos |
  | Coluna cervical | trapézio e costas altas |
  | Coluna torácica, costas | costas altas, dorsais, romboides |
  | Coluna lombar | lombar, abdômen, glúteos, posteriores da coxa |
  | Glúteos, quadril | glúteos, adutores, abdutores |
  | Coxa | quadríceps, posteriores, adutores |
  | Joelho | quadríceps, posteriores |
  | Perna, tornozelo e pé | panturrilha, tibial |

  O lado vem do problema: o exercício não tem lado, então "ombro direito" aparece porque o problema é no ombro direito.
- **Quantas vezes:** um "✕" dispensa em todas as telas até o navegador fechar. Se aparecer um lugar novo, volta. Sem marca em cada exercício (Matheus, 18/12/2026).
- **O que não faz:** não bloqueia, não troca exercício, não pergunta nada, não manda notificação e não muda pontos, XP, Prana nem a recompensa prevista.
- **Desligar:** em "Privacidade e dados" da Enfermaria, "Lembrar no Treinos", ligado por padrão (Matheus, 18/12/2026). Guardado no aparelho, sem sincronizar.
- **Músculos de cada exercício:** o ajuste que a pessoa fez no treino vale primeiro; depois os músculos primários do catálogo; sem eles, as fatias de 25% ou mais da distribuição.
- **O mapa de músculos estimulados** (quanto cada parte foi trabalhada num período, por tipo de treino) é outra funcionalidade, do Treinos, em desenho à parte. A mesma tabela pode servir às duas.
- **Sem SQL:** o Treinos só lê os problemas que já estão no aparelho.

### Onde aparece

- **Página `/enfermaria`**, com três abas:
  - **Corpo:** o boneco, os problemas em aberto e o próximo atendimento.
  - **Agenda:** marcados, retornos a marcar e histórico.
  - **Papéis** (fase 2): receitas e exames.
- **Pilares:** abre pelas subáreas de Saúde Física, menos Medicamentos, que continua na Botica.
- **Temporal:** atendimentos marcados. Por padrão, só "Consulta, 14:00"; mostrar especialidade e profissional é uma escolha. *Como ficou (18/12/2026):* a escolha fica em "Privacidade e dados", desligada por padrão e guardada no aparelho; ligada, o dia mostra também os atendimentos que já aparecem como encargo, com a especialidade e o profissional.
- **Santuário:** um cartão sem detalhes: "1 consulta esta semana".
- **Mais:** uma entrada em Terra.

## Pontuação

**Consulta e exame pagam** (decisão de Matheus, 17/12/2026): entram na rotina como ciclo ou encargo, e o exame paga porque deu o trabalho de ir fazer. Nenhuma fórmula nova: só valem regras que já existem.

| O quê | Como entra | Paga |
|---|---|---|
| Consulta, retorno ou sessão que se repete | Ciclo, um por cuidado ("Terapia", "Dentista") | Como um ciclo comum: base 5, sem tempo previsto, como as contas do Cofre ([ADR-016](ADR-016-Modulo-Financas.md)) |
| Consulta ou retorno único | Encargo, porque não se repete | Como qualquer encargo |
| Exercício em casa | Ciclo | Como qualquer ciclo |
| Remédio | Ciclo da Botica | Pela regra da Botica |
| Exame de rotina que se repete (sangue todo ano) | Ciclo | Como um ciclo comum, base 5 |
| Exame único | Encargo | Como qualquer encargo |
| Pronto atendimento, procedimento e cirurgia | Só registro | Não paga |
| Luz da manhã | Ciclo de todo dia | Sempre 5, uma vez por dia, 100% Terra, sem contar minutos (Matheus, 24/12/2026) |
| Problema, receita, nota, parte ausente, mudar a situação | Só registro | Não paga |

- **Só "Fui" paga** (no exame, "Feito"), no dia em que aconteceu. Marcar, remarcar e "Não fui" não pagam. O resultado do exame não paga: o trabalho foi ir fazer.
- **Vários exames na mesma ida:** cada exame diferente é um encargo e paga sozinho, com o seu "Feito" (decisão de Matheus, 17/12/2026): sangue e fezes são dois trabalhos, e três exames de imagem são três. Vários pedidos no mesmo tubo de sangue são uma linha só. Fora da Enfermaria o encargo aparece como "Exame 1 de 2", sem o nome do exame.
- Desmarcar "Fui" ou apagar o atendimento desfaz a conclusão.
- **"Foi cancelada"** tira o dia da conta dos marcos, como o "não teve" do Liceu: a pessoa não perde por um cancelamento que não foi dela.
- Uma conclusão por dia em cada ciclo. Duas sessões do mesmo cuidado no dia contam uma vez.
- **Área:** Saúde Física › Check-ups médicos, por padrão. O app sugere outra conforme a especialidade (Saúde bucal, Visão, Fisioterapia, Emoções), e a pessoa pode trocar. A psicologia paga em Desenvolvimento pessoal › Terapia (Matheus, 24/12/2026); a psiquiatria continua em Emoções. Uma terapia já marcada passa para a área nova quando for editada e salva.
- **Harmonia do dia:** o ciclo de consulta entra como um ciclo comum. Um dia cancelado sai só da conta dos marcos e continua contando na Harmonia (decisão de Matheus, 17/12/2026).
- **Sem pagar duas vezes:** se já existe um encargo com a consulta, o app oferece ligar os dois em vez de criar outro. *Como ficou (18/12/2026):* ao marcar um atendimento único que paga, o app lista os encargos da pessoa do mesmo dia (fora de módulos, sem prazo de período, concluídos inclusive). Ligado, o encargo continua dela e o "Fui" o conclui; sem área, recebe a da Enfermaria. Apagar ou mudar o atendimento solta o encargo como era, em vez de apagá-lo.
- Adoecer não paga: problema, pronto atendimento e cirurgia ficam de fora para o app não premiar a doença.
- **Prana:** nada.

## Privacidade

Dado de saúde é **dado pessoal sensível** na LGPD, e este módulo guarda mais do que a Botica.

- **Na primeira abertura**, uma tela diz o que é guardado, onde e quem tem acesso, e pede o consentimento. Sem ele, nada é gravado. Retirar o consentimento oferece exportar e apagar tudo.
- **Quem tem acesso:** os dados ficam protegidos por conta, mas não têm criptografia de ponta a ponta. Quem administra o Supabase consegue, tecnicamente, lê-los. A tela não promete o contrário.
- **Verificação em duas etapas** nas contas do Supabase de quem administra: fica para depois (Matheus, 17/12/2026) e não bloqueia nenhuma fase. Continua aberta em [PENDENCIAS.md](../PENDENCIAS.md), seção A.
- Nome de problema, parte do corpo, especialidade e profissional **não vão** em URL, log, notificação ou mensagem de erro. O endereço de um registro leva só o id.
- Nada vai para IA nem para serviço externo.
- **Arquivos** ficam num espaço privado, abertos por endereço temporário. A foto é redesenhada no aparelho, o que tira o local em que foi feita. O PDF vai como está, e a tela avisa.
- **Apagar um problema** pergunta se os atendimentos, receitas e exames ligados só a ele vão junto ou ficam sem ligação.
- Dá para apagar tudo do módulo, inclusive os arquivos, e exportar em JSON. Os registros entram na cópia de segurança, **em texto legível**, e a tela avisa. Os arquivos não entram, como no Liceu.
- Excluir a conta apaga os arquivos antes.

## Ligações com outros módulos

- **Botica (fase 2):** receita e problema apontam para os itens. A ligação fica na Enfermaria, e a Botica não muda.
- **Ciclos e encargos (fase 1):** `sourceModule: 'modulo_enfermaria'`. O atendimento guarda o ciclo ou o encargo de que faz parte, e o problema.
- **Treinos (fase 4):** ao abrir um treino que usa uma região com problema ativo, em recuperação ou investigando, uma linha lembra: "Você tem um registro no ombro direito". Aparece uma vez por sessão, só no app, e não bloqueia, não troca exercício e não muda pontos. O catálogo de exercícios informa músculos, e não articulações nem lados, então joelho e cotovelo precisam de uma tabela de correspondência. Desenho detalhado em "Lembrete no Treinos (fase 4)".
- **Maré:** nenhuma ligação automática. Humor não é sintoma.

## Dados

Duas tabelas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), como no Laços. O nome Enfermaria não entra nelas, para poder mudar.

| Tabela | `kind` | Campos principais em `data` |
|---|---|---|
| `health_items` | `problema` | nome, local principal, também afeta, situação, desde, estrutura, especialidade, profissional, itens da Botica |
| | `profissional` | nome, especialidade, local, telefone |
| | `parte` | parte, lado, ausente ou com prótese |
| `health_records` | `atendimento` | tipo, situação, dia, hora, prazo, profissional, especialidade, local, problemas, ciclo ou encargo, perguntas, notas |
| | `receita` | dia, validade, profissional, problemas, itens da Botica, arquivos |
| | `exame` | pedido, nome, situação, dia, problemas, resultado, arquivos |
| | `nota` | problema, dia, texto |

- Listas no app: `saudeItens` e `saudeRegistros`, registradas em `src/lib/sync/records.ts`.
- A parte do corpo é um id fixo do catálogo (`ombro`, `coluna-lombar`) com o lado à parte (`direito`, `esquerdo`). O id não muda depois de publicado.
- O registro de uma parte tem id previsível (`parte:perna:direita`), para dois aparelhos não criarem dois.
- A nota é um registro próprio, e não uma lista dentro do problema, para duas notas em aparelhos diferentes se somarem.
- **Não são guardados, são calculados:** a cor do boneco, o próximo atendimento, os retornos perto do prazo e a linha do tempo.
- O catálogo (partes, especialidades, doenças comuns) é código do app, sem tabela.

## SQL (aplicado em 17/12/2026)

Os `kind` das fases 2 e 3 já entram na lista, para não precisar de outra migração.

```sql
-- Módulo Enfermaria (ADR-020): health problems, professionals and body parts in one table; appointments, prescriptions,
-- exams and notes, which grow over time, in another. Same columns, protections and functions as the other tables of
-- the per-record sync (ADR-005): only `sync_push` and `sync_pull` reach them, always for the signed-in account.
-- Nothing existing is changed or removed.
begin;

create table progress_sync.health_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('problema','profissional','parte')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index health_items_by_rev on progress_sync.health_items (user_id, rev);
alter table progress_sync.health_items enable row level security;
revoke all on progress_sync.health_items from public, anon, authenticated;

create table progress_sync.health_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('atendimento','receita','exame','nota')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index health_records_by_rev on progress_sync.health_records (user_id, rev);
alter table progress_sync.health_records enable row level security;
revoke all on progress_sync.health_records from public, anon, authenticated;

-- Adds both tables to the list in force, whatever it holds by then, so no table another module added is dropped.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['health_items','health_records'] loop
    if not new_table = any(current_tables) then
      current_tables := current_tables || new_table;
    end if;
  end loop;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
```

**Fase 2, em outra migração:** um espaço privado `saude`, com as mesmas regras do `liceu` (cada conta só vê, envia e apaga o que está na própria pasta), aceitando `image/jpeg` e `application/pdf`, até 5 MB por arquivo. SQL em `supabase/migrations/20261217210000_arquivos_da_saude.sql`, aprovado por Matheus e aplicado no Supabase em 18/12/2026. Fotos são reduzidas no aparelho (o que também tira o local da foto); PDF vai como está. O nome do arquivo é um número sorteado.

## Fases

1. **Base:** boneco de frente e costas com a lista de partes, especialidades por parte, problemas com situação e notas, profissionais, consultas e retornos com ciclo ou encargo, Temporal, cartão no Santuário, entrada no menu e nos Pilares, consentimento, sincronização, cópia de segurança, exportar e apagar tudo. Testes: lado direito e esquerdo na frente e nas costas, situação que vale quando há vários problemas, "também afeta", prazo do retorno, apagar problema com atendimentos ligados, ida e volta no sync, nenhum dado de saúde em URL, "Fui" e "Feito" pagam uma vez e desmarcar desfaz, cancelada não quebra o marco, registro sem ponto, e as regras de XP e Prana sem mudança.
2. **Papéis:** receitas ligadas à Botica, pedidos e resultados de exames, fotos e PDF.
3. **Corpo de cada um:** partes ausentes e próteses, estrutura, doenças comuns, linha do tempo e resumo para o médico.
4. **Ligações:** lembrete no Treinos.

Um modelo em 3D pode ser avaliado depois da fase 3. Os ids das partes servem para os dois desenhos.

**Boneco 3D (Matheus, 18/12/2026):** fica fora do módulo e não é pendência. Só será feito depois do mapa de músculos do Treinos ([ADR-021](ADR-021-Corpo-Trabalhado-no-Treinos.md)), e como um boneco único para os dois módulos, separado em músculos: a Enfermaria monta as partes juntando regiões e o Treinos pinta grupo por grupo. Até lá vale o desenho de frente e de costas, que o mapa de músculos também usa. O 3D, se vier, não substitui o texto e o toque por região, que continuam o caminho principal.

**Corpo 3D (Fábio, 22/12/2026):** a pedido de Fábio, que decide o design, a figura realista entrou na Enfermaria antes da ordem acima. Os ids das partes, o texto, a lista e o toque por região não mudaram, e o corpo neutro é o padrão. O desenho antigo continua para aparelhos sem WebGL e no mapa de músculos do Treinos. A figura única para os dois módulos segue em aberto, para decidir com Matheus. A malha sai de `scripts/gerar-corpo.mjs` (MakeHuman, CC0).

## Vacinas (24/12/2026)

Ideia de Matheus de 23/12/2026 (item AJ.11), nos Papéis.

- **O que guarda:** a vacina, a dose, quando tomou e, se a pessoa quiser, a próxima dose, o lugar e o lote. As doses da mesma vacina ficam juntas, da mais nova para a mais antiga.
- **O app não recomenda:** não há calendário de vacinação nem aviso do que falta. A próxima dose é a que a pessoa anotar, e vale a da última dose.
- **Recado:** a partir de 14 dias antes, genérico: não diz que é vacina nem qual.
- **Sem pontos e sem SQL novo:** é um registro `nota` de `health_records`, fora do caderno das sessões e das notas dos problemas.

## Luz da manhã (24/12/2026)

Ideia de Matheus: tomar sol como cuidado do corpo. O lado mágico é a prática "Banho de sol", do Altar ([ADR-031](ADR-031-Modulo-Altar.md)); feitos no mesmo dia, cada um paga o seu.

- **O que é:** sair um pouco ao ar livre de manhã, com a pele protegida. A base é o relógio do corpo e o sono ([fonte](https://en.wikipedia.org/wiki/Health_effects_of_sunlight_exposure)).
- **Onde fica:** na aba Corpo. Entra nos Ciclos num toque e se marca aqui ou lá.
- **Pontos (aprovado por Matheus):** sempre 5, uma vez por dia, 100% Terra. O tempo não é guardado nem pago, e o cartão não tem cronômetro, para o app não premiar quem fica mais ao Sol.
- **O app não promete vitamina D nem dá meta de minutos:** o consenso brasileiro de fotoproteção não indica Sol sem proteção para esse fim ([SBP](https://www.sbp.com.br/fotoprotecao-na-crianca/)).
- **Sem SQL novo:** é um ciclo comum, de id fixo, para dois aparelhos não criarem dois.

## Decisões de Matheus (17/12/2026)

1. **Nome:** Enfermaria, no lugar de Vitrúvio.
2. **Pontos:** consulta e exame pagam: ciclo quando se repetem, encargo quando são únicos. Consulta cancelada não quebra a sequência. O resto do módulo não paga.
3. **Partes ausentes:** fase 3, com o boneco desenhado em partes desde a fase 1.
4. **Temporal e Santuário:** sem especialidade nem nome por padrão.
5. **Verificação em duas etapas no Supabase:** fica para depois.
6. **Boneco:** primeira versão feita pela IA, refinada por Fábio antes de publicar.

**SQL da fase 1:** aprovado por Matheus e aplicado no Supabase em 17/12/2026 (`sync_enfermaria`).

## Fora do escopo

Diagnóstico ou triagem de sintomas, interpretação de exame, conferência de interação entre remédios, agendamento com clínica ou plano, leitura de receita por IA, compartilhar o prontuário com outra pessoa, perfis de filhos ou pais, e importação do SUS ou de laboratórios. Vacinas e ciclo menstrual ficaram para depois e ganharam desenho próprio em 24/12/2026: as vacinas, na seção acima; o ciclo, no [ADR-037](ADR-037-Ciclo-Menstrual.md).
