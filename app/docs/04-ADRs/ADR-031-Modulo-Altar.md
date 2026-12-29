---
title: "ADR-031: Módulo Altar (magia, rituais e objetos consagrados) e a camada de intenção"
date: "2026-12-23"
status: "Rascunho — escrito a pedido de Matheus em 23/12/2026. O que ele já disse está em \"O que Matheus já definiu\"; o resto é proposta. Que o ritual e a prática pagam e que a magia é Água, ele decidiu; nome, valor, falta de limite por dia, 70/30, 40/20/20/20 e áreas novas também; 60/20/20 e o nome Magnum Opus também; a mesma prática uma vez por dia e as regras da aura também. Fases 1 e 2 publicadas em 23/12/2026, com o SQL `sync_altar` aplicado"
---

# ADR-031: Módulo Altar (magia, rituais e objetos consagrados) e a camada de intenção

## Contexto

O app é de mago, mas a magia de verdade só aparece em três lugares: Chakras, Oráculo e Astrolábio. Matheus quer que ela entre por inteiro: rituais, objetos consagrados, oração, bênção, energia, corpos sutis, aura e as tradições do mundo, "bem completo e amarrado".

O que já existe e serve de base:

- **Subáreas** Meditação, Oração, Ritual, Magia e Estudo espiritual, em Água › Espiritualidade.
- **O nome "Ritual"**, reservado para isso em [00-Entidades](../01-Domain-Core/00-Entidades.md).
- **Oráculo:** consagração do baralho e as correspondências da Golden Dawn ([ADR-014](ADR-014-Modulo-Oraculo.md)).
- **Chakras:** respiração e meditação guiadas, sem reter o ar ([ADR-017](ADR-017-Modulo-Chakras.md)).
- **Astrolábio:** o peso de cada elemento no mapa (`src/lib/astrologia/equilibrio.ts`).
- **Espelho:** acessórios no guarda-roupa, com "Usei hoje" ([ADR-024](ADR-024-Modulo-Espelho.md)).
- **Repouso:** diário de sonhos, com o selo lúcido ([ADR-010](ADR-010-Modulo-Sono.md)).
- **Personagem:** a aura tem a cor do signo e o tamanho do nível (`src/lib/sanctuary/zodiac.ts`).

O levantamento das tradições, com fontes, está em [05-Tradicoes-e-Praticas-Magicas](../01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md).

## O que Matheus já definiu (23/12/2026)

1. **Amplo:** toda religião e tradição cabe, inclusive a católica. Oração e bênção entram.
2. **O objeto consagrado tem um poder** de acordo com o que se consagrou, e não é fictício, porque a pessoa consagrou de verdade.
3. **O ritual dos 4 elementos é só um exemplo.** As pessoas criam os seus e associam o que quiserem.
4. **Espiritualidade é sempre Água, e o principal da magia é Água.** Algumas práticas elementares podem dar também ponto de outro elemento: a trataka, de olhar a chama, dá Fogo. Cultivar ervas é Terra. Isso ajusta a primeira ideia, de o elemento vir só da prática.
5. **Ritual e prática valem pontos**, feitos no módulo ou como ciclo.
6. **Grande Obra não muda.** A alquimia tem a própria obra, com outro nome.
7. **Quatro corpos com visual**, e outros sistemas de corpos.
8. **Aura manchada** quando a pessoa se descuida no app: era ideia para o futuro; regras aprovadas em 24/12/2026.
9. **Lutas têm elemento**, como em *Avatar*, e um vínculo mágico, sem deixar de ser Terra por serem exercício.
10. **Éter é o centro, sem pontos**, e cada tradição mostra o próprio sistema de elementos.
11. **Sombras:** a pessoa aprende a reconhecer e integrar as suas, com as dos elementos e as do mapa astral. A imagem dele é o Angemon, que integra o Devimon e vira HolyAngemon, com um braço escuro.
12. **Tudo o que foi levantado fica salvo**, com fonte.
13. **O módulo se chama Altar.**
14. **Pontos:** base 5, sem limite por dia; prática elementar 70% Água e 30% no outro elemento; ritual dos quatro elementos 40% Água e 20% em cada um dos outros; áreas novas Vontade, Respiração e Natureza; a respiração e a meditação dos Chakras também pagam.

## Em uma frase

Um módulo para **fazer** (Altar), um para **ver** (Corpos), um compêndio para **aprender**, e uma camada leve de **intenção** sobre o resto do app.

## Princípios

1. **Uma prática, muitas vozes.** Intenção, gesto, objeto, palavra e momento existem em quase toda tradição. Por isso é um módulo só, e a tradição é um **caminho** dentro dele.
2. **Cada caminho na sua voz.** O caminho muda as palavras (benzer, abençoar, consagrar, carregar) e o que o app sugere. A oração de quem é religioso nunca aparece como "magia".
3. **O app não afirma nem nega.** Diz "na tradição tal". Não promete efeito, não prevê e não diagnostica.
4. **O poder é real porque faz algo.** Um objeto consagrado muda o que o app faz naquele dia. Não dá bônus.
5. **Rito fechado não se ensina.** O que pede iniciação ou mestre tem ficha e registro, sem passo a passo.
6. **Nada nasce sem intenção de alguém.** O app não cria maldição, amarração nem controle da vontade alheia.
7. **Crença é dado sensível.** Ver Privacidade.

## O desenho

### 1. Caminhos (fase 1)

- A pessoa escolhe **um, vários ou nenhum**, e muda quando quiser. Todos os nomes do levantamento já estão na escolha.
- Pode **criar o seu**, com nome, palavras e correspondências próprias (para ela, a Água pode ser proteção).
- O caminho define: o verbo da consagração, os modelos sugeridos e o que **não** se sugere. No católico, por exemplo, o app não oferece Oráculo, horas planetárias nem "poder" de objeto, porque o Catecismo rejeita amuletos e adivinhação.

**O caminho muda o Altar (aprovado por Matheus em 24/12/2026):**

- **Os caminhos se somam** e nenhum manda no outro. Quem segue mais de um tem, no alto da aba Hoje, o filtro "Todos" e um botão por caminho. A escolha vale enquanto a página está aberta e não vai para o endereço, porque crença é dado sensível.
- **Aba Hoje:** "Do seu caminho" traz cinco práticas e dois rituais, um de cada caminho por vez. Os rituais da pessoa ligados ao caminho sobem. Para a bruxaria e o paganismo, a Lua e a Roda do Ano vêm antes. O catálogo inteiro continua mais abaixo.
- **A palavra:** o botão e a cerimônia falam como o caminho: abençoar, benzer, consagrar ou o verbo que a pessoa escreveu. Com caminhos que dizem de jeitos diferentes, o botão é "Novo objeto", e ela diz de qual caminho o objeto é (`caminhoId` na ficha, sem SQL). Quem abençoa ou benze começa pela bênção; os quatro elementos continuam na escolha.
- **A mesa:** toalha branca, crua, verde, vinho ou a roxa de sempre, a do primeiro caminho à vista, e duas peças de enfeite, uma de cada caminho. As toalhas branca, crua e vinho não levam a estrela. Provisório, até o olhar de Fábio.
- **Sem planetas:** dia e hora planetária somem para quem tem só caminhos cristãos; a Lua fica. Com outro caminho junto, voltam, e o filtro segue a mesma regra. Espiritismo, judaísmo, islã e as outras do mesmo grupo continuam com eles.
- **Caminho criado pela pessoa** não ganha sugestão: o app não adivinha.
- **Pontos:** nada muda. É só ordem, palavra e aparência.
- **Rascunho:** as práticas, os rituais e as peças de cada grupo são escolhas de Astro Boy a partir das fichas, à espera de quem vive cada tradição. Regra em `src/lib/altar/meus-caminhos.ts`; testes em `tests/altar/meus-caminhos.test.mjs`.

### 2. Criador de rituais (fase 1)

| Peça | O que é |
|---|---|
| **Intenção** | proteção, cura, gratidão, coragem, despedida, abertura, limpeza, amor-próprio, ou texto livre |
| **Passos em ordem** | gesto, respiração, meditação, visualização, mudra, palavra ou oração, canto, silêncio, escrita, movimento, oferenda. Tempo opcional |
| **Elemento do passo** | nenhum, na maioria (fica Água), ou aquele **sobre** o qual o passo é: ver Pontuação |
| **Associações** | caminho, planeta, dia, fase da Lua, chakra, carta, corpo, cristal, erva, objeto consagrado, santo, guia, orixá, divindade, elemental |
| **Repetição** | uma vez, ou como ciclo (fase 2) |

- **Fazer** abre passo a passo, em tela cheia. Todo passo pode ser pulado, como no Oráculo.
- **O ritual como experiência** (construído em 24/12/2026): entrada, passos, fecho ("Está feito") e só então o que anotar. Cada passo tem um fundo vivo (vela, água, terra, ar, Lua ou estrelas), escolhido pelo elemento, pelo que o passo diz ou pelo tipo dele (`lib/altar/cena.ts`). É cenário: não muda o elemento nem os pontos. "Apague a vela" apaga a chama; a Lua é a do dia. O som de cada cena começa desligado.
- **Escrever e desenhar no passo:** o que se escreve volta nos passos que falam da frase e chega pronto na nota; "Soltar" desfaz as palavras, que não ficam em lugar nenhum. O desenho pode ir para Sigilos. Nada é gravado antes de "Anotar no diário".
- **Visualização sempre com saída:** por som, corpo ou palavra, para quem não forma imagens.
- **Respiração e meditação** são as dos Chakras, num componente só. Sem segunda cópia.
- **Um passo pode ser um ciclo** que já existe (construído em 24/12/2026). No fim do ritual, os ciclos ligados aparecem para marcar ali mesmo, e cada um paga o que pagaria nos Ciclos: não há regra nova de pontos. Só se ligam ciclos criados pela própria pessoa e que se marcam num toque; os dos módulos concluem pelos registros deles. Assim o "ritual da manhã" de 00-Entidades é o mesmo ritual, e não outra entidade.

**Modelos da fase 1**, para mostrar que cabe de tudo. Os textos são rascunho até a revisão. A última coluna diz de onde vêm os pontos:

| Modelo | Passos | Pontos |
|---|---|---|
| Quatro elementos | sentir o corpo, tocar a água e notar a emoção, respirar, sentir o calor da vela | Água, com Fogo, Ar e Terra |
| Trataka | acomodar-se, olhar a chama, fechar os olhos, descansar | Água, com Fogo |
| Lua nova | escrever uma intenção, acender a vela, guardar o papel | Água |
| Novena | nove dias da mesma oração, com o pedido | Água |
| Sigilo | frase, desenho, foco, esquecer | Água |
| Limpeza da casa | abrir janelas, defumar ou borrifar, agradecer | Água |
| Banho de ervas | escolher, preparar, deixar ir | Água |
| Mantra | 108 repetições ou um tempo | Água |
| Memória de quem veio antes | foto, vela, uma lembrança | Água |
| Dia do planeta | dia, cor e intenção do planeta | Água |
| Despedida | escrever, ler, rasgar | Água |

### 3. Práticas avulsas e diário (fase 1)

- **Prática avulsa**, num toque: oração, bênção, vela, banho, defumação, mantra, mudra, energia nas mãos (qi, chi, ki), visualização, sigilo, gratidão, trataka, aterramento, passe recebido e as demais do [catálogo de práticas](../01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md#16-catálogo-de-práticas-e-o-elemento-de-cada-uma).
- **Intuição:** anotar um palpite e voltar depois para marcar se fez sentido. Sem nota de acerto.
- **Diário mágico:** o que fez, a intenção, a Lua do dia, como se sentiu e, mais tarde, o que aconteceu.
- **Marca de cada prática:** *sozinho*, *com orientação* ou *com iniciação*. Ela vem do nível de cobertura do levantamento.

### 4. Consagrados (fase 3)

- **Ficha:** objeto, foto, para quê, quem consagrou (a pessoa, um padre, uma mãe de santo, outro), quando, como, e se pede renovação.
- **Tipos:** colar, anel, medalha, escapulário, terço, patuá, talismã, omamori, figa, cristal, vela, imagem, instrumento, tatuagem, baralho.
- **Um registro só por objeto:** o que se veste liga-se à peça do Espelho e o baralho ao do Oráculo.
- **Usar:** "Está comigo hoje", ou pelo "Usei hoje" do Espelho.

**O poder** é uma ação do app, escolhida pela pessoa ao consagrar:

| Para | No dia em que está com ela |
|---|---|
| Coragem | traz para a frente o encargo mais adiado |
| Foco | abre o cronômetro com a intenção escrita |
| Calma | respiração a um toque |
| Proteção | abre e fecha o dia com a frase ou oração dela |
| Amor | lembra alguém do Laços |
| Fartura | mostra a meta do Cofre |
| Sono | convida a desligar na hora escolhida |
| Memória | mostra a lembrança ligada ao objeto |

- **No caminho católico e em quem preferir**, chama-se **compromisso**, e a ação é só lembrar a oração.
- **História do objeto:** dias com ele, rituais em que esteve e, ao lado, a Maré desses dias. Nunca diz que um causou o outro.
- **Não se mede força.** Passou da data de renovar, o app só pergunta.

**Como foi construído (23/12/2026):**

- **Onde:** aba Objetos, e "Com você hoje" na aba Hoje. Todo poder acontece dentro do Altar: nada vai para recado, painel ou outra tela.
- **Escolhas de Astro Boy, para Matheus ajustar se quiser:** Coragem traz primeiro o encargo vencido e depois o mais antigo; o cronômetro de Foco é só companhia, sem concluir nada nem pagar; Proteção mostra a frase conforme a hora do dia; em Amor, Fartura e Memória a pessoa pode deixar o app escolher (quem o Laços sugere, a primeira meta, a lembrança mais recente); a renovação é de 1, 3, 6 ou 12 meses.
- **Consagrar ou renovar com um ritual ou com a cerimônia** paga como o ritual; sem cerimônia, só anota o dia. Estar com o objeto não paga.
- **A Maré** só aparece com três dias anotados, com o aviso de que andou junto e não causou.
- **Apagar o objeto** leva a ficha, a foto e os dias com ele; o diário e os pontos ficam.
- **Fotos** no espaço privado `praticas`, de nome neutro, apagadas com a conta.
- **O altar para ver** (24/12/2026), no alto da aba Hoje: uma mesa sob a Lua do dia, com a vela, o cálice, o incenso e o vaso de terra. Cada um se acende no dia em que a pessoa pratica com aquele elemento; com os quatro, o centro também (seção 9). Os objetos consagrados aparecem sobre o pano, até nove, e a pessoa arruma arrastando ou com as setas. O lugar fica na ficha do objeto (`lugar`), sem SQL. A tatuagem não vai à mesa, porque mora no corpo. Não paga nem mede nada. Desenhos próprios em `public/altar`, feitos por `scripts/desenhos/altar.mjs`; regra em `src/lib/altar/mesa.ts`; testes em `tests/altar/mesa.test.mjs`.

**A cerimônia de consagração (aprovada por Matheus em 24/12/2026):**

- **"Consagrar um objeto"** pergunta o que é, para quê e de que jeito, e abre a tela cheia do ritual. O objeto (o desenho do tipo ou a foto) entra apagado, ganha luz a cada passo e se acende por inteiro no fecho. Só então ele é guardado e vai para o altar. Quem sai no meio volta à ficha com tudo o que escreveu, e nada fica gravado.
- **Os jeitos:** com os quatro elementos (terra, água, ar e fogo, a entrega da intenção e um minuto de silêncio); com uma bênção (oração e, se for da fé da pessoa, água benta); com um ritual dela; já consagrado por outra pessoa, em que ela só conta quem e quando; e só cadastrar. Tatuagem não passa pelos elementos.
- **Os textos são do app** e não falam por nenhuma tradição. Há aviso sobre chama, fumaça e o que o sal e a água estragam.
- **Renovar** é a versão curta: o objeto, a frase e um minuto. Com ritual ligado, continua sendo o ritual.
- **Pontos, sem regra nova:** a cerimônia e a renovação pagam como um ritual. Todas são a mesma prática: repetir no mesmo dia, com outro objeto, só soma os minutos. Receber um objeto já consagrado, só cadastrar e marcar "está comigo" não pagam.
- **O objeto no mago:** em "Com você hoje", o mago da pessoa aparece com o que ela leva: no peito, no punho, na mão, na cintura ou ao lado. O brilho diz que está com ela, nunca quanta força tem. Lugar cheio, o objeto segue só na lista. Sem personagem criado, não aparece. **Só dentro do Altar**, porque crença não vai para outra tela. Os lugares são provisórios, até o olhar de Fábio.
- **Sem SQL.** Regra em `src/lib/altar/cerimonia.ts`; testes em `tests/altar/cerimonia.test.mjs`.

### 5. A camada no resto do app (fase 4)

- **Intenção** opcional em encargo, ciclo e treino: "ofereço este treino a…". Aparece ao executar e no diário. Não muda pontos.
- **Repouso:** selo **projeção** ao lado de lúcido, com a ficha sobre paralisia do sono.
- **Morada:** bênção e limpeza espiritual da casa. **Jardim:** ervas ligadas a rituais.
- **Magia tecnológica:** sigilo desenhado na tela e salvo como imagem, e **servidor**: um lembrete com nome, função e prazo para se encerrar.
- **Botica:** quem registra uma cerimônia com ayahuasca e tem antidepressivo cadastrado vê um aviso para falar com quem receitou. Nunca sugere parar o remédio.

**Como foi construído (24/12/2026):**

- **Intenção:** escrita no Altar, na aba Hoje, para um encargo, ciclo ou treino. A frase aparece no cronômetro e no treino em curso, só para quem a escreveu. O diário lê o que foi feito com ela do próprio encargo, ciclo ou treino, desde o dia em que foi posta. Também nos formulários deles, ao criar e ao editar (item 8 das decisões).
- **Sigilo:** desenho num quadro, com linhas alisadas, reta, curva, círculo e repetição (item 8 das decisões), guardado como traços, não como foto, e baixado como SVG. As letras que sobram da frase, sem repetir, aparecem como ponto de partida.
- **Servidor:** nome, função e prazo obrigatório. Aparece na aba Hoje e, no dia do prazo, pede para ser encerrado. Não manda aviso fora do Altar, por privacidade.
- **Presenças** (seção 12): quem a pessoa cultua, com dia da semana ou data do ano, oferenda, oração e rituais ligados. "Hoje é dia de" aparece só no dia.
- **Preparos** (seção 14): a receita é da pessoa. O que é de beber leva aviso, e também quando uma planta ligada pode estar na lista de tóxicas do Jardim, que fala de bichos, não de gente.
- **Repetições e sino** (seção 12): o passo pode pedir de 2 a 108 repetições, contadas a um toque; o sino do começo e do fim é uma escolha guardada só no aparelho.
- **Ayahuasca:** o aviso só aparece quando a pessoa marca, em "Missa, culto, gira ou cerimônia" ou em "Jornada ou transe", e nada fica guardado. O app cita o remédio da Botica que reconhece pelo nome, em uso ou parado há até 60 dias, e diz que não reconhece todos.
- **Morada:** "Abençoar a casa" e "Limpeza da casa" abrem o modelo no Altar, só para quem já usa o módulo. **Jardim:** a planta mostra os rituais e preparos que a usam. **Repouso:** selo Projeção, com filtro e a ficha da paralisia do sono.
- Nada nesta fase paga.

### 6. Corpos (fase 6, página própria)

O ADR próprio é o [ADR-032](ADR-032-Corpos.md), que vale para tudo o que for dos Corpos. O ponto de partida foi este:

- **Quatro corpos em camadas** em volta do mago: físico (Terra), emocional (Água), mental (Ar), espiritual ou da vontade (Fogo). O mental pode ser geométrico, sem forma humana.
- **Trocar de sistema:** 3 (espiritismo), 4 (app), 5 (Vedanta), 7 (teosofia), com os Chakras por cima.
- **Mostra o agora, não a soma.** Os Pilares mostram o que já foi feito; os Corpos leem as últimas semanas:

| Corpo | Lê |
|---|---|
| Físico | Repouso, Hidratação, Caldeirão, Treinos |
| Emocional | Maré, Laços, Arcádia |
| Mental | Leitura, Liceu, Idiomas |
| Vontade | Ofício, encargos concluídos, rituais |

- **Quem não usa um módulo não tem o corpo apagado por isso.** Sem dado, ele fica neutro.
- **Aura:** a cor do signo e o tamanho do nível continuam. A **mancha** é uma camada nova:
  - só nasce do que a pessoa **escolheu cuidar e largou**, ou do vício que ela mesma marcar;
  - sai ao retomar, sem dívida acumulada;
  - **nunca** vem de tristeza, doença, recaída, falta de dinheiro ou de não ter fé;
  - dá para desligar, e só a própria pessoa vê.
- **A Maré** dá uma cor que passa, sem ser mancha. Como foi construído: [ADR-032](ADR-032-Corpos.md).

### 7. Momento e afinidade (fase 7)

- **Bom momento:** dia do planeta, hora planetária e Lua. A hora planetária é cálculo novo, com o nascer e o pôr do sol da cidade; o método está no levantamento.
- **Afinidade:** o mapa astral sugere uma **tendência** ("seu mapa tem muita Água: sonho, intuição e imagem com emoção podem vir fácil"), sem porcentagem nem chance. Terra pode ser mais cética e preferir o que se toca.
- **Mapa e prática, lado a lado:** "seu mapa sugere Água; você pratica mais com Fogo". Não se soma aos pontos elementais, como já manda o [ADR-013](ADR-013-Modulo-Astrologia.md).
- **Títulos, e não classes:** todos são magos. O caminho dá um título: bruxo, feiticeiro, alquimista, cerimonialista, benzedor, místico, oraculista, druida, tecnomago. Pode haver mais de um. Não muda pontos nem tranca nada. **"Xamã", "pajé" e cargos de terreiro não são títulos do app**, porque se recebem de uma comunidade.

**Como foi construído (24/12/2026):**

- **O momento**, na aba Hoje: dia do planeta, hora planetária e Lua. O dia começa ao nascer do sol. O sol é o da **cidade em que a pessoa está** (`sanctuary-city.ts`), e a tela diz qual é. Onde o sol não nasce, fica só o dia do planeta.
- **Mapa e prática**, na aba Caminhos. A tendência é o elemento de maior peso no mapa; empate mostra os dois; tudo igual não mostra nenhum. "Você pratica mais" aparece com cinco registros. Como toda magia é Água, a Água só conta quando a prática não foi também de outro elemento.
- **Títulos** saem dos caminhos escolhidos, na forma do mago que a pessoa criou; sem mago, aparecem as duas formas. Oraculista vem de ter leitura guardada no Oráculo. Só os caminhos escolhidos do catálogo dão título.
- Código em `src/lib/altar/momento.ts` e `afinidade.ts`; testes em `tests/altar/momento.test.mjs`.

### 8. Compêndio (fase 8)

- Uma ficha por tradição, com os mesmos campos: origem, ideia central, práticas, objetos, quem pode fazer, fontes e ligações com o app.
- **Temas transversais:** elementais (gnomos, ondinas, silfos, salamandras, e o duende como folclore), energia vital, planetas, egrégora, obsessão, medicinas, as três cabalas, as sete leis do Caibalion e o Corpus Hermeticum.
- Tradição nova é ficha nova, sem mudar o módulo.
- **Como foi construído (24/12/2026; publicado sem revisão prévia, por decisão de Matheus):** `/altar?compendio`, com entrada pela aba Caminhos. As fichas saem do [levantamento](../01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md) por `scripts/gerar-compendio.mjs`, e um teste acusa se ficarem para trás. Sem fonte adequada, ou de nível R, a ficha diz que está em revisão. Os temas têm abertura escrita à mão e oito desenhos próprios para contemplar. Código em `src/lib/altar/compendio.ts`; testes em `tests/altar/compendio.test.mjs`.

**A obra alquímica.** A **Grande Obra do app fica como está**. Na alquimia, "Grande Obra" é a tradução de *magnum opus*, então o nome precisa ser outro:

| Nome | Serve? |
|---|---|
| **Magnum Opus** (decidido por Matheus em 23/12/2026) | É o nome latino completo da própria obra, sem confusão com a Grande Obra do app |
| Pedra Filosofal | É o **resultado** da obra, não o processo. Fica como o símbolo que se forma no fim |
| Santo Graal | É **outra lenda**, a do rei Artur. Entra no compêndio, sem ligação forçada |

Uma Magnum Opus é uma transformação interior que a pessoa acompanha: **nigredo** (o que se desfaz), **albedo** (o que se limpa), **citrinitas** (o que clareia, opcional) e **rubedo** (o que se completa). Tem notas e rituais ligados, sem prazo, sem pontos e sem vínculo com as Grandes Obras. A pedra muda de cor a cada fase.

**Como foi construída (24/12/2026):** seção Magnum Opus na aba Diário, depois das Sombras. Cada fase tem uma pergunta e um texto, e as fases vão e voltam. A citrinitas entra só se a pessoa marcar. "De" e "para" são opcionais e guardam a transmutação mental, cujo ritual já nasce ligado à obra. Completar é decisão da pessoa, sem bônus, e dá para voltar atrás. Código em `src/lib/altar/opus.ts`; testes em `tests/altar/opus.test.mjs`.

**Os cinco elementos chineses (Matheus, 24/12/2026).** Moram na ficha `yin-yang-e-cinco-fases-wuxing`, com o texto em `lib/altar/guias/fases.ts`.

- **O desenho é o índice:** cinco fases em volta, Fogo no alto. A volta é o ciclo que gera; a estrela, o que contém. A escolhida acende as suas quatro ligações.
- **Uso na vida:** cada fase diz quando falta e quando sobra. Se falta, cuide da que gera; se sobra, chame a que contém. Essa leitura, os exemplos e os gestos são do app, em rascunho; os ciclos e as correspondências saem das fontes.
- **Ritual "O ciclo de um projeto":** cinco perguntas, uma por fase. Só Água, pela regra que já existe.
- **Comparação na tela:** os quatro do app dividem as áreas da vida; as cinco fases dizem em que momento algo está. Fogo e Terra se parecem, Água muda de foco, Ar não tem par direto. **A comparação não liga nada aos pontos**, que seguem só os quatro do app.
- **Saúde:** as fases não servem para achar nem tratar doença, e isso está escrito na página.
- **Portas:** a tradição com vertentes mostra no alto um cartão para cada tela detalhada (`convite` na sequência). No Hermetismo, "As sete leis" e "As sete esferas". A aba Caminhos ganhou "Para explorar", com as quatro páginas por dentro.

**O Compêndio vivo (aprovado por Matheus em 24/12/2026):** cada pedra e erva tem dois botões. **"Tenho esta"** guarda nos materiais da pessoa (seção 15), marca "você tem" na vitrine e liga o filtro "Tenho". **"Usar num ritual"** abre ali mesmo um ritual novo, já com ela nos materiais. As de `SO_NO_COMPENDIO`, venenosas ou perigosas de manusear, continuam só na leitura. Nada muda pontos, sem SQL. Testes em `tests/altar/compendio-vivo.test.mjs`.

### 9. Éter (confirmado por Matheus em 23/12/2026)

- **Os quatro continuam sendo os que valem ponto.** Cada tradição mostra o próprio sistema (cinco fases, pancha bhuta, godai) sem converter.
- **Éter é o centro, não um quinto pote.** É o que aparece quando os quatro se encontram. Não tem área, XP nem ponto.
  - No ritual dos quatro elementos, é o fecho opcional: um momento de silêncio.
  - No Santuário, o centro da mesa se acende no dia em que a pessoa fez algo dos quatro. Não há contagem, sequência nem cobrança.
  - Em Corpos, é a matéria da aura. Já existe no Chakras: o laríngeo, da expressão, tem o Éter como elemento da tradição (ADR-017), também sem mudar pontos.
- **Luz e sombra não são elementos:** são os dois lados de cada um. Ver Sombras, a seguir.

### 10. Sombras (fase 5; a prática de escrita, já na fase 1)

**Aprovado por Matheus em 23/12/2026:** os quatro passos, a marca no mago e pontos só pela sessão.

A ideia vem de Jung: a sombra é a parte de si que a pessoa não reconhece, e o alvo é integrar, não eliminar.

**O caminho, em quatro passos, sem prazo:**

1. **Reconhecer.** A pessoa dá nome à sombra. O app só oferece portas de entrada (abaixo).
2. **Escutar.** Quando ela aparece? O que tenta proteger?
3. **Achar o dom.** A força que está presa ali: na raiva, o limite; na rigidez, a firmeza.
4. **Integrar.** Um ritual de integração e um gesto pequeno na vida real, que pode virar encargo. Quem decide que integrou é a pessoa, e ela pode voltar a qualquer passo.

**A sombra de cada elemento** (texto em rascunho):

| Elemento | Na falta | No excesso | Dom ao integrar |
|---|---|---|---|
| Fogo | apatia, medo de agir | raiva, pressa | coragem e limite |
| Água | frieza, distância | afogar-se no que sente | empatia e entrega |
| Ar | confusão, silêncio | dispersão, viver na cabeça | clareza e palavra |
| Terra | desamparo, falta de chão | rigidez, apego | firmeza e cuidado |

O éter não tem sombra: é o centro onde as quatro se encontram.

**Portas de entrada:**

| Porta | O que o app já tem |
|---|---|
| Elemento | o de menor e o de maior presença no mapa |
| Mapa astral | Lilith, Plutão, Saturno, Quíron e nodo sul; e, com a hora, as casas 8 e 12 |
| Chakras | a falta e o excesso de cada um |
| Oráculo | uma carta invertida |
| Os outros | o que irrita demais, ou o que se admira demais, em alguém |

- **O app pergunta, nunca afirma.** "Seu mapa tem Saturno na casa 8. Isso conversa com você?", e jamais "sua sombra é". A pessoa pode dizer não.
- **Sombra de luz:** o que se admira nos outros pode ser um talento próprio não reconhecido. Entra pelo mesmo caminho.

**A marca no mago.** Cada sombra integrada vira um traço escuro com o brilho do seu elemento, a começar por um braço. É beleza e força, como em HolyAngemon, com desenho próprio do app. Dá para esconder, e só a pessoa vê. O visual é com Fábio e chega junto com os Corpos, na fase 6.

| | Mancha da aura | Sombra integrada |
|---|---|---|
| Vem de | largar o que se escolheu cuidar | olhar para si |
| Fica | até retomar | para sempre, se a pessoa quiser |
| Significa | "volte aqui" | "isto também sou eu" |

**Pontos:** a sessão paga como qualquer prática, em Água, no mesmo limite do dia. Reconhecer ou integrar não dá bônus, para ninguém inventar sombra por ponto.

**Cuidados:**

- Não é terapia e não procura trauma. Toda pergunta pode ser pulada, e a sessão fecha com um passo de volta ao corpo.
- O apoio do CVV (188) aparece ali, como já é nos Chakras.
- Integrar não é desculpa para ferir alguém: o texto separa sentir de fazer.
- Sombra não é mal. O app não a chama de trevas, demônio ou obsessor.
- Nada de sombra aparece em recado, Santuário ou painel.

**Como foi construído (24/12/2026):**

- Mora na aba Diário. Os quatro passos são quatro fichas de uma folha só, abertas em qualquer ordem; ela abre no primeiro passo ainda em branco. Só o nome é obrigatório.
- As pistas de cada porta são perguntas ("Costuma falar de… Isso conversa com você?"). No Oráculo entram as últimas cartas viradas e invertidas. Sem mapa ou sem carta, a porta leva ao Astrolábio ou ao Oráculo.
- O **ritual de integração** é um modelo ("Integrar uma sombra", sete passos), que vira um ritual da pessoa no primeiro uso.
- O **gesto** vira encargo com um toque, sem área nem valor escolhidos, como na lista livre, e leva só o texto do gesto.
- Toda sessão fecha com a volta ao corpo e, se a pessoa quiser, é anotada como a prática "Escrita de sombra", que paga. Nos sete passos do ritual, o último também volta ao corpo.
- A sombra tem um fio escuro com o brilho do elemento, e o fio acende quando ela é integrada. A marca no mago fica para os Corpos.

### 11. Outros oráculos (fase 9) e em grupo (fase 10)

- **No Oráculo:** runas, I Ching, numerologia, pêndulo, borra de café, quiromancia, bibliomancia e scrying (espelho, água ou cristal); búzios só como registro da consulta.
  - **Como foi construída (24/12/2026):** aba Ler, "Outras artes" (`/oraculo?arte=…`). Uma ou três runas do futhark antigo, sem repetir; invertidas só saem se a pessoa ligar a opção, e as que são iguais de cabeça para baixo, nunca. I Ching por três moedas, com as linhas que mudam e o segundo hexagrama; a tela dá número e nome, e o texto fica no livro. Nos números, só o resultado é guardado, nunca a data nem o nome. As demais artes a pessoa faz e anota, e o app não interpreta. Código em `src/lib/oraculo/outras-artes.ts` e `runas-e-hexagramas.ts`; testes em `tests/oraculo/outras-artes.test.mjs`. Textos em rascunho.
- **Em grupo:** ritual e egrégora compartilhados, em círculos fechados, por convite. Construído em 24/12/2026; o desenho está no [ADR-038](ADR-038-Circulos-do-Altar.md).

### 12. Símbolos, números, sons e presenças (proposta de 23/12/2026)

Pedido de Matheus. O conteúdo, com fontes, está na [seção 19 do levantamento](../01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md#19-símbolos-números-sons-e-presenças). Nada disto dá pontos por si: paga a prática, como qualquer outra.

| O quê | No app | Fase |
|---|---|---|
| **Presenças** | quem a pessoa cultua: divindade, santo, orixá, guia, anjo, antepassado. Nome, dia, o que oferece, orações e rituais ligados. Só ela vê | 3, com os Consagrados |
| **Repetições de um passo** | 3, 7, 9 ou 108 vezes, com contador, como um terço ou japamala | 2 |
| **Sino do passo** | um toque no começo e no fim do tempo; som opcional | 4 |
| **Símbolos** | galeria por tradição, com origem e sentido; escolher um como marca de um ritual ou objeto | 8 |
| **Geometria sagrada** | fichas e desenhos para contemplar ou traçar, ponto a ponto | 8 |
| **Números** | ficha de cada número por tradição, sem significado único | 8 |
| **333, 777, 11:11** | anotar como palpite, na Intuição que já existe; a ficha conta de onde vem a ideia | 1 e 8 |
| **Sons e frequências** | fichas; tigela, sino e Om como prática. Sem promessa de cura por hertz | 8 |
| **Anjos** | oração ao anjo da guarda como prática; hierarquias, 72 nomes e magia enoquiana em ficha | 8 |
| **Goétia** | ficha com a história e o que são os selos. O app **não ensina evocação**, como já está em Fora do escopo. Desde 24/12/2026, os 72 têm página própria, só de leitura (seção 21) | 8 |
| **Scrying** | espelho, água, chama ou cristal; anota-se o que se viu, sem interpretação do app | 9 |

- **Quem já trabalha com um selo ou espírito** registra do seu jeito: no próprio ritual, em Presenças ou como objeto. O app guarda, não orienta.
- **Vevê e ponto riscado** ficam só na ficha: são de casa e de iniciação.
- **Números e sinais** nunca viram aviso nem recado do app ("você viu 333"). Quem repara é a pessoa.

### 13. Roda do ano (fase 1; pedida por Matheus em 23/12/2026)

- **De quem quiser:** qualquer pessoa escolhe observar os **sabás**, os **esbás** de Lua cheia, os de Lua nova ou nenhum. Não depende do caminho, e nenhum caminho liga ou esconde.
- **Datas:** solstícios e equinócios pela conta de céu que o app já tem; os outros quatro, no dia 1º da tradição gaélica. Começa no hemisfério da pessoa e ela pode trocar, porque há quem siga o Norte morando no Sul.
- **Na aba Hoje:** as próximas quatro, com "Celebrei" de três dias antes a três depois. Vai para o diário uma vez por festa.
- **Dois modelos de ritual:** Festa da estação e Lua cheia, ao lado da Lua nova.
- **Sem cobrança:** festa que passou some, sem falta nem sequência. Não há recado do Santuário nesta fase; se houver, será genérico, porque crença é dado sensível.
- **Pontos:** nenhum agora. Na fase 2, vale o que valer uma prática.

**A página da Roda (Matheus, 24/12/2026).** Mora em `/altar?roda=<sabá>`; vazio abre a festa da vez.

- **O desenho é o índice:** as oito festas em volta, Yule no alto, no sentido do relógio nos dois hemisférios. O Sol marca onde hoje está; ao trocar Sul e Norte, as figuras ficam e o Sol e as datas mudam de lado. A troca na página é só para ver; o que vale para a aba Hoje é o que a pessoa salva em "Ajustar".
- **Cada sabá:** data, o que marca, o que se faz, como cai no Brasil ou no Norte, de onde vem, pergunta e cuidado. "Usar na minha vida" leva só o texto do gesto para os Encargos.
- **Um ritual por sabá**, em `lib/altar/rituais-da-roda.ts`. Ficam fora da lista de modelos da aba Rituais, que ficaria longa, e abrem pela página.
- **Esbás:** as próximas Luas novas e cheias, o que se faz e o ritual, mesmo para quem não observa nada.
- **A idade das coisas fica na tela:** a roda de oito festas é do século XX; só as quatro gaélicas são antigas com esses nomes. História e costumes saem das fontes; perguntas, gestos e exemplos daqui são do app, em rascunho.
- **Desenhos próprios:** `scripts/desenhos/sabas.mjs`, no pincel das ervas.
- **Pontos:** nada muda. Ler não paga; "Celebrei" e os rituais seguem a regra que já existe.

### 14. Preparos e transmutação mental (proposta de 23/12/2026)

Pedido de Matheus: poções, garrafadas, espagíria, banhos e a alquimia da mente e das emoções. O conteúdo está na [seção 11 do levantamento](../01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md#11-alquimia-a-obra-a-pedra-e-o-graal). Nada disto cria pontos.

**Preparos (fase 3, com os Consagrados).** O que se faz com as mãos e se guarda: banho, óleo, água, sachê, defumação, poção, garrafada, tintura.

- **Ficha:** nome, tipo, para quê, ingredientes (com ligação às plantas do Jardim), quando fez, até quando guardar e o que achou.
- **O app registra a receita da pessoa; não receita.** Sem dose, sem indicação e sem promessa de cura.
- **O que é de beber** leva um aviso próprio: planta tóxica, remédio em uso (Botica), gravidez e álcool. Os modelos do app seguem sem nada para ingerir. **Exceção aprovada por Matheus em 25/12/2026:** vinagre, fermento de pão e sal de ervas, só como comida, no "Laboratório em casa" (seção 38).
- **Pontos:** cadastrar não paga. Preparar com um ritual paga como ritual, pela regra que já existe.

**Transmutação mental (fase 8, com a Opus).** Levar um estado ao seu oposto, do medo à coragem, pela atenção e pela vontade. É o que o Caibalion ensina, com as leis do Mentalismo, da Vibração e da Polaridade.

- **No app:** um ritual pronto, "do que sinto ao que quero sentir": nomear o estado, achar o oposto, dar um passo na direção dele e anotar.
- **Com as Sombras (fase 5):** transmutar não é negar. Primeiro se reconhece o que se sente.
- **Sem promessa:** não trata depressão, ansiedade nem trauma.

### 15. Livro de feitiços e materiais (pedido de Matheus em 24/12/2026)

- **O livro** mora em `/altar?livro=`: feitiços prontos e os que a pessoa escreve, separados pelo para quê (proteção, coragem, amor-próprio, fartura, sono, limpeza, abrir caminhos e soltar).
- **Um feitiço é um ritual por dentro** (`kind: 'ritual'`, com `feitico`): passos, a mesma tela cheia e o mesmo formulário. `rituaisDe` não o traz: a lista dele é a do livro. Fazer um pronto não o copia; "Fazer do meu jeito" copia.
- **Pontos (decidido por Matheus em 24/12/2026):** feitiço vale igual a ritual: base 5 com a régua de tempo, a mesma divisão por elemento, uma vez por dia cada um, e pode ir para os Ciclos. Ter um material ou escrever um feitiço não paga.
- **Regras dos prontos:** textos do app, de costumes comuns, sem falar por tradição nenhuma. Nada para comer ou beber, nada que queime além de vela e incenso, nada sobre a vontade de outra pessoa, nenhuma promessa de resultado, e sempre um gesto na vida real. Um teste confere parte disto.
- **Materiais** (`lib/altar/materiais.ts`): uma lista só para feitiços, rituais, cerimônias de consagração e a mesa. As coisas da mesa, as pequenas coisas e as pedras e ervas do Compêndio, mais o que a pessoa escrever. O que é venenoso ou perigoso de manusear (cinábrio, galena, realgar, beladona, estramônio, mandrágora) fica só no Compêndio.
- **O que a pessoa tem** (`kind: 'material'`) aparece marcado em cada feitiço e pode ir para o altar. O que falta vai para o mercado do Listas a um toque, só com o nome da coisa. Faltar material não impede nada.

### 16. A casa da bruxa (pedido de Matheus em 24/12/2026)

- **Onde:** `/altar?bruxaria=<jeito>`, pela aba Caminhos ("Para explorar") e pelas sete fichas do Compêndio.
- **A casa é o índice.** Sete partes, sete jeitos: horta (verde), fogão (de cozinha), Lua (lunar), mar (do mar), pedras na janela (de cristais), portão (da cerca) e mesa do quintal (eclética). Um teste garante que os toques não se encostam em 320 px.
- **Cada jeito traz** uma cena, o que é, para quem, um dia de exemplo, o que se usa (quatro desenhos), como praticar, uma pergunta, de onde vem, cuidados, "Usar na minha vida", dois feitiços do livro e um ritual.
- **"Qual combina comigo?":** quatro perguntas do dia a dia sugerem um ou dois jeitos. Nada é guardado nem muda os caminhos da pessoa.
- **Os quatro verbos** (saber, querer, ousar, calar), de Éliphas Lévi, viram o ritual `quatro-verbos`.
- **A história, sem mito:** os sete nomes são modernos, e a tese da religião pagã secreta é rejeitada pelos historiadores.
- **Separados de propósito:** Wicca, druidismo e paganismo nórdico são religiões próprias, e ritos afro-brasileiros e indígenas não entram como receita.
- **Desenhos próprios:** onze peças em 3D (`scripts/desenhos/bruxaria.mjs`, no estúdio das pedras) e oito cenas pintadas (`cenas-da-bruxaria.mjs`), que usam as peças, as ervas e as pedras do app.
- **Pontos:** nada muda. Ler e responder às perguntas não paga; feitiços e rituais seguem a regra que já existe.

### 17. O momento sugere (aprovado por Matheus em 24/12/2026)

Um cartão "Para agora", na aba Hoje, logo abaixo da mesa, com **uma ideia por vez e o motivo dela**. "Outra ideia" mostra a seguinte (até quatro) e "Hoje não" tira o cartão até amanhã.

A ordem:

1. **O que é de hoje:** o sabá, para quem observa a Roda do Ano; a Lua nova ou cheia; e o dia da semana da tradição (domingo para o catolicismo e o cristianismo em geral, sexta para o islã, o começo do Shabat na sexta para o judaísmo).
2. **O que está perto:** o sabá que chega em até três dias, com o link para se preparar, ou o que passou há até três dias e ainda não foi anotado.
3. **O objeto** cuja data de renovar chegou.
4. **O dia do planeta**, para quem segue uma tradição hermética, a partir das 8 horas, porque o dia planetário começa ao nascer do sol.
5. **Uma prática do caminho**, diferente a cada dia e só das que se fazem sozinho; sem caminho escolhido, uma que combina com a hora.

- **Respeita o caminho:** segue o filtro da aba Hoje. A Lua não é sugerida a quem só tem caminhos cristãos, judaicos ou islâmicos, a não ser que a pessoa observe os esbás.
- **Não cobra:** o que já foi feito hoje some, e quem já praticou só recebe o que tem data. Se a pessoa já tem o ritual feito daquele modelo, o cartão abre o dela.
- **Não guarda crença:** no aparelho fica só o dia do "Hoje não".
- **Pontos:** nada muda. A sugestão não paga; o que a pessoa fizer paga como sempre.
- **Rascunho:** os dias da semana e as práticas de cada hora são escolhas de Astro Boy, à espera de quem vive cada tradição. Regra em `src/lib/altar/para-agora.ts`; testes em `tests/altar/para-agora.test.mjs`.

### 18. As runas (aprovado por Matheus em 24/12/2026)

- **Onde:** `/altar?compendio=runas`, pelo Compêndio, pela aba Caminhos, pela ficha da magia rúnica e pelo Oráculo ("Outras artes").
- **As 24:** o futhark antigo em três grupos de oito, cada runa gravada num seixo com ouro no sulco. A ficha separa o **som**, os **poemas antigos** (inglês, norueguês e islandês), a **leitura de hoje** e o que é **incerto**.
- **Sem mito:** as runas são um alfabeto. O uso em amuletos é antigo; o jeito de tirar a sorte com elas e a runa em branco são modernos, e a página diz isso.
- **Cuidado:** Algiz, Sowilo, Tiwaz e Othala levam um aviso, porque o nazismo as usou e grupos de ódio ainda usam.
- **Escrever:** um nome ou uma palavra pelo som do português, com a runa mais próxima. O "h" mudo não entra e letra dobrada vira uma só. O texto não é guardado.
- **Juntar:** duas ou três runas num símbolo só, no mesmo tronco ou em pilha. O resultado é um sigilo comum e serve de símbolo num ritual ou num objeto.
- **Dados:** nada novo no banco. **Pontos:** nada muda.
- **Os traços** moram em `src/lib/altar/runas-tracos.ts` e servem à pedra (`scripts/desenhos/runas.mjs`), à escrita e à runa composta. Testes em `tests/altar/runas.test.mjs`.
- **Rascunho:** os textos e as correspondências de som são de Astro Boy, à espera de Matheus e de quem estuda runas.

### 19. A Wicca por dentro (escolha de Matheus em 24/12/2026)

- **Onde:** `/altar?wicca=<peça>`, pela aba Caminhos ("Para explorar"), pela página da Bruxaria e pelas fichas da Wicca.
- **O altar é o índice.** Oito peças que se tocam: as duas velas, Livro das Sombras, pentáculo, varinha, cálice, athame, caldeirão e vassoura. Cada uma traz cena, o que é, no rito, sem ter a peça, na vida real, uma pergunta, de onde vem e cuidado.
- **A Deusa e o Deus:** cinco faces (Donzela, Mãe, Anciã, Rei do Carvalho e Rei do Azevinho), mostradas na paisagem, sem rosto, para não impor uma imagem. Valem para qualquer pessoa, em qualquer idade.
- **O círculo:** visto do alto, com os quatro lados. No Sul, o Fogo vai para o Norte e o giro é anti-horário, como faz muita gente daqui; a troca de hemisfério só vale na página. Os sete passos têm o equivalente do dia a dia e viram o ritual `circulo-da-wicca`.
- **A Rede** é uma ferramenta de decisão: três perguntas, três casos e o ritual `antes-de-decidir`. O retorno triplo aparece como ideia de parte dos wiccanos.
- **Começar sem pressa, as linhas** (com o Brasil) **e a história, sem mito.** Há aviso sobre grupos: ninguém é obrigado a tirar a roupa, beber ou ser tocado.
- **Fica de fora:** os ritos de iniciação dos covens e o Grande Rito.
- **Desenhos próprios:** seis peças em 3D (em `scripts/desenhos/bruxaria.mjs`) e quinze cenas (`cenas-da-wicca.mjs`).
- **Pontos:** nada muda. Os dois rituais novos valem como qualquer ritual.

### 20. A alquimia por dentro (escolha de Matheus em 24/12/2026)

- **Onde:** `/altar?alquimia=<sala ou cena>`, pela aba Caminhos ("Para explorar"), pelas fichas da alquimia ocidental e do paracelsismo e pelo tema da alquimia no Compêndio.
- **O laboratório é o índice.** Cada parte do desenho abre uma sala, uma por vez: o vitral (fases), a prateleira (metais), o forno (operações), os três potes (princípios), o mapa na mesa (elementos), o medalhão (símbolos) e o livro (história).
- **Fases:** nigredo, albedo, citrinitas e rubedo, com a ave e a cor de cada uma, e "Em que fase estou?": três perguntas, nada guardado, com elo para a Magnum Opus, que não mudou.
- **Metais:** sete, com o planeta e o dia da semana; a sala abre no metal do dia. **Operações:** sete verbos, escolhidos por situação ("Tenho coisas demais"), e os quatro vasos. **Princípios:** enxofre, mercúrio e sal na mesma fogueira: a chama, a fumaça e a cinza.
- **Elementos:** os quatro e a quinta-essência, com as qualidades antigas. O app tem quatro pilares; o quinto não ganhou pilar.
- **Símbolos:** ouroboros, leão verde, o Rei e a Rainha (sem ligar a homem e mulher), o ovo e a pedra.
- **Sem mito:** a página diz que não há lista única de operações, que ninguém provou ter feito ouro e que a maioria dos alquimistas trabalhava com matéria de verdade. A leitura interior é moderna.
- **Cuidado:** nenhuma receita. Mercúrio, chumbo e ácidos levam aviso; nenhum elixir cura; a nigredo traz o CVV, 188.
- **Desenhos próprios:** 23 peças em 3D (`scripts/desenhos/alquimia.mjs`) e 28 cenas (`cenas-da-alquimia.mjs`).
- **Pontos e dados:** nada muda. O ritual novo, `dissolver-e-juntar`, vale como qualquer ritual. Testes em `tests/altar/alquimia.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus e de quem estuda o assunto.

### 21. Espíritos e selos (aprovado por Matheus em 24/12/2026)

- **Onde:** `/altar?compendio=espiritos`, pelo Compêndio (botão e busca pelo nome), pelas fichas da Goétia e da magia salomônica e pelo tema dos anjos.
- **Primeira parte, os 72 da Ars Goetia:** na ordem do livro, com o selo, o posto, como aparece, o que o livro lhe atribui, as legiões, o anjo que faz par e, quando se sabe, o que o nome era antes (Baal, Astarte, Asmodeu). Há busca e filtro por posto.
- **Os selos são cópias, não redesenhos:** saem das pranchas da edição de 1904, em domínio público, por `scripts/desenhos/selos.mjs`. São 80, porque oito espíritos têm dois.
- **As gravuras** são de Louis Le Breton, de 1863, em domínio público, preparadas por `scripts/desenhos/gravuras.mjs`. Aquele livro usa outra lista, então só parte dos 72 tem imagem. Quem não tem fica só com o selo.
- **Só leitura:** o app continua **sem ensinar evocação**. A página não traz invocação, hora, metal, oferenda nem modo de usar o selo, e não deixa guardar o selo da Goétia como símbolo de ritual. Um teste vigia isso.
- **O que a página explica:** Salomão não escreveu o livro; os pares com anjos são de Thomas Rudd, no século XVII; e daimon, para os gregos, não era demônio.
- **Religiões vivas:** vevês do vodu e pontos riscados da umbanda e da quimbanda não entram em catálogo. Muitos pertencem a uma casa.
- **Dados:** nada novo no banco. **Pontos:** nada muda.
- **Segunda parte, os anjos (25/12/2026):** `/altar?compendio=anjos`, com quatro abas. Chega-se pelo Compêndio, pela busca do nome e pelas fichas da teurgia, das cabalas, da magia enoquiana, da magia salomônica, do judaísmo, do cristianismo, do islã e do zoroastrismo.
  - **Arcanjos:** de que tradição vem cada parte, dez nomes com o que as fontes contam, sete listas diferentes dos "sete", os anjos do islã e os Amesha Spenta.
  - **Ordens:** os nove coros, as dez ordens de Maimônides e o anjo da guarda.
  - **Os 72:** o nome, as três letras, o coro (Reuchlin) e o versículo (Rudd). Um teste refaz as letras a partir do Êxodo 14:19 a 21, e as 72 batem.
  - **O nome de uma data:** costume moderno, com cinco graus do Sol para cada nome. A conta usa a posição do Sol, porque as tabelas prontas divergem. A data não é guardada.
  - **Selos:** os sete anjos dos dias (Heptameron) e os sete espíritos olímpicos (Arbatel), copiados da edição de 1655, em domínio público, por `scripts/desenhos/selos-dos-anjos.mjs`.
  - Continua só leitura, sem pontos e sem ensinar evocação.
- **Terceira parte, os planetas (25/12/2026):** `/altar?compendio=planetas`, com os sete quadrados mágicos de Agrippa, o selo de cada planeta e o da sua inteligência, o dia, o metal e o que o livro promete.
  - **Fonte:** a edição de 1533, exemplar da Biblioteca do Congresso, em domínio público. A inglesa de 1651 tem erros nos números e, no exemplar disponível, corta o selo do Sol. Um teste confere que toda linha, coluna e diagonal soma certo.
  - **Traçar uma palavra:** cada letra vira um número e a linha passa por eles. O desenho pode ser guardado como sigilo da pessoa e, assim, servir de símbolo num ritual ou objeto. Não pede SQL.
  - **O espírito** de cada planeta aparece só pelo nome, porque o livro o liga ao que é ruim.
- **Selo como símbolo (25/12/2026):** os 28 selos de anjos dos dias, espíritos olímpicos, planetas e inteligências podem marcar um ritual, um feitiço ou um objeto, ao lado dos símbolos e dos sigilos. Ficam em "Símbolo", num grupo que abre com um toque, e "Usar num ritual" nas páginas de anjos e planetas abre um ritual novo já com o selo. O símbolo de um ritual aparece no cartão, na entrada e no passo que fala de selo, símbolo ou desenho. A marca é "selo:anjo:miguel" e não pede SQL. Os da Goétia e os espíritos dos planetas ficam fora da lista, e um teste vigia isso.
- **Quarta parte, daimon, gênio e anjo da guarda (25/12/2026):** `/altar?compendio=guarda`, com oito cenas desenhadas para o app: fravashi, daimon, o bom daimon, gênio, anjo da guarda, os anjos que guardam e os que escrevem, fylgja e o Sagrado Anjo Guardião. Cada uma diz quem é, o que se conta, com o que não confundir e um gesto para o dia. Depois vêm os três lado a lado e como a palavra daimon virou demônio.
  - São ideias parentes, não a mesma coisa, e a página diz isso. No islã a cena mostra os livros, e não os anjos.
  - Só história: não ensina a chamar ninguém. Quem ouve uma voz que assusta é mandado a um profissional de saúde.
  - **Conferido na fonte:** Platão (Apologia, Banquete, Fédon e República) e o Catecismo, 336. O resto vem da Wikipédia em inglês. Os textos são resumo de Astro Boy, à espera de Matheus.
- **Conferido no livro:** as legiões e os postos dos 72. O livro se contradiz em Murmur: o texto diz duque e conde, a lista diz só duque, e a página segue o texto. Os textos são resumo de Astro Boy, à espera de Matheus.

### 22. A Teosofia por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?teosofia=<corpo>`, pela aba Caminhos ("Para explorar"), pela ficha da Teosofia e pela página Corpos, no sistema de sete.
- **Os sete corpos são o desenho e o índice:** uma pessoa sentada, com uma camada de luz dentro da outra. Tocar numa camada abre a cena dela: o que é, como os livros a descrevem, um exemplo do dia a dia, uma pergunta, o nome antigo, o plano, três gestos e um atalho do app. Os nomes são os mesmos do [ADR-032](ADR-032-Corpos.md).
- **Sentimento e forma:** dez formas-pensamento do livro de 1901 de Besant e Leadbeater, com o motivo da cor e do desenho. São desenhos novos, feitos a partir do texto, e não cópias das pranchas.
- **Sete planos,** como degraus, e **sete raios,** num leque, com "Qual frase parece mais com você?". Nada fica guardado, e a página diz que não é teste.
- **Carma e volta:** sete passos da viagem da alma. Um limite escrito: carma não é castigo e não serve para culpar quem sofre.
- **O emblema se toca.** O nosso desenho deixa a suástica de fora e explica o sentido antigo dela na Índia e o roubo pelo nazismo.
- **Sem mito:** acusações de fraude contra Blavatsky, a saída de Leadbeater em 1906, Krishnamurti desfazendo a ordem criada para ele e as "raças-raiz", contadas só na história, como ideia sem base na ciência e com passagens racistas.
- **Cuidado:** corpos, cores e planos aparecem como crença. Tristeza longa traz o CVV (188); raiva e ciúme trazem o 180; cansaço e medo que se repetem levam ao serviço de saúde.
- **Desenhos próprios:** 21 cenas (`scripts/desenhos/cenas-da-teosofia.mjs`; `desenhar-cenas.mjs --teosofia`).
- **Pontos e dados:** nada muda. O ritual novo, `sete-corpos`, vale como qualquer ritual. Testes em `tests/altar/teosofia.test.mjs`.
- **Rascunho:** exemplos, perguntas, gestos, frases dos raios e a revisão do dia são de Astro Boy, à espera de Matheus e de quem estuda o assunto.

### 23. O budismo por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?budismo=<sala ou cena>`, pela aba Caminhos ("Para explorar") e pelas fichas do budismo, do zen, vipassana e metta, e do Vajrayana.
- **O jardim é o índice.** Cada parte do desenho abre uma sala, uma por vez: a figueira (as três joias), o templo (escolas e história), a roda de pedra (o caminho de oito partes), as cinco lanternas (os preceitos), a almofada e o sino (meditar), o lago de lótus (as quatro verdades), as tigelas (os cinco obstáculos) e as flores (as quatro qualidades do coração). Sem pedido, abre nas quatro verdades.
- **As contas são da tradição:** 4 verdades, 8 partes, 5 preceitos, 4 qualidades, 5 obstáculos e 3 joias, dos textos antigos citados na página. O oposto e a imitação de cada qualidade vêm do Visuddhimagga, do século V.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos. "O que está travando você?" leva a um obstáculo, e "Antes de falar" traz as cinco marcas da fala bem dita em perguntas. Nada do que se responde é guardado.
- **O Buda não é desenhado.** Fica o assento vazio debaixo da árvore, a roda e as pegadas, como na arte mais antiga. Estudiosos discutem o porquê, e a página só diz que ele quase não aparecia.
- **Religião viva:** a página apresenta e não ensina rito de escola. As práticas do Vajrayana continuam pedindo mestre e iniciação.
- **Sem mito:** o príncipe que larga o palácio é narrativa posterior, Budai não é o Buda, e o recorte só de meditação e bem-estar é moderno.
- **Cuidado:** meditar pode fazer mal a algumas pessoas e não substitui tratamento; a dor traz 190, 180 e 188; o preceito da mente clara traz o CAPS; a Sanga avisa sobre abuso em grupos.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a fé da pessoa. Um teste vigia isso.
- **Em comum com a Alquimia:** as salas e as cenas passaram a morar em `guias/salas.ts` e `CenasDaSala.tsx`, usados pelas duas páginas.
- **Desenhos próprios:** 28 peças em 3D (`scripts/desenhos/budismo.mjs`) e 36 cenas (`cenas-do-budismo.mjs`).
- **Pontos e dados:** nada muda. Os dois rituais novos, `sentar-e-voltar` e `desejar-o-bem`, valem como qualquer ritual. Testes em `tests/altar/budismo.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus e de quem pratica.

### 24. O Taoismo por dentro (escolha de Matheus em 25/12/2026)

Matheus pediu o Taoismo "bem bonito, com desenhos", com pesquisa e com o que dá para contar. Mora em `/altar?taoismo=`, e a ficha do Taoismo, a da alquimia interna e a dos talismãs levam para lá.

- **O desenho é o índice:** uma montanha em forma de gente, com oito lugares que se tocam. Segue o que o Neijing Tu descreve, em desenho novo, e não uma cópia. Cada lugar tem cena, leitura para a vida real e três gestos que viram encargo.
- **O que se mexe:** do vazio às dez mil coisas, em cinco passos; o yin e o yang do dia, com a hora; os oito trigramas, nas ordens de Fuxi e do rei Wen, com um para montar linha a linha.
- **O que se conta:** três tesouros, dez preceitos, oito imortais (pelos objetos de cada um), três puros, três campos, cinco fases, 64 hexagramas, 81 capítulos. Os hexagramas ficam no Oráculo e as cinco fases na página delas, sem repetir.
- **Dois rituais** como modelo: "Sentar e esquecer" e "O yin e o yang do dia". Pagam como qualquer ritual; nenhuma regra de pontos mudou.
- **Limites:** talismãs e ritos de templo são de sacerdotes ordenados, então a página só conta que existem. O mapa do corpo é símbolo, e não anatomia. A história diz que o elixir com mercúrio matava.
- **Sem SQL:** nada do que se toca é guardado.
- **Arquivos:** `lib/altar/guias/taoismo.ts`, `components/altar/PaginaDoTaoismo.tsx`, `scripts/desenhos/cenas-do-taoismo.mjs`, `tests/altar/taoismo.test.mjs`. As leituras "na vida real" são rascunho do app.

### 25. A Magia do Caos por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?caos=<seta>`, pela aba Caminhos ("Para explorar"), pelo atalho em Objetos e pelas fichas de magia do caos, sigilos, servidores, tulpa, egrégora e discordianismo.
- **A estrela de oito setas é o desenho e o índice.** Cada seta abre uma parte por vez: sigilos, crença como ferramenta, gnose, servidores, oito cores, magia pop, acaso e resultados. Todas trazem a ideia, como se faz, a vida real, uma pergunta, três gestos e um atalho do app.
- **Os sigilos e os servidores da pessoa moram aqui.** Em Objetos fica um atalho com a conta e os últimos desenhos; a aba Hoje segue mostrando os servidores que valem. Nada do que já estava guardado muda.
- **Oficina de sigilos,** em quatro passos: escrever, desenhar, carregar e soltar. O app risca as letras repetidas e junta as que ficam de três jeitos (`lib/altar/letras-do-sigilo.ts`), e a pessoa pode desenhar por cima ou do zero. Só guarda no fim, e quem quiser esquece a frase: fica só o desenho.
- **Resultados, a conta honesta:** cada sigilo pode ganhar "veio", "em parte" ou "não veio" e uma nota. A página conta os três e explica a apofenia. É um campo opcional a mais no item `sigilo` (`resultado`), sem SQL.
- **O dado sorteia um jeito de olhar, e não uma religião.** Carroll sorteava crenças; aqui são seis olhares (tudo vivo, tudo plano, medir, vazio, jogo, ligado), para não vestir a fé dos outros por um dia.
- **Gnose, só o que é seguro:** olhar parado, respiração lenta e corpo solto, ou dança, palmas e riso. Jejum, falta de sono, dor, drogas e prender o ar são citados como limite, e o app não ensina.
- **Limites escritos:** nada sobre a vontade de outra pessoa; remédio e tratamento ficam fora do jogo; o preto traz o CVV (188), o vermelho o 180, o azul diz que nenhum sigilo garante dinheiro; voz que manda ou assusta leva ao serviço de saúde.
- **A cartola:** recorte de texto (Tzara, 1920; Gysin e Burroughs, anos 1950). Nada fica guardado.
- **Sem mito:** a estrela nasceu na ficção de Michael Moorcock; não há prova de que sigilo funcione; as ideias racistas e o uso da estrela pela extrema direita aparecem na história.
- **Desenhos próprios:** 15 cenas (`scripts/desenhos/cenas-do-caos.mjs`; `desenhar-cenas.mjs --caos`).
- **Pontos e dados:** nada muda. Ler, fazer sigilo, criar servidor e anotar resultado não pagam. Testes em `tests/altar/caos.test.mjs` e `camada.test.mjs`.
- **Rascunho:** os seis olhares, a ordem das cores na roda, perguntas, gestos e servidores prontos são de Astro Boy, à espera de Matheus.

### 26. O hinduísmo por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?hinduismo=<sala ou cena>`, pela aba Caminhos ("Para explorar") e pela ficha do hinduísmo.
- **A margem de um rio é o índice.** Cada parte do desenho abre uma sala, uma por vez: a figueira (as quatro fases da vida), o templo (sete deuses e deusas), o carro de Arjuna (os quatro caminhos), as quatro lamparinas (os quatro objetivos), o livro de folhas (festas, correntes, Vedas e história), a escadaria (as dez regras do yoga), os três fios (os gunas) e o rio (os dez avatares). Sem pedido, abre nos objetivos.
- **As contas são da tradição:** 4 objetivos, 4 fases, 4 caminhos, 5 yamas e 5 niyamas, 3 gunas, 10 avatares, 4 correntes e 4 Vedas, dos textos citados na página. Onde a conta varia, a página diz: outros textos trazem dez yamas e dez niyamas, e a lista de avatares muda conforme a região. Os sete deuses são uma escolha nossa, entre os mais conhecidos.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos. "O que combina com você?" leva a um caminho, e "Como está o seu dia?" traz três perguntas sobre os gunas. Nada do que se responde é guardado, e não é diagnóstico.
- **Os deuses aparecem pelos símbolos,** e não em figura. A suástica fica de fora dos desenhos, e a página conta por quê.
- **Religião viva:** a página apresenta, e não ensina rito nem inicia. Mantra de iniciação, tantra e respiração forte ficam para um professor.
- **Sem mito:** o nome "hinduísmo" é do século XIX, o yoga só de posturas é recente, e as castas entram com a exclusão dos dalits e a proibição da intocabilidade na Constituição da Índia.
- **Cuidado:** não ferir traz 190 e 180; renúncia e Shiva trazem o 188; tamas lembra que peso que dura pode ser depressão; devoção e Kalki avisam sobre guias que pedem obediência.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a fé da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 25 peças em 3D (`scripts/desenhos/hinduismo.mjs`) e 46 cenas (`cenas-do-hinduismo.mjs`).
- **Pontos e dados:** nada muda. Os dois rituais novos, `fazer-e-soltar` e `uma-luz-e-um-obrigado`, valem como qualquer ritual. Testes em `tests/altar/hinduismo.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus e de quem vive a tradição.

### 27. O Egito por dentro (escolha de Matheus em 25/12/2026)

Mora em `/altar?egito=<hora>`. As fichas do Kemetismo e da magia egípcia levam para lá.

- **O desenho é o índice:** Nut, o céu, engole o Sol, e o rio passa pelas doze horas da noite. As horas seguem o Amduat; juntar esse livro com o mito de Nut é escolha do desenho, e a página diz isso. Cada hora tem cena, leitura para a vida real e três gestos que viram encargo.
- **A balança do coração:** dez pesos de um dia comum, tirados das 42 declarações, inclinam a balança contra a pena. Cada um traz um jeito pequeno de reparar. Não há nota nem castigo, e a página diz que culpa que não passa pode ser doença (CAPS, CVV 188).
- **As 42 declarações** do papiro de Ani, resumidas em português e em seis grupos do app, com o número de cada uma no papiro.
- **O que mais se toca:** as sete partes da pessoa, doze deuses pelos seus sinais, um nome escrito em hieróglifos pelo som e o ano de três estações, com o dia de hoje no calendário copta (conta conferida com a do sistema, de 1950 a 2050).
- **Dois rituais** como modelo: "Pesar o coração" e "Pão e água". Pagam como qualquer ritual; nenhuma regra de pontos mudou.
- **Limites:** a escrita do nome é aproximada; as listas da alma e as histórias mudam com os séculos; não há prova de linhagem direta entre os templos antigos e os grupos de hoje; a frase "comer o coração" não tem tradução certa.
- **Sem SQL:** nada do que se marca ou se escreve é guardado.
- **Arquivos:** `lib/altar/guias/egito.ts`, `components/altar/PaginaDoEgito.tsx`, `scripts/desenhos/cenas-do-egito.mjs` (`desenhar-cenas.mjs --egito`, 26 cenas), `tests/altar/egito.test.mjs`. As leituras "na vida real", os grupos e os gestos são rascunho do app.

### 28. O I Ching por dentro (escolha de Matheus em 25/12/2026)

Mora em `/altar?iching=<número>`. O Taoismo leva para lá, e o Oráculo também.

- **O quadro é o índice:** os 64 em oito por oito, por trigrama (a coluna é o de cima; a fileira, o de baixo) ou pela ordem do livro.
- **A ficha de cada um:** a imagem, o conselho antigo, a ideia, um caso da vida real, uma pergunta e dois gestos que viram encargo. A imagem e o conselho são resumo nosso do comentário chinês das imagens ("Da Xiang"), conferido no texto original. A ideia, o caso, a pergunta e os gestos são rascunho do app.
- **Montar o seu:** tocar numa das seis linhas troca o hexagrama na hora.
- **As linhas que mudam:** marcar as linhas velhas mostra o hexagrama de destino, com a mesma conta do Oráculo.
- **Os parentes:** o contrário, o de cabeça para baixo e o de dentro. A relação é antiga; os nomes em português são nossos.
- **Moedas ou varetas:** os passos de cada jeito e quantas linhas de cada tipo saem em 16 (6, 6, 2 e 2 nas moedas; 5, 7, 3 e 1 nas varetas).
- **No Oráculo**, "Ler o que ele diz" abre a ficha numa folha por cima, para não perder a consulta que ainda não foi guardada. A folha não tem saída para outra página.
- **Desenhos:** 16 pinturas, uma de cada trigrama no alto e outra embaixo. Juntas duas a duas, formam as 64 paisagens. `quadro.webp` guarda as 16 miniaturas.
- **Limites:** não prevê o futuro nem decide por ninguém. Saúde, remédio, dinheiro e justiça ficam fora. As fichas mais duras trazem o CVV (188), e a 33, o 180 e o 190.
- **Sem SQL e sem pontos:** nada do que se toca é guardado.
- **Arquivos:** `lib/altar/guias/iching.ts` e `iching-fichas.ts`, `components/altar/PaginaDoIChing.tsx` e `Hexagrama.tsx`, `scripts/desenhos/cenas-do-iching.mjs` (`desenhar-cenas.mjs --iching`), `tests/altar/iching.test.mjs`.

### 29. A tradição nórdica por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?nordica=<sala ou cena>`, pela aba Caminhos ("Para explorar") e pelas fichas do paganismo nórdico e da magia rúnica.
- **A árvore Yggdrasil é o índice.** Cada parte do desenho abre uma sala, uma por vez: a copa (três poços e quatro bichos ou grupos de bichos), o salão dourado (nove deuses e deusas), o tronco (os nove mundos), a casa comprida (nove conselhos do Hávamál), o poço (as três nornas), a pedra gravada (festas, ritos e história), a forja (os seis tesouros) e o mar (o Ragnarök em cinco momentos). Sem pedido, abre nos mundos.
- **As contas, e o que elas não são:** os poemas falam em nove mundos e nenhum diz quais; a página avisa que a lista é a mais usada hoje. Os nove deuses, os nove conselhos e os cinco momentos são escolha nossa, e está escrito. Três nornas, seis tesouros e três ofertas do ano saem dos textos antigos.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos. "O que pesa hoje?" leva a um conselho, e "Antes de prometer" faz cinco perguntas antes de dar a palavra. Nada do que se responde é guardado.
- **Não tem raça.** A página conta que há grupos racistas que usam deuses e runas, que muitos praticantes os rejeitam, e fica com estes. As "Nove Nobres Virtudes", dos anos 1970 e ligadas a essa ala, ficam de fora como lista. Nenhum desenho usa sinal adotado por esses grupos: nem runa solta, nem triângulos em nó, nem roda de braços.
- **Reconstrução:** a religião antiga foi interrompida, e a de hoje é outra coisa, viva e reconhecida na Islândia desde 1973. O sumbel de três brindes é moderno, e a página diz.
- **Cuidado:** brinde sem álcool; o conselho da bebida traz o CAPS AD; Hel, Baldr, Nidhogg, o pinheiro e o fim do mundo trazem o 188; Thor traz 190 e 180; Freyja, 180. O Ragnarök é mito, e não previsão.
- **Runas:** ficam na página delas. Aqui há só o caminho até lá.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a fé da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 21 peças em 3D (`scripts/desenhos/nordica.mjs`) e 52 cenas (`cenas-da-nordica.mjs`), com a opção `--nordica`.
- **Pontos e dados:** nada muda. Os dois rituais novos, `tres-brindes` e `a-raiz-e-a-copa`, valem como qualquer ritual. Testes em `tests/altar/nordica.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus e de quem vive a tradição.

### 30. A Grécia e Roma por dentro (escolha de Matheus em 25/12/2026)

Mora em `/altar?grecia=<lugar>`. As fichas da magia greco-romana, do Helenismo, do Paganismo romano, dos papiros mágicos e da magia romana, etrusca e celta levam para lá.

- **O desenho é o índice:** uma paisagem com dez lugares, do fogo da casa ao Olimpo, passando pela encruzilhada, o mar, Dodona, Delfos, as Musas, o templo do sono, os trigais de Elêusis e o Hades. O mapa é inventado, e a página diz isso. Cada lugar tem cena, leitura para a vida real e três gestos que viram encargo.
- **Os doze do Olimpo** pelos seus sinais, com um botão que troca Grécia por Roma: o nome e o que muda do outro lado.
- **As máximas de Delfos:** as três da porta e 24 das 147 da lista antiga, uma por dia. A tradução é do app.
- **O fio das Moiras** (fiar, medir, cortar) leva um gesto para o dia. Quem corta traz o cuidado com o CVV 188.
- **O dia de hoje à romana,** contado até as calendas, as nonas ou os idos, inclusive no ano bissexto, e quinze festas do ano com a mais próxima à vista.
- **Também:** as quatro raízes de Empédocles, que se juntam e se separam; os cinco rios; os valores; as contas; e as palavras que ficaram no português.
- **Dois rituais** como modelo: "Libação" e "Luz da lareira". Pagam como qualquer ritual; nenhuma regra de pontos mudou.
- **Limites:** os grupos de hoje são reconstrução moderna; as tabuletas de maldição aparecem só como história; o oráculo de Delfos não é convite a respirar fumaça; o templo do sono não substitui atendimento.
- **Sem SQL:** nada do que se toca é guardado.
- **Arquivos:** `lib/altar/guias/grecia.ts`, `components/altar/PaginaDaGrecia.tsx`, `scripts/desenhos/cenas-da-grecia.mjs` (`desenhar-cenas.mjs --grecia`, 23 cenas), `tests/altar/grecia.test.mjs`. As leituras "na vida real", as traduções e os gestos são rascunho do app.

### 31. A magia cerimonial por dentro (pedido de Matheus em 25/12/2026)

Mora em `/altar?cerimonial=<sala ou ritual>`.

- **O templo é o índice:** visto de cima, com nove lugares que se tocam: rituais, estrelas, sons, gestos, armas, lados, graus, diário e vertentes.
- **Dez rituais em tela cheia:** cruz cabalística, ritual menor do pentagrama, Pilar do Meio, saudações ao Sol, vibrar um nome, ritual menor do hexagrama, Rosa-Cruz, rituais maiores do pentagrama e do hexagrama, e Estrela Rubi. Usam a tela dos rituais do Altar (`FazerRitual`), com um palco próprio.
- **Tudo se move:** a câmera vira para cada lado, a estrela se risca na ordem certa, o guardião aparece como luz, a figura faz o gesto e as esferas se acendem no corpo. A pessoa segue no seu tempo ou deixa andar sozinho. Com o movimento reduzido no aparelho, cada passo aparece pronto.
- **A ordem dos riscos** é a do Liber O: cada elemento tem a sua primeira linha, e banir é o mesmo risco ao contrário. Invocar a Água e banir o Ar dão o mesmo desenho; os testes guardam isso.
- **A estrela com o dedo:** o app diz se a ordem está certa e reconhece quando foi feita outra.
- **A voz** é feita pelo próprio app no aparelho (Web Audio), sílaba por sílaba, em três tons, com coro nos guardiões. Não há gravação nem arquivo de som. Só toca quando a pessoa liga.
- **Só para conhecer:** a abertura pelas Torres de Vigia, os chamados enoquianos, a evocação dos grimórios e mais oito têm ficha, e não roteiro.
- **Cuidados:** os nomes sagrados do judaísmo são tratados com respeito, com opção de usar outra palavra. "Frequências de anjos" aparecem como coisa moderna e sem prova. A evocação fica como história. O CVV (188) está na página.
- **Pontos:** o ritual paga como qualquer ritual da pessoa, sem regra nova. Repetir o mesmo no dia não paga de novo; rituais diferentes pagam cada um o seu (5 sem dizer o tempo; os dez somam 50), como já é com os da pessoa. Se isso pede um limite, é decisão de Matheus. Ler, ouvir e riscar não pagam. Sem SQL.
- **Rascunho do app:** as explicações, os exemplos, os gestos do dia a dia e os desenhos.
- **Arquivos:** `lib/altar/tracados.ts`, `cerimonial-id.ts`, `guias/cerimonial.ts` e `guias/cerimonial-rituais.ts`; `components/altar/PaginaCerimonial.tsx`, `FazerCerimonial.tsx`, `TracarEstrela.tsx`, `palco-cerimonial.ts` e `voz.ts`; `scripts/desenhos/cenas-da-cerimonial.mjs` (`desenhar-cenas.mjs --cerimonial`, 18 cenas); `tests/altar/cerimonial.test.mjs`.

### 32. A tradição celta por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?celta=<sala ou cena>`, pela aba Caminhos ("Para explorar") e pelas fichas do paganismo celta, do druidismo moderno, dos druidas antigos e das religiões romana, etrusca e celta antigas.
- **O bosque é o índice.** Cada parte do desenho abre uma sala, uma por vez: o carvalho (seis árvores do ogham), a colina (nove deuses e deusas), a fogueira (as cinco direções), os três caldeirões (três reinos, três caldeirões e três funções), a harpa (os quatro ramos do Mabinogi), o círculo de pedras (festas e história), o barco (os quatro tesouros), o toco com velas (cinco tríades) e a fonte (os cinco sentidos). Sem pedido, abre nas árvores.
- **As contas, e o que elas não são:** cinco direções, quatro tesouros, três caldeirões, quatro ramos e cinco riachos saem dos textos. Os nove deuses e as cinco tríades são escolha nossa, e está escrito. Das vinte letras do ogham, no máximo oito são mesmo nomes de árvore: a página mostra seis e não repete a ideia de que todas são.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos. "O que falta hoje?" leva a uma direção, e "Seu nome na pedra" escreve um nome em ogham. Nada do que se escreve é guardado.
- **Antigo e novo, separados:** os druidas não deixaram escrito, e o druidismo de hoje nasceu no século XVIII. O horóscopo das árvores é do século XX. Stonehenge e a espiral de Newgrange são mais antigos que os druidas.
- **Não tem raça.** Celta é uma família de línguas e culturas. Nenhum desenho usa a cruz curta em círculo, adotada por grupos racistas, e a página explica a diferença para a cruz alta da Irlanda.
- **Cuidado:** as cenas de dor trazem o 188; as de violência, 180 e 190; as de crise e cansaço, o CAPS. Plantas venenosas das histórias, como visco e teixo, têm aviso.
- **Festas:** as datas ficam na Roda do Ano. Aqui há só o que é cada uma e o caminho até lá.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a fé da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 13 peças em 3D (`scripts/desenhos/celta.mjs`) e 52 cenas (`cenas-da-celta.mjs`), com a opção `--celta`.
- **Pontos e dados:** nada muda. Os dois rituais novos, `tres-velas` e `cinco-riachos`, valem como qualquer ritual. Testes em `tests/altar/celta.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus e de quem vive a tradição.

### 33. A magia elemental por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?elemental=<sala ou cena>`, pela aba Caminhos ("Para explorar", junto da Bruxaria e da Wicca) e pelas fichas da magia elemental, de Franz Bardon e dos temas dos elementos e dos elementais.
- **É uma vertente de hoje.** O nome foi escolhido porque muita gente já fala em magos e bruxas dos elementos. A página diz que não é uma religião antiga e separa a ficção da prática.
- **A ilha é o índice.** Cada parte do desenho abre uma sala, uma por vez: o pico (ar), o vulcão (fogo), a cachoeira (água), a horta (terra), a árvore (o quinto elemento), a fonte quente (as seis combinações), o lago (qual é o seu elemento), o barco (pelo mundo) e a gruta (ficção e história). Sem pedido, abre no fogo.
- **Uma linha só nos quatro caminhos,** a ocidental: qualidades, estação, objetos, o que falta e o que sobra, e onde o elemento aparece na astrologia, no tarô, em Paracelso, na magia cerimonial, na Wicca e bruxaria e na geomancia. Onde os autores discordam (varinha e lâmina, água e terra nas estações), está escrito.
- **As outras tradições ficam à parte,** em "Pelo mundo": seis que contam os mesmos quatro e oito que contam de outro jeito, cada uma com o que é parecido e o que é diferente. Os orixás não cabem numa tabela de quatro, e a página diz isso.
- **"Qual é o seu elemento?"** é um espelho, não um destino: seis perguntas mostram o que mais aparece e o que falta. "Que elemento falta hoje?" leva a uma prática. Nada do que se responde é guardado.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos. Cada elemento leva ao pilar do app.
- **Cuidado:** fogo, fumaça, plantas e pedras têm aviso; as cenas de emoção trazem o 188; falta e sobra não são diagnóstico.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a fé da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 4 peças em 3D (`scripts/desenhos/elemental.mjs`) e 39 cenas (`cenas-elementais.mjs`), com a opção `--elemental`.
- **Pontos e dados:** nada muda. Os dois rituais novos, `o-que-falta-hoje` e `espelho-dos-quatro`, valem como qualquer ritual. Testes em `tests/altar/elemental.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus e de Fábio.

### 34. O que é magia, a porta de entrada (pedido de Matheus em 25/12/2026)

Mora em `/altar?magia=<resposta ou peça>`.

- **Sem definição única:** a página põe cinco respostas lado a lado, sem dizer qual é a certa: quem pratica, quem estuda os povos, quem estuda a mente, quem mede e quem tem fé. O desenho é um prisma: a mesma luz sai em cinco cores, e a resposta tocada acende.
- **As cinco peças:** intenção, símbolo, gesto, palavra, hora e lugar. Cada uma tem cena, exemplo e gestos para o dia. A divisão em cinco é nossa, e a página diz isso.
- **Você já faz:** seis costumes (vela do bolo, branco na virada, bater na madeira, moeda na fonte, camisa da sorte, abençoar quem viaja) abertos nas mesmas cinco peças. O branco do Ano-Novo cita a Umbanda e o Candomblé.
- **Quatro velas:** a mesma vela como magia, religião, superstição e mágica de palco. Religião não é tipo de magia. A página lembra que a palavra já foi usada contra terreiros (lei de 1890).
- **O que esperar:** o que um ritual pode dar e o que ele não substitui, a começar por médico, remédio e terapia.
- **Por onde começar:** três perguntas somam pesos e sugerem dois dos caminhos com página. É palpite, e não teste; os testes garantem que todo caminho pode aparecer. As respostas não se guardam, porque dizem da crença da pessoa.
- **A entrada:** no alto da aba Hoje enquanto o Altar está vazio, e sempre no começo de Para explorar.
- **Pontos:** nada aqui paga. Sem SQL.
- **Rascunho do app:** exemplos, perguntas, gestos, pesos e desenhos. O que é de autores e estudos está nas fontes da página.
- **Arquivos:** `lib/altar/guias/magia.ts`; `components/altar/PaginaDaMagia.tsx` e `PortaDaMagia.tsx`; `scripts/desenhos/cenas-da-magia.mjs` (`desenhar-cenas.mjs --magia`, 13 cenas); `tests/altar/magia.test.mjs`.

### 35. A magia popular brasileira por dentro (escolha de Matheus em 25/12/2026)

- **Onde:** `/altar?popular=<sala ou cena>`, pela aba Caminhos ("Para explorar") e pelas fichas do benzimento, das simpatias, da figa, da carranca, da promessa, da fitinha, da católica popular e dos sacramentais.
- **A vila é o índice.** Cada lugar do desenho abre uma sala, uma por vez: a igrejinha (cinco promessas), a casa da benzedeira (cinco males que se benzem), a porta da casa (seis amuletos), a fogueira (três santos de junho e as adivinhações), o quintal (as sete ervas), a varanda (seis simpatias), o mastro (a fitinha), a praia (cinco costumes da virada) e a sombra da mangueira (a história). Sem pedido, abre no benzimento.
- **"Três nós":** a pessoa escolhe a cor, escreve três pedidos e vê os nós se fecharem; depois escolhe um passo seu. "O que combina com hoje?" leva da frase do dia a um costume. Nada do que se escreve é guardado.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos.
- **Saúde primeiro:** todo mal que se benze traz o que pede atendimento. Cobreiro é herpes-zóster, e o texto fala das 72 horas. As plantas venenosas têm o número do centro de intoxicação.
- **Respeito:** umbanda, candomblé e jurema são religiões e não entram como folclore; onde um costume vem delas (o branco, as sete ondas), está escrito. Nenhuma reza é copiada. Os santos aparecem pelos sinais, sem rosto. Amor não se amarra.
- **A dúvida fica escrita:** muita origem contada na internet não tem prova, e a página diz quais.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a fé da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 8 peças em 3D (`scripts/desenhos/popular.mjs`) e 41 cenas (`cenas-populares.mjs`), com a opção `--popular`.
- **Pontos e dados:** nada muda. Os dois rituais novos, `tres-nos` e `sete-ondas`, valem como qualquer ritual. Testes em `tests/altar/popular.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus, de Fábio e de quem benze.

### 36. O feng shui e a casa de verdade (aprovado por Matheus em 25/12/2026)

- **Onde:** `/altar?fengshui=<sala ou cena>`, pela aba Caminhos ("Para explorar"), pela ficha do feng shui no Compêndio e pela Morada.
- **A casa é o índice.** É uma casa vista de cima, com a montanha atrás e o rio na frente. Cada lugar abre uma sala, uma por vez: a montanha (os quatro guardiões), a varanda (seis ajustes), o quarto (oito cômodos), o centro (as nove áreas do baguá), a despensa (cinco travas), o jardim (os cinco elementos em casa) e o rio (a história). Sem pedido, abre nos cômodos.
- **Ligado à Morada, nos dois sentidos:** cada cômodo da página leva a `/morada?comodo=<cômodo>`, que mostra a lista dele ou abre o formulário para montar uma. Nenhum dos dois começa a faxina (`?lista=` continua a começar). Na Morada, o cartão do cômodo traz "Uma dica de feng shui". Os cômodos são os mesmos da Morada (`TipoDeComodo`).
- **"A sua casa no mapa":** a pessoa diz onde fica a porta, põe um cômodo em cada quadrado e vê uma dica. Nada disso é guardado. "Por onde começar?" leva da queixa do dia a um gesto pequeno.
- **Para a vida real:** cada cena tem um caso comum, uma pergunta e três gestos.
- **A dúvida fica escrita:** a página separa o que é crença, o que é bom senso (luz, ar, passagem livre) e o que tem estudo. Diz também que o baguá pela porta foi ensinado por Lin Yun nos Estados Unidos, nos anos 1980, e que outras escolas usam a bússola.
- **Sem medo e sem gasto:** a página não promete dinheiro, amor nem cura, e nenhum gesto pede compra.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a crença da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 39 cenas (`scripts/desenhos/cenas-do-fengshui.mjs`), com a opção `--fengshui`.
- **Pontos e dados:** nada muda. Os dois rituais novos, `abrir-a-casa` e `uma-gaveta`, valem como qualquer ritual. Testes em `tests/altar/fengshui.test.mjs`.
- **Rascunho:** exemplos, perguntas e gestos são de Astro Boy, à espera de Matheus, de Fábio e de quem pratica.

### 37. O Yoga por dentro (aprovado por Matheus em 25/12/2026)

Mora em `/altar?yoga=<passo, saudacao, hoje ou tipos>`.

- **O que é de cada um:** as dez regras e os quatro caminhos ficam no Hinduísmo; as posturas, nos Treinos; os centros, nos Chakras. O Yoga aponta para os três, e o Hinduísmo, os Chakras e o Compêndio apontam de volta. A Kundalini e o corpo sutil terão página própria (seção 39).
- **A montanha:** os oito passos de Patanjali, do pé ao alto. Cada um tem cena, um uso no dia, uma pergunta e dois gestos.
- **A saudação ao Sol:** doze posições na figura dos Treinos, uma para cada respiração, com as duas pernas e o Sol subindo. Só anda quando a pessoa toca em Começar, pausa quando ela sai da tela e para no fim da volta. Nunca pede para prender o ar, e cada posição tem um jeito mais leve. Com movimento reduzido, passa de uma posição à outra sem deslizar.
- **Que yoga hoje?** Cinco estados levam a um tipo e a três posturas do catálogo dos Treinos. Nada se guarda.
- **Os tipos:** oito, do mais parado ao mais forte, com para quem serve, de onde vem e o cuidado. As denúncias de abuso contra Yogi Bhajan e Pattabhi Jois estão escritas.
- **História sem mito:** a aula de posturas de hoje tem cerca de cem anos; as raízes são mais velhas.
- **À vista em Caminhos:** a moldura "Anjos e selos" passa a mostrar os 72 da Goécia, os Anjos, o Anjo da guarda, os Planetas e as Runas, que só se achavam por dentro do Compêndio (Matheus, 25/12/2026).
- **Pontos:** ler e acompanhar a figura não paga; o treino de yoga vale nos Treinos, como antes. Sem SQL.
- **Rascunho do app:** exemplos, perguntas, gestos, sugestões do dia e desenhos.
- **Arquivos:** `lib/altar/guias/yoga.ts`; `components/altar/PaginaDoYoga.tsx`, `SaudacaoAoSol.tsx`, `figura-saudacao.ts` e `figuras-do-yoga.ts`; `FiguraExercicio` ganhou `padrao`, `janela` e `pintorRef`; `scripts/desenhos/cenas-do-yoga.mjs` (`desenhar-cenas.mjs --yoga`, 10 cenas); `tests/altar/yoga.test.mjs`.

### 38. O corpo, o jin e o laboratório em casa (aprovado por Matheus em 25/12/2026)

Três acréscimos em páginas que já existiam. Nada é guardado, nada paga, sem SQL.

- **Como estou hoje?** (`/altar?elemental=estou`): uma sala nova na ilha da Magia elemental. A roda tem as quatro qualidades de Aristóteles (quente, frio, seco e úmido); uma de cada par dá o elemento. Trocar uma só mostra um elemento virando outro. A página diz o elemento de frente, que equilibra, e avisa que, se está bom assim, não precisa mudar. Não é diagnóstico.
- **Um minuto no corpo:** um gesto por elemento, em quatro passos de quinze segundos: moldar (terra), fluir (água), voar (ar) e irradiar (fogo). A base é real: sentir vem da meditação budista dos quatro elementos; mover, das qualidades de movimento de Michael Chekhov. Juntar os dois é ideia do app, e a página diz isso. **Decisão de Matheus:** a ficção não serve de base para os gestos; ela segue só na parte de ficção.
- **Avanço, cedo ou escuto?** (na página do Taoismo): três forças treinadas do tai chi, fa jin, hua jin e ting jin, para pensar uma conversa ou uma escolha. Quatro perguntas de sim ou não sugerem uma: sem ouvir ou sem calma, escutar; com prazo ou limite, avançar; sem eles, ceder. O aviso diz que ameaça e violência não são caso de ceder nem de escutar (190 e 180). A página separa jin, a força, de jing, a essência.
- **Espagíria** (`/altar?alquimia=espagiria`): a planta que se separa em alma, espírito e corpo e se junta de novo, sem receita de remédio. O mesmo caminho serve para um nó do dia: o fato, o que senti, o que pensei. O que se escreve some ao sair.
- **Laboratório em casa** (`/altar?alquimia=em-casa`): vinagre de maçã, fermento natural, sal de ervas e óleo perfumado. Cada receita diz quando está pronta, quando jogar fora e o cuidado. O óleo é só para perfume e pele: erva em óleo pode criar a toxina do botulismo. Os ingredientes vão para a lista de mercado.
- **Só contado, sem ensinar:** destilar álcool, tirar sal da cinza, óleo essencial puro e tintura de beber.
- **Rascunho do app:** o que cada par diz do dia, as perguntas, os exemplos, os gestos do dia e a proporção do sal, que é costume de cozinha. O resto está nas fontes de cada parte.
- **Arquivos:** `lib/altar/guias/corpo.ts`, `jin.ts` e `oficina-da-alquimia.ts`; `components/altar/ComoEstouHoje.tsx`, `AvancoCedoEscuto.tsx` e `OficinaDaAlquimia.tsx`; `scripts/desenhos/cenas-do-corpo.mjs` (`desenhar-cenas.mjs --corpo`, 13 cenas); `tests/altar/corpo-e-oficina.test.mjs`.

### 39. Kundalini e o corpo sutil (aprovado por Matheus em 25/12/2026)

Segunda página do par com o Yoga (seção 37). Mora em `/altar?kundalini=<fio, centro, história, ar, tantra ou cuidado>`.

- **O que é de cada um:** o nome, a cor, a leitura e as práticas dos sete seguem nos Chakras; as posturas, nos Treinos; os tipos de aula, no Yoga. Aqui ficam o mapa do corpo e as histórias. Yoga, Hinduísmo, Taoismo, Chakras e as fichas da Kundalini e do Tantra apontam para cá.
- **O corpo que se toca:** visto de costas, para a esquerda dele ser a de quem olha. Tem ida (Lua), pingala (Sol) e sushumna, as sete flores com as pétalas da tradição, a serpente na base e o néctar da Lua. "Ver a luz subir" acende uma flor por vez e termina no néctar. Só anda quando a pessoa toca, e, com movimento reduzido, vai direto ao fim.
- **Desce e sobe:** quatro histórias do líquido que desce e da força que sobe. Índia (Amritasiddhi, século 11), Tibete (a gota branca e a vermelha), China (a pequena órbita) e cristianismo esotérico (Carey e Perry, 1920, lido no próprio livro). A página diz que são parecidas e não iguais, e que a última não é medicina nem ensino das igrejas.
- **Lua ou Sol?** Por qual narina o ar passa mais, o que a tradição lê nisso e o que a ciência sabe: o nariz se reveza sozinho.
- **Tantra sem mito:** cinco frases comuns e o que se sabe, com o aviso de que mestre nenhum pode tocar, pedir sexo ou dinheiro.
- **Com calma:** nenhuma técnica de despertar é ensinada, e a página leva só a práticas suaves que o app já tem. Os sinais de parar, quando procurar médico ou psicólogo, o 192 e o 188 estão escritos.
- **Pontos:** ler e tocar não paga. A respiração dos Chakras vale como antes. Nada se guarda, sem SQL.
- **Rascunho do app:** frases, perguntas, gestos e desenhos.
- **Arquivos:** `lib/altar/guias/kundalini.ts`; `components/altar/PaginaDaKundalini.tsx` e `CorpoSutil.tsx`; `scripts/desenhos/cenas-da-kundalini.mjs` (`desenhar-cenas.mjs --kundalini`, 7 cenas); `tests/altar/kundalini.test.mjs`.

### 40. A magia natural por dentro (pedido de Matheus em 25/12/2026)

Mora em `/altar?natural=<canto, cena ou teste>`. Entra em "Para explorar", no Compêndio (Magia natural, Paracelsismo e Bruxaria verde) e nas respostas de O que é magia. A seção 39 fica para a Kundalini.

- **O que é:** a magia que os sábios do Renascimento separavam da que chama espíritos: conhecer as forças da natureza e usá-las. A página mostra a diferença para a magia cerimonial, que é outra coisa, e para a bruxaria verde, que é de hoje.
- **O desenho é o índice:** um horto murado com oito cantos: O que é, O ânimo, Assinaturas, As forças, A terra, Faça você, A peneira e Hoje.
- **Duas colunas em cada crença:** o que se dizia e o que se sabe hoje. Onde a ideia fez mal, a página diz, como na jarrinha, que destrói o rim.
- **Faça você:** quatro testes de cozinha (o alho e o ímã, a agulha que acha o norte, o pente que puxa papel e o feijão que busca a luz). O palpite vem antes da resposta. O do alho é o que Della Porta contou ter feito.
- **A peneira:** nove frases antigas que a pessoa separa em três montes: virou ciência, ficou símbolo, não se confirmou.
- **O que você tem à mão?** Uma erva, uma pedra, um vaso, a cozinha, a janela ou só dez minutos levam a um gesto e a um lugar do app.
- **A energia do solo (dúvida de Matheus):** fica em A terra, com Anteu, pisar descalço, o descanso do campo, as três irmãs, a Pachamama e as linhas da terra. O que é invenção recente está dito. A Pachamama é religião viva: contamos, sem ensinar o rito.
- **Sem receita:** nada para beber nem passar na pele. Avisos de ímã engolido, mel para bebê, planta tóxica (0800 722 6001) e tristeza que não passa (188).
- **Pontos e dados:** nada paga, nada é guardado, sem SQL. O encargo leva só o gesto, sem palavra de crença; um teste vigia isso.
- **Desenhos próprios:** 28 cenas (`scripts/desenhos/cenas-da-natural.mjs`), com a opção `--natural`.
- **Arquivos:** `lib/altar/guias/natural.ts`; `components/altar/PaginaNatural.tsx`; `tests/altar/natural.test.mjs`. As fontes estão na própria página.
- **Rascunho do app:** exemplos, perguntas, gestos e desenhos, à espera de Matheus, de Fábio e de quem estuda ou pratica.

### 41. O som, a voz e a palavra (pedido de Matheus em 25/12/2026)

Mora em `/altar?som=<canto ou cena>`. Entra em "Para explorar", na peça "A palavra" e nas respostas de O que é magia, e na ficha Mantra do Compêndio.

- **O que é:** por que quase toda magia pede voz. A página junta os pontos que Matheus citou: dizer em voz alta o que se quer, a vibração da palavra, palavras positivas e sagradas, a criação pela fala, o som primordial, o Om e os mantras.
- **O desenho é o índice:** um vale com nove cantos: Por quê, O primeiro som, Instrumentos, Repetir, Dizer, Palavras, O corpo, A areia e Hoje.
- **Três selos separam o que se diz:** já foi medido, vem do uso e é questão de fé. "O que dizem por aí" responde a seis frases que circulam (tudo vibra, a água de Emoto, 432 Hz, 528 Hz, frase positiva e o som que faz desenhos).
- **O primeiro som:** Gênesis, o Verbo de João, o Om, Ptah, a palavra-alma dos Guarani, o Popol Vuh e as ondas de som do começo do universo. Estas não provam que tudo começou com um som, e a página diz.
- **Dizer:** a pessoa monta uma frase com duas partes, o que ela quer e o que depende dela, e a diz três vezes. Um pedido sem a parte da pessoa não fica pronto. O passo pode virar encargo.
- **O corpo:** seis sons para ouvir e repetir, e marcar onde se sentiu. Usa a mesma voz do app da magia cerimonial.
- **Instrumentos e areia:** seis sons feitos pelo app, sem gravação de cerimônia, e uma placa em que a areia forma as linhas de Chladni conforme a nota. O som só começa com um toque e para ao sair.
- **Em outros trechos:** dois rituais novos, "A palavra dita" e "Som e silêncio", que pagam como qualquer ritual. Durante um ritual, os passos de palavra lembram que vale em voz alta, baixinho ou só por dentro.
- **Fé viva:** nenhuma reza, letra de ponto ou fórmula é copiada, e nenhuma figura sagrada é desenhada. Mantra de iniciação e recitação sufi aparecem como algo que se aprende com quem guarda.
- **Cuidado:** zumbido e canto não são remédio. Rouquidão por mais de três semanas pede médico, e quem não acha palavra para a dor tem o 188.
- **Pontos e dados:** a página não paga, não ouve o microfone e não guarda nada do que se diz. Sem regra nova de pontos e sem SQL.

### 42. O gnosticismo por dentro e as palavras do Corpus (aprovado por Matheus em 26/12/2026)

- **Onde:** `/altar?gnosticismo=<sala ou cena>`, pela aba Caminhos ("Para explorar"), pelas fichas do Gnosticismo e da Gnose de Samael Aun Weor, por O que é magia e pela Gnose da Magia do Caos.
- **O mapa é o índice.** Desce da luz até o deserto, e uma escada volta. São nove lugares: a plenitude (quatro pares), a história de Sofia (sete momentos), o demiurgo (seis rostos), os sete arcontes, a subida da alma (sete vozes), os cinco mistérios, "Uma palavra, várias gnoses" (oito), quem viveu e quem vive (seis povos) e o jarro (a história). Sem pedido, abre em Sofia.
- **O demiurgo com destaque** (pergunta de Matheus): o artesão bom de Platão, o do Corpus, Yaldabaoth, o de Valentino, o de Marcião e a imagem de hoje. Nem todo texto o vê como mau, e a página diz isso.
- **Várias gnoses:** a de Hermes, a dos gnósticos, a de Tomé, a de Clemente, a da Magia do Caos (um estado da mente), jnana, marifa e a de Samael. Ficam lado a lado como parecidas, e não como iguais.
- **"Que voz é essa?":** a frase que a pessoa mais ouve por dentro leva a uma das sete vozes do Evangelho de Maria, com o que responder. Nada é guardado.
- **Do texto e do app:** nomes, caras, poderes e partes do corpo dos arcontes são do Apócrifo de João. "A cópia", cinco das sete respostas, os casos, as perguntas e os gestos são do app, e a tela avisa.
- **Cuidados escritos:** os arcontes não são extraterrestres nem um grupo secreto; a ideia de Marcião já serviu de desculpa para ódio aos judeus; os textos de Samael condenam a homossexualidade, e o app não apoia isso; o corpo não é desprezado; o rito dos mandeus não é para copiar. Traz os telefones 180, 188 e 192.
- **Palavras gregas no Corpus Hermeticum** (pedido de Matheus): doze, com a escrita grega, o sentido, o tratado em que aparecem e uma pergunta. Abrem por `/altar?compendio=corpus-hermeticum&palavra=<id>`, e a página do Hermetismo tem um atalho.
- **Privacidade:** o encargo leva só o gesto, sem palavra que conte a crença da pessoa. Um teste vigia isso.
- **Desenhos próprios:** 52 cenas (`scripts/desenhos/cenas-do-gnosticismo.mjs`), com a opção `--gnosticismo`.
- **Pontos e dados:** nada muda. Os dois rituais novos, `sete-respostas` e `cantar-em-silencio`, valem como qualquer ritual. Testes em `tests/altar/gnosticismo.test.mjs`.

### 43. A geomancia por dentro (aprovado por Matheus em 26/12/2026)

- **Onde:** `/altar?geomancia=<figura, parente ou ler>`, pela aba Caminhos ("Para explorar"), pela ficha nova do Compêndio, por O que é magia, por "Pelo mundo" na Magia elemental e pelo Oráculo.
- **A bandeja é o índice.** Uma caixa de areia mostra as 16 figuras, e cada uma abre a sua cena, o que os pontos parecem, o que ela diz, para que os antigos a achavam boa, a vida real, uma pergunta, três gestos, o planeta e se ela fica ou passa. As quatro linhas são botões: trocar um ponto leva a outra figura.
- **Leitura na hora:** a pessoa risca quatro faixas de areia, tocando ou arrastando, sem contar. O app tira os pontos de dois em dois e mostra o que sobra. No teclado, cada Enter é um ponto. "Riscar por mim" sorteia com a mesma chance para as 16.
- **O escudo:** quatro figuras riscadas geram as outras doze. A resposta vem em quatro lugares: o seu lado, o outro lado, a resposta e o que fica com você. O total de pontos é comparado com 96, como fazia Pedro de Abano. Um teste percorre os 65.536 escudos possíveis e confirma que o juiz só pode ser uma de oito figuras.
- **Duas geram uma:** a mesma conta em ponto pequeno, para duas pessoas ou dois planos.
- **No Oráculo:** a geomancia virou uma das outras artes (`arte: 'geomancia'`, com `figuras`, um código ou quatro). Entra no tipo `consulta`, que já existe, e por isso não há SQL. O que se riscou no Altar só é guardado se a pessoa levar para lá.
- **Pelo mundo:** a ciência da areia, a máquina de 1241, Dante e Chaucer, Sikidy, Ifá, I Ching e o aviso de que feng shui não é isto. Ifá e Sikidy são contados com respeito e não são ensinados.
- **O que ficou de fora:** o signo e o elemento de cada figura, porque os autores não concordam, e as doze casas astrológicas.
- **Limites escritos:** não serve para decidir sobre saúde, remédio, dinheiro ou segurança. A Tristeza traz o telefone 188.
- **Desenhos próprios:** 22 cenas (`scripts/desenhos/cenas-da-geomancia.mjs`), com a opção `--geomancia`. Os pontos de cada figura aparecem no céu da cena.
- **Pontos e dados:** nada muda. Os dois rituais novos, `pergunta-a-terra` e `duas-tacas`, valem como qualquer ritual. Testes em `tests/altar/geomancia.test.mjs`.

### 44. Explorar: as nove portas e as pontes (aprovado por Matheus em 26/12/2026)

Pedido dele: símbolos para tocar no lugar da lista de nomes, uma divisão que mostre o que é distinto do quê, e pontes entre assuntos parecidos. Escolheu, num protótipo, as portas como entrada e o céu para as pontes.

- **Onde:** aba Explorar (`/altar?aba=explorar`), `/altar?porta=<grupo>` e `/altar?ponte=<assunto>`; `?ponte=` vazio é o céu com todas. A aba Caminhos fica só com o que é da pessoa: caminhos escolhidos, afinidade e presenças. Onde as seções anteriores dizem "aba Caminhos (Para explorar)", leia Explorar.
- **Nove portas:** são os nove grupos da seção 1, cada um com símbolo e cor. Dentro: "O que é próprio daqui", "Não confunda", as páginas com desenho, as fichas em partes (Índia, China, Japão...) e as pontes. Afro-brasileira e Indígena ainda não têm página com desenho, e a tela diz por quê.
- **Oito pontes:** elementos, som e palavra, corpo e respiração, céu e planetas, anjos e espíritos, ervas e pedras, símbolos e selos, proteção e limpeza. Cada uma diz o que se parece e o que muda, e cada voz abre no lugar certo da página ou da ficha. Os textos resumem o que essas páginas já contam, com as fontes delas.
- **Uma busca só:** páginas, portas, pontes, runas, pedras, ervas, espíritos, anjos, quem acompanha, temas e tradições (`Achados.tsx`, que também serve ao Compêndio). As fichas só carregam quando alguém busca.
- **Voltar:** cada página volta para a sua porta (`VoltaDaPagina`), e não mais para a aba Hoje.
- **Página nova:** entra em `PAGINAS_DO_ALTAR` e numa porta, em `src/lib/altar/explorar.ts`, com a capa feita por `scripts/desenhos/capas.mjs`. O teste acusa página fora de Explorar e tradição fora das partes.
- **Limites:** nada é guardado, nada muda pontos, sem SQL. Símbolos, cores, nomes curtos das portas e textos são rascunho; o visual final passa por Fábio.

### 45. A Goécia por dentro (aprovado por Matheus em 26/12/2026)

Completa a lista dos 72 (seção 21), que segue em `/altar?compendio=espiritos`. Mora em `/altar?goecia=<cena, espírito, parte do círculo, hoje ou vaso>`.

- **O vaso:** fechado num lago da Babilônia. "Quebrar o selo" solta as 72 luzes. Só anda quando a pessoa toca, e, com movimento reduzido, vai direto ao fim.
- **A lenda:** o anel, os operários do templo, o vento no odre, o vaso no lago e o gênio do jarro. Cada cena diz de que livro vem. A página avisa que esse Salomão é personagem de lenda.
- **Quem eram antes:** uma máscara que se arrasta, com a gravura de 1863 por cima e quem era antes por baixo. São seis: Bael, Astaroth, Berith, Phenex, Asmoday e Amon. Cada um diz o quanto se sabe da ligação, e a página avisa que da maioria dos 72 ninguém sabe a origem do nome.
- **O círculo:** sete partes que se tocam no desenho e nos botões. A primeira frase é o que o livro diz; a segunda é leitura do app.
- **Hoje:** quem manda neles, quem os trata como deuses, quem olha para dentro e quem estuda. Exu não é demônio, medo não é prova, e quando procurar médico ou psicólogo, com o 188.
- **O seu vaso:** guarda uma preocupação até a hora marcada. O texto fica só na tela. A página diz que os estudos desse exercício têm resultado misto.
- **Limite:** não ensina evocação. Não traz palavras, medidas, materiais, horas nem modo de usar o selo. Fica fora das três perguntas de "O que é magia", que sugerem por onde começar.
- **Pontos:** ler e tocar não paga. Nada se guarda, sem SQL.
- **Rascunho do app:** perguntas, gestos, símbolos do círculo e desenhos.
- **Arquivos:** `lib/altar/guias/goecia.ts`; `components/altar/PaginaDaGoecia.tsx` e `DesenhosDaGoecia.tsx`; `scripts/desenhos/cenas-da-goecia.mjs` (`desenhar-cenas.mjs --goecia`, 15 cenas); `tests/altar/goecia.test.mjs`.

### 46. A Teurgia por dentro (aprovado por Matheus em 26/12/2026)

É o par da Goécia (seção 45): uma aponta para a outra. Mora em `/altar?teurgia=<luz, elo da corrente, história, oracao, goecia ou historia>`.

- **O pavio:** a imagem de Proclo. A pessoa aproxima a vela, a fumaça sobe e o fogo desce sem encostar. Só anda no toque.
- **A escada:** seis luzes, dos deuses às almas, na ordem de Jâmblico ("Sobre os mistérios", livro II). Cada uma diz como aparece e o que deixa em quem vê. A página avisa que daimon ainda não é demônio.
- **A corrente do Sol:** um jardim com a hora do dia que se arrasta. O lótus abre, o heliotrópio se vira, e galo, leão, pedra, louro e palmeira contam o que têm do Sol, segundo Proclo.
- **Uma oração:** os três tempos de Jâmblico (juntar, concordar, descansar), com a parte de hoje escrita pelo app: leve, sem objeto e sem segredo.
- **Histórias:** a chuva de Juliano, as fontes de Gadara, Sosípatra, a estátua de Hécate e o imperador Juliano. Cada uma diz de onde vem.
- **E a goécia?:** lado a lado, com a opinião de Santo Agostinho de que as duas são engano. "De onde vem" conta como o nome mudou de sentido até hoje.
- **Limite:** não ensina a animar estátua nem a receber espírito, e nenhum rito troca médico, remédio ou terapia.
- **Onde aparece:** porta Hermética, ponte "Anjos e espíritos", fichas da Teurgia e da Goécia, e as três perguntas de "O que é magia".
- **Pontos:** ler e tocar não paga. Nada se guarda, sem SQL.
- **Rascunho do app:** a oração de hoje, perguntas, gestos e desenhos.
- **Arquivos:** `lib/altar/guias/teurgia.ts`; `components/altar/PaginaDaTeurgia.tsx` e `DesenhosDaTeurgia.tsx`; `scripts/desenhos/cenas-da-teurgia.mjs` (`desenhar-cenas.mjs --teurgia`, 14 cenas); `tests/altar/teurgia.test.mjs`.

### 47. Magia angelical por dentro (aprovado por Matheus em 26/12/2026)

Responde à pergunta de Matheus: de onde vem o costume de pedir coisas a anjos. Mora em `/altar?angelica=<rosto, parada, tradição, pedido ou peneira>`. A lista de nomes, coros e selos continua em `/altar?compendio=anjos`, e uma aponta para a outra.

- **O viajante:** nos relatos antigos o anjo chega como gente. "Olhar de novo" abre as asas. Só anda no toque.
- **Os rostos:** as rodas de Ezequiel, os serafins de Isaías, as asas vindas da Vitória romana, Miguel de armadura e as crianças do Renascimento.
- **De onde vem:** oito paradas, de Tobias às cartas da Nova Era: Sefer ha-Razim, os palácios, Raziel, Ars Notoria, John Dee, os 72 nomes (com a febre brasileira dos anos 1990) e as cartas de anjos.
- **Como se fala:** sete tradições, cada uma no seu jeito. A página diz quem não reza a anjos.
- **Um pedido:** escolher com quem, escrever e entregar. O papel abre asas e some na janela. O texto não é guardado nem vai para o endereço. Depois vem "A minha parte", com um gesto para os Encargos.
- **A peneira:** sete sinais de que um recado deve ser recusado. O mais grave leva ao 188.
- **Limite:** não ensina a chamar anjos nem espíritos, e nenhum pedido troca médico, remédio ou terapia.
- **Onde aparece:** porta Hermética, ponte "Anjos e espíritos", lista de anjos, Teurgia, fichas da cabala prática e da magia enoquiana, e as três perguntas de "O que é magia".
- **Pontos:** ler, pedir e tocar não paga. Sem SQL.
- **Rascunho do app:** o pedido, a peneira, perguntas, gestos e desenhos.
- **Arquivos:** `lib/altar/guias/angelica.ts`; `components/altar/PaginaAngelica.tsx` e `DesenhosAngelicos.tsx`; `scripts/desenhos/cenas-angelicas.mjs` (`desenhar-cenas.mjs --angelica`, 16 cenas); `tests/altar/angelica.test.mjs`.

### 48. A Mesopotâmia por dentro (aprovado por Matheus em 26/12/2026)

- **Onde:** `/altar?mesopotamia=<sala ou cena>`, pela porta Povos antigos em Explorar, pela ficha Mesopotâmica do Compêndio e por O que é magia.
- **A cidade é o índice.** O desenho vai do céu até debaixo da terra, e cada um dos nove lugares abre uma sala: deuses e poderes (7), o sopro e os ventos (6), ler os sinais (5), Gilgamesh (7), a vida de todo dia (6), os guardas da porta (5), verdade e invenção (5), os sete portões (9) e a história com as fontes.
- **Cada cena** conta o que os textos dizem, o que isso quer dizer, um exemplo de hoje, uma pergunta e três gestos.
- **Os sete portões** seguem a tradução de Oxford (ETCSL 1.4.1), peça por peça. A página avisa que um manuscrito traz outra ordem. "O que pesa hoje?" leva de uma frase a um portão, e a frase mais pesada mostra o 188.
- **Respirar com o vento:** um barco guia oito sopros, com um ritmo para cada vento e sem prender o ar. Nada é guardado e não há pontos. Com movimento reduzido, o texto basta. O aviso manda parar se der tontura.
- **Dito com honestidade:** o nome de Enlil como "Senhor Vento" é disputado; ligar vento a emoção é ideia do app; extraterrestres e o Necronomicon aparecem como invenção; o culto de hoje é reconstrução; os assírios de hoje são um povo vivo, quase todo cristão.
- **Limites escritos:** morte, luto e fundo do poço trazem o 188. A adivinhação não substitui médico nem conta feita. O app não ensina sacrifício. Bebida e medo de azar têm cuidado próprio.
- **Desenhos próprios:** 52 cenas (`scripts/desenhos/cenas-da-mesopotamia.mjs`), com a opção `--mesopotamia`, e a capa em Explorar.
- **Pontos e dados:** nada muda. Os dois rituais novos, `sete-portoes` e `quatro-ventos`, valem como qualquer ritual. Testes em `tests/altar/mesopotamia.test.mjs`.

### 49. Umbanda por dentro (aprovado por Matheus em 26/12/2026)

Mora em `/altar?umbanda=<guia, época ou pergunta>`. As três páginas desta leva são religiões vivas e diferentes entre si, e cada uma tem o próprio endereço.

- **A gira:** um encontro do começo ao fim, em cinco passos que mudam o desenho no toque. É dado como exemplo, porque cada casa faz do seu jeito.
- **Quem chega:** nove grupos de guias, mostrados pelo que trazem na mão, sem rosto.
- **As linhas:** a página diz que a lista muda de casa para casa, e compara Umbanda e Candomblé lado a lado.
- **De onde vem:** a raiz africana e indígena, a história de 1908 e o que se discute nela, e as muitas umbandas de hoje.
- **Primeira visita:** seis perguntas de quem nunca foi.

**Regras comuns às três páginas:**

- Orixás e guias aparecem por sinais, nunca com rosto.
- O app não diz o orixá de ninguém e não faz teste para isso. Elas também ficam fora do "Por onde começar".
- Nada de ensinar oferenda, ponto riscado, incorporação ou fundamento. Cantos e rezas não são copiados.
- Exu não é o diabo, e isso está escrito nas três.
- Amor não se amarra. Ameaça e cobrança para "desfazer trabalho" são golpe.
- Racismo religioso é nomeado, com o Disque 100.
- Ler e tocar não paga pontos e não guarda nada. Só o gesto levado para os Encargos segue a regra que já existe.
- Os textos são rascunho do app e pedem a leitura de alguém de dentro de cada religião.

### 50. Candomblé por dentro (aprovado por Matheus em 26/12/2026)

Mora em `/altar?candomble=<orixá, nação, cargo, época ou pergunta>`.

- **A natureza:** uma paisagem com doze pontos que se tocam. Cada lugar leva ao orixá que cuida dele.
- **Doze orixás:** do que cuida, uma história e uma pergunta. As histórias vêm como "Conta-se" e têm várias versões.
- **As nações e quem é quem:** Ketu, Jeje e Angola, e os cargos da casa.
- **De onde vem e perguntas:** as três fundadoras, a licença da polícia, o acervo devolvido, e respostas curtas sobre visita, iniciação e sacrifício.
- **Orixá não é santo:** a dupla com o santo católico muda entre o Rio e a Bahia.

### 51. Quimbanda por dentro (aprovado por Matheus em 26/12/2026)

Mora em `/altar?quimbanda=<caminho ou frase>`.

- **Três Exus:** a encruzilhada se acende e separa o orixá, o guia da Umbanda e o povo da rua.
- **Seis caminhos:** de como missionários chamaram Exu de diabo até a Quimbanda de hoje, passando pela Pombagira e pelo Sul.
- **A fama:** cinco frases que se ouvem por aí, cada uma com a resposta, e o que fazer diante de ameaça, com o 188.

### 52. A Cabala por dentro (aprovado por Matheus em 26/12/2026)

- **Onde:** `/altar?cabala=<sala ou cena>`, pela porta Fé e oração em Explorar, por quatro fichas de cabala do Compêndio e por O que é magia. O guia é `lib/altar/guias/cabala-pomar.ts`; `cabala.ts` continua sendo o da Árvore da Vida.
- **Quem fica no centro:** a tradição judaica, de onde as outras vieram. A cristã e a hermética têm uma sala cada, do lado de fora do muro. A hermética leva à Árvore da Vida, que continua com a página dela.
- **O pomar é o índice.** Pardes quer dizer pomar, e é a imagem que a tradição usa para si. São onze lugares: quatro jeitos de ler (5), a luz e os vasos (6), as dez qualidades (10), os andares da alma (5), as 22 letras (7), o que se faz (6), as lendas (5), a cabala cristã (3), a hermética (4), verdade e invenção (6) e a história com as fontes.
- **Cada cena** conta o que a tradição diz, o que isso quer dizer, um exemplo de hoje, uma pergunta e três gestos.
- **As dez qualidades** seguem A palmeira de Débora, de Moisés Cordovero, que pergunta como imitar cada uma no trato com os outros. Uma frase do dia a dia leva a uma delas.
- **As letras** seguem o Sefer Yetzirah, com o valor de cada uma. A pessoa toca numa palavra e vê a soma. É para olhar, não para prever.
- **Os 49 dias** dão uma pergunta por dia, em qualquer época. Entre a Páscoa judaica e Shavuot, a página abre no dia certo pelo calendário hebraico do aparelho. A bênção da contagem não é ensinada: é preceito do povo judeu. Nada é guardado.
- **Limites escritos:** o nome de quatro letras não aparece, nem em texto nem em desenho, e um teste confere. A página não ensina a usar nomes sagrados, não prevê nem cura, e diz que a tradição pertence ao povo judeu. O dibuk traz o cuidado com a saúde mental.
- **Dito com honestidade:** a autoria do Zohar é disputada; o golem de Praga só aparece por escrito no século 19; o fio vermelho, a idade de quarenta anos, os cursos caros e a palavra "cabal", usada contra os judeus, têm cena própria.
- **Desenhos próprios:** 59 (`scripts/desenhos/cenas-da-cabala.mjs`), com a opção `--cabala`, e a capa em Explorar.
- **Pontos e dados:** nada muda. Os dois rituais novos, `juntar-faiscas` e `falar-a-sos`, valem como qualquer ritual. Testes em `tests/altar/cabala-ampla.test.mjs`.

### 53. Sonhos e viagem astral por dentro (aprovado por Matheus em 26/12/2026)

- **Onde:** `/altar?sonhos=<sala ou cena>`, pela porta Moderna e mental em Explorar, pela ponte Sonhos, por três fichas do Compêndio e por O que é magia. O guia é `lib/altar/guias/sonhos.ts`.
- **O campo da noite é o índice**, com dez lugares: a noite por dentro (5), tipos de sonho (7), lembrar e anotar (5), sonho lúcido (7), viagem astral (8), quando assusta (5), o que os povos contam (9), a casa de Jung (6), verdade e invenção (6) e a história com as fontes.
- **Cada cena** separa o que se conta do que se mediu, e traz um exemplo de hoje, uma pergunta e três gestos.
- **O diário continua no Repouso.** Esta página só lê as etiquetas que se repetem em dois sonhos ou mais, para mostrar os sinais de sonho. O diário do Repouso e as práticas Sonho lúcido e Projeção do Sopro levam a ela, e ela leva a eles.
- **Uma noite inteira:** a pessoa arrasta a hora e vê a fase de uma noite média de oito horas. É um desenho médio, não uma medida da noite dela.
- **Conversar com o sonho:** oito figuras comuns, três perguntas cada. Nenhuma diz o que o sonho significa. Nada é guardado.
- **Jung entra como sala**, porque é psicologia, e não tradição nem religião. Uma página própria sobre ele e o inconsciente é ideia para Matheus escolher.
- **Limites escritos:** a página não interpreta, não prevê e não trata. O sono vem antes da técnica: ela não pede para acordar de propósito e diz quando deixar de lado e quando procurar ajuda.
- **Dito com honestidade:** não há prova de que alguém veja de longe fora do corpo nem de que o sonho mostre o futuro; o "método Senoi" não era dos Senoi; "tempo do sonho" traduz mal a palavra dos povos da Austrália; curso que cria medo para vender proteção tem cena própria.
- **Desenhos próprios:** 60 (`scripts/desenhos/cenas-dos-sonhos.mjs`), com a opção `--sonhos`, e a capa em Explorar. Nenhum imita a arte de um povo nem mostra profeta.
- **Pontos e dados:** nada muda. Os dois rituais novos, `pergunta-ao-sonho` e `partir-e-voltar`, valem como qualquer ritual. Testes em `tests/altar/sonhos-por-dentro.test.mjs`.

### 54. Quem caminha comigo (aprovado por Matheus em 26/12/2026)

É a página do anjo da guarda (seção 21), que cresceu. O endereço não mudou: `/altar?compendio=guarda&item=<companhia>`.

- **A roda:** quem lê está no meio, com vinte luzes em volta. A luz tocada mostra o desenho da companhia e uma frase, e leva à cena dela. Dá para acender um grupo inteiro.
- **Seis grupos:** vem com você, já foi gente, família e casa, abre o caminho, é parte de você e quem pesa. As oito companhias antigas continuam, com os mesmos nomes no endereço.
- **Lado a lado:** duas quaisquer, com as mesmas perguntas (de onde, já foi gente, é só seu, o que faz, pode ser mau), e cinco pares que muita gente confunde.
- **Se algo pesa:** quatro respostas, com o cuidado de saúde na frente.
- **O outro olho:** o poema atribuído a Rumi, resumido por nós. O texto não é copiado, porque a versão conhecida tem autor recente.

**Regras:**

- O app não diz quem acompanha alguém, nem que alguém tem encosto ou obsessor.
- Cansaço, tristeza, voz e medo que dura pedem médico ou psicólogo; a página traz o 192 e o 188.
- Cobrar com ameaça para "tirar" é golpe. Chamar a religião dos outros de encosto é ofensa, com o Disque 100.
- Exu e orixá não são encosto, Exu não é o diabo, e jinn não quer dizer demônio.
- Não se ensina a chamar nem a mandar embora ninguém. Só leitura: não vale ponto e nada se guarda.

As luzes têm 44 px de espaço num celular de 320 px, e o teste confere. Os textos estão em `src/lib/altar/guarda.ts` e os onze desenhos novos em `scripts/desenhos/cenas-da-companhia.mjs` (`--companhia`).

### 55. Assuntos novos em páginas que já existiam (pedido de Matheus em 26/12/2026)

Matheus trouxe uma lista grande de símbolos e pediu para começar pelos lugares que já existem, sem juntar tudo numa página só. Nada daqui vale ponto nem se guarda.

| Onde | O que entrou |
|---|---|
| Compêndio, Números | o 1 e o 2, dos pitagóricos |
| Compêndio, Dimensões e consciência crística | tema novo: o que é dimensão na matemática, "5D" como crença, consciência crística e Cristo cósmico |
| Hermetismo, A escada das coisas | seis degraus que se tocam, da pedra a Deus: o que se dizia, o que há daquilo na pessoa e uma pergunta (`&degrau=plantas`) |
| Árvore da Vida, A árvore ao contrário | as cascas (*qlippoth*, a "árvore da morte"): cada esfera mostra a qualidade que passou da medida e leva às Sombras |
| Magia elemental, caminho do Fogo | O fogo que limpa: a fogueira do Irã, os zoroastristas e Beltane, com três gestos de casa |
| Mudra e práticas dos Chakras | oito gestos das mãos desenhados |
| Chakras, Os sete | pedras e comidas pela cor, fechadas, com o aviso |

**Regras:**

- A escada é um mapa antigo. Nenhum degrau vira nível, nota ou valor de alguém, e a página conta que ela serviu para defender que cada um ficasse no seu lugar.
- As cascas não trazem nome de demônio, chamado nem rito.
- "5D" e consciência crística aparecem como crença, com a origem. O app não mede a consciência de ninguém.
- Nenhuma fonte lida liga mudra ou pedra a um chakra. Os mudras valem para os sete, e as pedras aparecem só pela cor. As comidas são escolha do app.
- Não se ensina a pular fogueira.

Textos em `src/lib/altar/guias/escada.ts`, `src/lib/altar/mudras.ts`, `src/lib/chakras/pela-cor.ts` e no fim de `guias/cabala.ts`. O desenho do fogo está em `scripts/desenhos/cenas-do-corpo.mjs`.

### 56. O Espiritismo por dentro (aprovado por Matheus em 26/12/2026)

Endereço: `/altar?espiritismo=`, vazio, com uma época, um ponto da viagem, uma pergunta ou o nome de uma seção. Fica na porta Fé e oração.

- **No centro:** uma noite em cinco momentos: a chegada, a palestra, o passe, a água e a saída.
- **A viagem:** um desenho em pé com seis pontos (nascer, viver, morrer, soltar-se, reencontrar, escolher a volta), que dá a volta e recomeça.
- **De onde vem:** seis épocas, das batidas de 1848 a Chico Xavier, com a confissão de Maggie Fox e a lei de 1890.
- **O obsessor:** o que Kardec escreveu. É conversa, não expulsão. Leva a "Quem caminha comigo" (seção 54), e o mentor e o obsessor de lá trazem para cá.
- **Mediunidade, lado a lado com a Umbanda e dúvidas:** entram também o que a ciência diz, o dinheiro, o atendimento a sós e os trechos racistas de Kardec.

**Regras:**

- O app não diz quem é médium nem quem tem obsessor, e não ensina a receber espírito nem a dar passe.
- Doença, voz que manda e luto pedem médico e psicólogo; a página traz o 192 e o 188.
- O que só a religião afirma aparece como crença dela. O que é contado por biografias espíritas vem com aviso.
- Kardec, Bezerra e Chico aparecem pelos objetos, sem rosto.
- Só leitura: não vale ponto e nada se guarda.

Os pontos da viagem têm 44 px de espaço num celular de 320 px, e o teste confere. Os textos estão em `src/lib/altar/guias/espiritismo.ts` e os catorze desenhos em `scripts/desenhos/cenas-do-espiritismo.mjs` (`--espiritismo`).

### 57. Jung e o inconsciente por dentro (pedido de Matheus em 26/12/2026)

- **Onde:** `/altar?jung=<lugar ou cena>`, pela porta Moderna e mental em Explorar, pelas Sombras, por Sonhos, pelo Compêndio e por O que é magia. O guia é `lib/altar/guias/jung.ts`.
- **A ilha é o índice**, com onze lugares. Fora da água: o eu (5), a máscara (4), a sombra (6), os jeitos de ver o mundo (6), a verdade e a invenção (7) e a cabana com a história e as fontes. Embaixo: os nós (6), o outro de dentro (4), as figuras do fundo (8), os jeitos de mergulhar (6) e o caminho de ficar inteiro (6).
- **Cada cena** traz o que é, o que Jung dizia, um exemplo de hoje, uma pergunta e três gestos.
- **É psicologia, e não religião**, e a página diz isso no começo. Está no Altar porque a sombra, os símbolos e a imaginação ativa já moravam nele.
- **O jogo das palavras** lembra o teste de 1904. Compara a pessoa só com ela mesma, mostra no máximo três palavras e diz que a demora pode não ser nada. Não é teste nem diagnóstico.
- **Quem me irrita:** a pessoa escolhe o que incomoda e recebe uma pergunta e um dom possível. O texto lembra que às vezes o outro está mesmo errado.
- **Riscar o meu círculo:** o traço do dedo se repete em 6, 8 ou 12 voltas. Quem não puder riscar tem o traço de sorte.
- **Nada é guardado** nos três. O que vira registro vai para as Sombras, o Meu diário ou um ritual, por escolha da pessoa.
- **Dito com honestidade:** não há prova aceita do inconsciente coletivo; os doze arquétipos das marcas não são de Jung; o teste das 16 letras veio depois dele; o outro de dentro carrega preconceito da época. Também entram a revista sob controle nazista, as frases racistas e o caso com Sabina Spielrein, que foi abuso de confiança. Nise da Silveira tem cena própria.
- **Limites escritos:** o app não diz o tipo nem o arquétipo de ninguém e não substitui a terapia. As cenas mais fundas dizem quando parar e onde pedir ajuda.
- **Desenhos próprios:** 60 (`scripts/desenhos/cenas-de-jung.mjs`), com a opção `--jung`, e a capa em Explorar. A sombra é uma silhueta de luz roxa, nunca uma pessoa de pele escura. O Livro Vermelho não é copiado.
- **Pontos e dados:** nada muda. Os dois rituais novos, `conversar-com-a-imagem` e `circulo-do-dia`, valem como qualquer ritual. Testes em `tests/altar/jung-por-dentro.test.mjs`.
### 58. O Cristianismo por dentro (pedido de Matheus em 26/12/2026)

Matheus pediu que não fosse "extremamente crente com preconceitos" e perguntou o que dá para aproveitar. Endereço: `/altar?cristianismo=`, vazio, com uma história, uma pessoa, um ponto do rio, uma pergunta ou o nome de uma seção. É a primeira página da porta Fé e oração.

- **O labirinto:** o da catedral de Chartres, calculado em `src/lib/altar/guias/labirinto.ts` (onze voltas, quatro quartos, um caminho só). A luz anda e para em cinco lugares, cada um com uma pergunta. Logo no começo ela passa perto do centro, e quase no fim volta à beirada: isso é do desenho de verdade.
- **Para levar:** oito práticas que servem também a quem não crê (silêncio, ler devagar, rever o dia, um dia de parar, andar, mais um prato, cuidar e perdoar), com o módulo em que cada uma cabe.
- **As histórias:** seis dos evangelhos, com a virada e um exemplo de hoje.
- **Muitos braços:** um rio em pé com oito pontos, da Judeia à Etiópia, aos quakers, às irmandades do Rosário e aos pentecostais.
- **Gente assim:** nove pessoas, das mães do deserto a Nhá Chica e Irmã Dulce.
- **As feridas e as dúvidas:** fogueiras, escravidão, ódio aos judeus, ataque a terreiros, o lugar das mulheres e abuso; e ser gay, misturar com o Altar, pecado, inferno, Natal e se Jesus existiu.

**Regras:**

- O app conta e não prega: não diz no que crer, não chama ninguém de pecador e não ataca outra religião.
- Perdoar nunca é voltar para quem machucou nem deixar de denunciar.
- Lenda aparece como lenda, e o que os estudiosos discutem aparece como discussão.
- Ninguém tem rosto, e Jesus não aparece desenhado.
- "Noite escura" não é diagnóstico, e a página traz o 188 e o Disque 100.
- Só leitura: não vale ponto e nada se guarda. A luz do labirinto só anda com o toque e pula direto quando a pessoa pede menos movimento.

Os pontos do rio têm 44 px de espaço num celular de 320 px, e o teste confere. Os textos estão em `src/lib/altar/guias/cristianismo.ts` e os dezoito desenhos em `scripts/desenhos/cenas-do-cristianismo.mjs` (`--cristianismo`).

### 62. O Islã por dentro (pedido de Matheus em 26/12/2026)

Matheus pediu o Islã depois do Cristianismo e perguntou se existe um Islã esotérico. Existe, e a página responde isso com uma seção própria. Endereço: `/altar?isla=`, vazio, com uma história, uma vida, um vale, uma pergunta ou o nome de uma seção. Fica na porta Fé e oração.

- **O padrão:** o desenho geométrico das mesquitas, calculado em `src/lib/altar/guias/padrao-de-estrelas.ts`. Cada toque dá um traço: o círculo, os oito pontos, os dois quadrados, a estrela e a parede inteira, cada um com uma pergunta.
- **O essencial:** Deus único, Maomé e o Alcorão, Jesus no Islã, as orações, dar uma parte, o Ramadã e Meca.
- **O lado de dentro:** sufismo, o que aparece e o que está escondido, mestre e ordem, o giro, os centros sutis, as letras, os ismaelitas e quem não aceita nada disso.
- **Os sete vales:** a viagem dos pássaros, do poema de Attar (1177), num desenho em pé com nove pontos.
- **Para levar:** oito costumes que servem também a quem não crê, com o módulo em que cabem.
- **As histórias e quem viveu:** seis contos (Nasrudin, o elefante no escuro, a formiga de Salomão) e oito vidas, de Khadija aos malês de Salvador.
- **Os jinns, as feridas e as dúvidas:** o gênio da lâmpada, jinn ou doença; escravidão, grupos armados, leis que castigam, mulheres e islamofobia; Alá, sunitas e xiitas, jihad, ser gay e a imagem de Maomé.

**Regras:**

- O app conta e não prega, e não trata o sufismo como coisa separada da religião.
- Maomé, os outros profetas e as pessoas próximas dele não aparecem desenhados, só as coisas delas. Um teste confere Khadija e Bilal.
- Nenhum verso do Alcorão nem letra árabe de enfeite nos desenhos.
- O app não ensina a chamar jinn, e ouvir vozes ou ter crise pede médico.
- Lenda aparece como lenda: a tocha e a água de Rabia, e a dúvida dos historiadores sobre Fátima al-Fihri.
- Só leitura: não vale ponto e nada se guarda. O desenho só anda com o toque e pula direto quando a pessoa pede menos movimento.

Os pontos dos vales têm 44 px de espaço num celular de 320 px, e o teste confere. A fila de miniaturas com oito cenas passou a ter quatro por linha no celular, aqui e nas outras páginas do Altar. Os textos estão em `src/lib/altar/guias/isla.ts` e os dezenove desenhos em `scripts/desenhos/cenas-do-isla.mjs` (`--isla`).


### 59. Proteção e limpeza por dentro (pedido de Matheus em 26/12/2026)

- **Onde:** `/altar?protecao=<lugar ou cena>`, pela porta Magia do povo e pela ponte Proteção e limpeza em Explorar, pelo Compêndio e por O que é magia. O guia é `lib/altar/guias/protecao.ts`.
- **O castelo é o índice**, com onze lugares: a água (6), a porta (6), o círculo e o limite (6), o som (5), fogo e fumaça (5), os objetos (7), as palavras (6), o olhar dos outros (5), o que está pesando (7), quem vende medo (7) e a casa do guarda, com a história e as fontes.
- **Cada cena** traz o costume, de onde vem ou o que se sabe, um exemplo de hoje, uma pergunta e três gestos.
- **Não repete a vila:** figa, arruda, sal grosso, carranca e benzimento continuam na Magia popular. As cenas levam até lá.
- **O que está pesando:** sete frases levam a sete motivos, do sono ao gás da casa. Para quem crê, o app não diz que é nem que não é espiritual.
- **Quem vende medo:** as frases comuns em golpes, como sair e como é quem cuida de verdade, para não culpar terreiro, igreja nem benzedeira.
- **A minha limpeza:** tempo e o que se tem à mão viram três passos, sempre limpar, guardar e fechar. O texto diz que uma vez basta.
- **Fechar o portão:** seis situações, com uma frase gentil e uma firme. Com quem dá medo, a segurança vem antes da frase.
- **Os quatro lados:** quatro toques fecham um círculo. É gesto do app, e não ritual de uma tradição.
- **Isso é golpe?:** sete sinais para marcar. Pedir para largar remédio ou dizer que parar é pior já basta para a página dizer "pare".
- **Nada é guardado** nos quatro.
- **Limites escritos:** o app não diz que alguém está sob ataque, não prevê nem cura. Diz o que não tem prova, avisa sobre fumaça, brasa, vela, gás e água fria, e aponta 180, 190, 192, 193, 188 e Disque 100. Fala também de quando a proteção vira repetição sem fim.
- **De quem é:** a mezuzá é mandamento, e não amuleto; povos indígenas pedem que outros não usem a sálvia branca; as suras, o paritta e o salmo são contados, sem copiar o texto.
- **Desenhos próprios:** 62 (`scripts/desenhos/cenas-da-protecao.mjs`), com a opção `--protecao`, e a capa em Explorar. Nenhum mostra profeta, orixá ou rosto de santo, nem a letra de um texto sagrado.
- **Pontos e dados:** nada muda. Os dois rituais novos, `limpar-guardar-fechar` e `fechar-o-portao`, valem como qualquer ritual. Testes em `tests/altar/protecao-por-dentro.test.mjs`.

## Cobertura das listas

Tudo o que Matheus e Astro Boy trouxeram na conversa de 23/12/2026. O nível (F, M ou R) de cada tradição está no levantamento.

| Item | Fase | Onde |
|---|---|---|
| Rituais, 4 elementos, elemento na prática | 1 | Criador de rituais; Pontuação |
| Sabás e esbás, para qualquer pessoa | 1 | Roda do ano |
| Trataka e outras práticas elementares | 1 | Catálogo de práticas |
| Ervas: cultivar e usar | 1 | Cultivar no Jardim (Terra); usar no Altar (Água) |
| Éter e cinco elementos chineses | 1, 6 e 8 | Éter; fichas |
| Sombras dos elementos e do mapa, integração | 1, 5 e 6 | Sombras |
| Lutas e seus elementos | 2 | Treinos; Pontuação |
| Oração, bênção, práticas católicas e de outras religiões | 1 | Práticas, caminhos |
| Meditação, respiração, pranayama, mudras | 1 | Passos (componente dos Chakras) |
| Qi, chi, ki, mana, prana | 1 e 8 | Prática "energia nas mãos"; ficha |
| Visualização, pensamento com emoção, intuição, psíquica | 1 | Passos e intuição |
| Passe, energia passada pelo mestre (shaktipat, Reiki) | 1 e 8 | Registro; ficha |
| O que se faz sozinho e o que pede mestre | 1 | Marca de cada prática |
| Amuletos, escapulários, colares, poderes | 3 | Consagrados |
| Bruxaria de cristais | 3 e 8 | Consagrados; ficha |
| Intenção sobre o app | 4 | Camada |
| Projeção astral | 4 | Repouso |
| Magia tecnológica, sigilos, servidores | 1 e 4 | Modelo de sigilo; camada |
| Quatro corpos, outros sistemas, corpos sem forma humana | 6 | Corpos |
| Aura, manchas na aura | 6 | Corpos |
| Vícios | 6 | Só mancham se a própria pessoa marcar, numa Sombra. Cuidado com vício não é deste módulo |
| Dias da semana, planetas, horários | 7 | Bom momento |
| Afinidade pelo mapa, Água, Peixes, Terra cética | 7 | Afinidade |
| Classes: bruxas, feiticeiros, outros magos | 7 | Títulos |
| Elementais, duendes, ondinas | 1 e 8 | Associação; ficha |
| Obsessores, espiritismo | 8 | Ficha, só como crença da doutrina |
| Cabala hermética, cristã e judaica; planetas, tarô | 8 | Fichas; Oráculo já usa a Golden Dawn |
| Alquimia: sal, enxofre, mercúrio, nigredo, rubedo, pedra, Graal | 8 | Opus e fichas |
| Caibalion e Corpus Hermeticum | 8 | Fichas separadas |
| Poções, garrafadas, espagíria, banhos, óleos e sachês | 1, 3 e 8 | Banho e sachê como prática; Preparos; ficha da espagíria |
| Alquimia mental e das emoções | 5 e 8 | Sombras; transmutação mental |
| Magia do caos, verde, cerimonial, feitiçaria | 1 e 8 | Caminhos; fichas |
| Xamanismo indígena, vodu, medicinas da natureza | 8 | Fichas e registro |
| Runas, I Ching e outras divinações | 9 | Oráculo |
| Geometria sagrada, símbolos das tradições, números (3, 4, 333, 777), frequências de som | 8 | Símbolos, números, sons e presenças |
| Magia de anjos, selos da Goétia | 8 | Fichas |
| Divindades que a pessoa cultua | 1 e 3 | Associação do ritual; Presenças |
| Scrying | 9 | Oráculo |
| Egrégora | 8 e 10 | Ficha; em grupo |

## Pontuação

**Decidido por Matheus em 23/12/2026:**

- Ritual e prática **pagam**, feitos no módulo ou como ciclo.
- **Espiritualidade é sempre Água**, e o principal da magia é Água.
- Algumas práticas elementares podem pagar também em outro elemento.
- **Base 5**, sem limite de práticas por dia.
- **Prática elementar:** 70% Água e 30% no outro elemento.
- **Três áreas novas** e pontos para a respiração e a meditação dos Chakras.

**Como fica (o que ainda é proposta está marcado):**

| Regra | Proposta |
|---|---|
| **Valor** | Base 5 (decidido). Construído com a régua de tempo dos Ciclos, igual a um ciclo comum (confirmado em 24/12/2026) |
| **Uma vez só** | Confirmado em 24/12/2026: a mesma prática paga uma vez por dia, e repetir só soma minutos. Feita no módulo, conclui o ciclo ligado; marcada no ciclo, aparece no diário. Nunca paga nos dois |
| **Limite por dia** | Nenhum (decidido). Toda prática diferente paga |
| **Elemento comum** | 100% Água, na subárea da prática (Oração, Meditação, Ritual ou Magia) |
| **Prática elementar** | 70% Água e 30% no outro elemento (decidido) |
| **Ritual com dois outros elementos** | 60% Água e 20% para cada um dos outros dois (decidido): na base 5 dá 3, 1 e 1, sem favorecer um deles |
| **Ritual com os quatro elementos** | 40% Água e 20% para cada um dos outros (decidido) |
| **O que não paga** | Cadastrar objeto, anotar, intuição, estudar ficha, Opus, pôr intenção numa tarefa. Consagrar com um ritual paga como ritual |
| **Feitiço** | Igual a ritual (decidido em 24/12/2026, seção 15) |
| **Apagar** | Não tira pontos; só desmarcar a execução tira |
| **Prana** | Nada. Segue parado (item D.5) |

**Quando a prática é elementar: "sobre" ou "com"?** Se tirar o elemento, a prática acaba?

| Prática | Resposta | Pontos |
|---|---|---|
| Trataka | sem chama não existe: é **sobre** o Fogo | Água e Fogo |
| Saudar o Sol e Banho de sol | sem Sol não existe: é **sobre** o Fogo (Matheus, 24/12/2026). Não contam minutos (`semTempo`) e ficam na base, para mais tempo de Sol não valer mais pontos (aprovado por ele no mesmo dia) | Água e Fogo |
| Respiração como prática | sem ar não existe: é **sobre** o Ar | Água e Ar |
| Aterramento, pés na terra | é **sobre** a Terra | Água e Terra |
| Oração com vela | a oração continua sem a vela: é **com** | Água |
| Meditação, mantra | a respiração só acompanha | Água |
| Banho, defumação, sachê | a erva é **usada** na magia | Água |
| Cultivar e colher ervas | é cuidado de planta | Terra, no Jardim. Não paga aqui de novo |

O total é sempre o mesmo; a exceção só muda para onde vai uma parte. Assim ninguém ganha mais por marcar elementos.

**Por que 40/20/20/20.** A Água entra duas vezes: como um dos quatro e como a magia. E a base 5 fecha em pontos inteiros: 2 de Água e 1 de cada outro. Com 25% para cada, seria 1,25. A regra comum dos ciclos aceita até três áreas, então quatro pedem uma regra própria do Altar, como a do Ateliê.

**Onde moram os 30%.** Um ponto precisa de uma área, e a área tem um elemento só. Como Espiritualidade é Água, a parte de Fogo, Ar ou Terra cai fora dela, e o catálogo não tem área que sirva (Fogo é trabalho e arte; Ar é estudo e comunicação). Por isso, como foi feito com Terra › Técnica no Ateliê, há três áreas novas (aprovadas e criadas em 23/12/2026, com glifos provisórios), que também servem a ciclos comuns.

| Elemento | Área nova | Serve também para |
|---|---|---|
| Fogo | **Vontade** | foco, coragem, força interior |
| Ar | **Respiração** | exercícios de respirar, voz |
| Terra | **Natureza** | pés na terra, contato com o verde |

**Lutas elementais (aprovado por Matheus em 23/12/2026; divisão atual aprovada em 24/12/2026).** Toda luta mostra o selo do seu elemento, sem pontos. A tabela está no [levantamento](../01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md#17-lutas-e-os-elementos). O treino comum paga como hoje, 100% Terra. Se a pessoa marcar **"praticar com o elemento"**, o mesmo total se reparte. A Água da espiritualidade só entra se ela marcar também que **é prática espiritual**:

| Luta de | Treino comum | Com o elemento | Como prática espiritual |
|---|---|---|---|
| Fogo ou Ar | 100% Terra | 70% Terra, 30% elemento | 60% Terra, 25% elemento, 15% Água |
| Água | 100% Terra | 70% Terra, 30% Água | 70% Terra, 30% Água |
| Terra | 100% Terra | 100% Terra | 70% Terra, 30% Água |

De 23 a 24/12/2026, "com o elemento" pagava pela última coluna. O treino já feito guarda a divisão no recibo e não muda.

- **Terra vem sempre primeiro**, porque é exercício. O total não muda, e nada paga de novo no Altar.
- **A marca é da pessoa, a cada treino.** O app não liga esporte a elemento sozinho: a regra atual do Treinos proíbe a associação automática.
- **O que muda na prática:** uma intenção antes e uma nota curta depois. Sem isso, é treino comum.
- **Força e recorde** seguem só em Terra. A mudança na recompensa do Treinos está aprovada, e as áreas de Fogo e de Ar já existem.

**Chakras (decidido por Matheus em 23/12/2026):** a respiração e a meditação de lá pagam como as do Altar, desde a fase 2. Isso muda o [ADR-017](ADR-017-Modulo-Chakras.md), em que não pagavam. Feita num lugar, a mesma prática não paga de novo no outro no mesmo dia (confirmado por Matheus em 24/12/2026). O ciclo comum antigo "Prática do chakra" e a prática anotada do mesmo chakra também pagam **uma vez só** por dia (24/12/2026): feito o ciclo, vale o dele; desmarcado, volta a valer a prática. O que já foi ganho antes não muda. A leitura dos chakras, o Oráculo e o Astrolábio seguem sem pontos.

**Como foi construído (fase 2, 23/12/2026):**

- **Regra:** `src/lib/altar/pontos.ts` (`altar-v1`), fora de `calculateTaskScore`. A conclusão do dia é calculada dos registros, com id fixo, como no Ateliê e no Jardim.
- **Ciclos:** o que se repete é um ciclo `modulo_altar` por ritual ou prática, com o **nome escolhido pela pessoa**, que é avisada de que ele aparece nos Ciclos e nos avisos. O avulso paga por um ciclo só, de nome neutro ("Práticas do Altar"), fora da rotina.
- **Desfazer:** "Não fiz" tira os pontos do registro; "Apagar" tira a nota do diário e **mantém os pontos**, guardando só o necessário para a conta.
- **Só vale daqui para a frente:** o que foi anotado antes da fase 2 não paga.
- **Lutas:** `src/lib/altar/lutas.ts`. O recibo do treino guarda a divisão, e o total não muda. Num treino misto, só a parte de luta se reparte.

## Privacidade

- **Convicção religiosa é dado pessoal sensível** na LGPD (art. 5º, II). Caminho, orações, intenções, objetos e diário só a pessoa vê.
- **Santuário e recados:** texto genérico ("sua prática de hoje"), sem caminho, santo, orixá nem intenção.
- Nada disso vai a painel, estatística de uso ou IA.
- **Apagar tudo do Altar** existe desde a fase 1, e tudo entra na cópia de segurança e na exclusão da conta.
- Fotos em espaço privado da conta, como as do Jardim.

## Segurança

- Só respiração suave, sem reter nem acelerar.
- Sem dose, preparo ou indicação de medicinas; sem sugestão de duração de jejum; nada para ingerir.
- Aviso curto sobre fogo, fumaça e alergia nos modelos que os usam.
- O app nunca diz que há obsessor, maldição ou espírito. Relato que assusta recebe uma sugestão de procurar ajuda.
- Textos de tradição viva pedem o olhar de alguém que a pratique. Matheus decidiu publicar o Compêndio antes disso (24/12/2026); até lá, essas fichas dizem na tela que estão em revisão.

## Dados

Duas listas, sincronizadas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), em tabelas de nome neutro, sem "magia" nem "religião": `practice_items` guarda o que se cadastra e `practice_records`, o que acontece.

| `kind` | O que guarda | Lista | Fase |
|---|---|---|---|
| `caminho` | escolhidos e criados, com o verbo e as correspondências | itens | 1 |
| `ritual` | intenção, passos, associações, materiais e se é do livro de feitiços | itens | 1 |
| `roda` | sabás e esbás que a pessoa observa e o hemisfério | itens | 1 |
| `feito` | ritual ou prática, dia, elementos, nota, como se sentiu, retorno | registros | 1 |
| `palpite` | intuição anotada e, depois, se fez sentido | registros | 1 |
| `consagrado` | objeto, para quê, por quem, renovação, ação, peça ou baralho ligado | itens | 3 |
| `comigo` | um dia com um objeto | registros | 3 |
| `intencao` | o encargo, ciclo ou treino, e a frase | itens | 4 |
| `sigilo` | nome, frase e os traços do desenho | itens | 4 |
| `servidor` | nome, função, prazo, sigilo, se foi encerrado | itens | 4 |
| `presenca` | nome, quem é, dia, oferenda, oração, rituais | itens | 4 |
| `preparo` | receita, plantas, prazo, o que a pessoa achou | itens | 4 |
| `sombra` | nome dado pela pessoa, porta, elemento, o que se escutou, dom, gesto, notas, o dia em que foi integrada | itens | 5 |
| `opus` | fase, notas, rituais ligados | itens | 8 |
| `material` | o que a pessoa tem em casa e, se estiver no altar, o lugar | itens | seção 15 |

Modelos, práticas e fichas moram no código, não na conta. O SQL é mostrado a Matheus antes de ser aplicado.

### 60. Os opostos (pedido de Matheus em 26/12/2026)

Pedido dele: a estrela de seis pontas, os triângulos para cima e para baixo da capa do "Dogma e Ritual da Alta Magia", o caduceu, o Bafomé e o caminho do meio. Mora em `/altar?opostos=<símbolo, par ou jeito>` e não é de nenhuma porta: fica em Explorar, ao lado do som, e tem uma ponte própria, a décima.

- **Dois triângulos:** uma régua aproxima o fogo que sobe e a água que desce, até virarem uma estrela. Embaixo, quem usa a figura. O texto diz que a Estrela de Davi não é um símbolo de magia.
- **Dois lados numa figura:** caduceu, Bafomé de Lévi, os dois anciãos da capa, yin e yang, Rebis, Ardhanarishvara e Jano. Cada parte do desenho se toca. Todos trazem "Não confunda" e "Na vida real".
- **A sua balança:** seis pares do dia a dia, em cinco posições. Fora do meio, o convite é um passo para o outro lado, que pode ir para os Encargos.
- **O que fazer com dois lados:** juntar, alternar, achar a medida, sair dos dois e escolher um. Nenhum serve para tudo.

**Regras:** não paga, não mede e não guarda. As partes do Bafomé e dos anciãos vêm do texto de Lévi (tradução de Waite, 1896). O Bafomé é contado como símbolo, com a origem do nome e a diferença para o satanismo, e desenhado vestido. Ardhanarishvara é tratado como deus de religião viva. O aviso diz que violência não se equilibra, com o 180 e o 190.

Textos em `src/lib/altar/guias/opostos.ts`, tela em `src/components/altar/PaginaDosOpostos.tsx`, desenhos em `scripts/desenhos/cenas-dos-opostos.mjs` (`--opostos`), testes em `tests/altar/opostos.test.mjs`.

### 61. A energia do mundo (pedido de Matheus em 26/12/2026)

Pedido dele: anima mundi, qi, ki, prana, mana e energia cósmica, com a pergunta se o app explica essa força. Mora em `/altar?energia=<nome, pergunta, época ou parada>` e não é de nenhuma porta: fica em Explorar, ao lado do som, e tem uma ponte própria, a décima primeira.

- **Nove nomes:** qi, ki, prana, pneuma, ruach, mana, axé, alma do mundo e luz astral, numa paisagem que se toca. Cada um fica no que deu origem à palavra: vapor, tempo e ânimo, respiração, ar, vento, trovão, palavra, planetas e eletricidade. Todos trazem "Sinta agora" e um gesto que pode ir para os Encargos.
- **É tudo a mesma coisa?** Cinco perguntas acendem os nomes. Só acende o que uma fonte lida diz; apagado quer dizer "não achamos", e não "não".
- **Quem tentou medir:** Mesmer, Reichenbach, Lévi, o éter da física, Usui e Reich, com o que cada um disse e o que deu.
- **A luz que dá para seguir:** do Sol à folha, à comida, ao corpo e ao passo.

**Regras:** não paga, não guarda e não mexe no Prana do app, que é regra do jogo ([ADR-040](ADR-040-Prana.md)). A página diz que nenhum aparelho mediu qi, prana ou luz astral, sem desfazer do que a pessoa sente. Reiki, passe e reza nunca ficam no lugar de tratamento. Mana e axé são de povos e casas de hoje: vai só o começo, com a crítica a quem juntou tudo numa palavra só.

Textos em `src/lib/altar/guias/energia.ts`, tela em `src/components/altar/PaginaDaEnergia.tsx`, desenhos em `scripts/desenhos/cenas-da-energia.mjs` (`--energia`), testes em `tests/altar/energia.test.mjs`.

### 63. Adivinhação e vidência por dentro (pedido de Matheus em 26/12/2026)

- **Onde:** `/altar?videncia=<lugar ou cena>`, pela porta Magia do povo em Explorar, por O que é magia, pela ficha Psíquica e intuitiva e pelas artes do Oráculo (espelho, borra, mão, pêndulo, cartas e livro). O guia é `lib/altar/guias/videncia.ts`.
- **A sala é o índice**, com treze lugares: a água (5), o espelho (5), a bola (4), a chama e a fumaça (4), a xícara (5), a mão (5), o que se mexe sozinho (5), as cartas (5), o livro (5), os sinais (5), quem vê (6), antes de perguntar (6) e a estante, com a história e as fontes.
- **Cada cena** traz o costume, de onde vem ou o que se sabe, um exemplo de hoje, uma pergunta e três gestos.
- **Não repete o Oráculo:** tirar cartas, runas, moedas e pontos continua lá. A página conta de onde vem cada arte, como se olha e o que já se testou, e leva até ele. Runas, I Ching e geomancia têm página própria.
- **Olhar a água:** uma tigela na tela, por 1, 3 ou 5 minutos. Acaba com a pessoa olhando em volta. Quem já teve psicose é avisado para pular.
- **O que você vê?:** o app sorteia manchas numa xícara e só pergunta. Ele não diz o que é.
- **O símbolo que lê você:** quatro símbolos e um texto só. Depois da resposta, a página conta isso (teste de Forer, de 1949).
- **Outra pergunta:** seis perguntas que só esperam viram perguntas com a pessoa na frase, e um passo.
- **Nada é guardado** nos quatro. Quem quer registrar vai ao Oráculo.
- **Limites escritos:** o app não prevê, não diz quem tem dom e não joga búzios. Diz que nenhuma destas artes mostrou, em teste controlado, que adivinha. Avisa sobre vela, fumaça, cera, metal derretido, bola de vidro ao sol, tabuleiro no luto, consulta sem fim, previsão de morte e voz que manda, e aponta 188, 192 e o CAPS.
- **Desenhos próprios:** 62 (`scripts/desenhos/cenas-da-videncia.mjs`), com a opção `--videncia`, e a capa em Explorar. Nenhum mostra orixá, rosto de santo nem a letra de um texto sagrado.
- **Pontos e dados:** nada muda. Os dois rituais novos, `olhar-na-agua` e `uma-boa-pergunta`, valem como qualquer ritual. Testes em `tests/altar/videncia-por-dentro.test.mjs`.

### 64. As práticas por elemento (pedido de Matheus em 27/12/2026)

- **Onde mora:** uma troca no topo de Explorar, "Por tradição" e "Por elemento" (`?aba=explorar&por=elemento`), e uma página por elemento em `/altar?elemento=ar|fogo|agua|terra|centro`. Dados em `src/lib/altar/por-elemento.ts`, tela em `src/components/altar/PorElemento.tsx`.
- **A regra:** 1) o que está no centro do gesto (vela é Fogo, banho é Água, incenso é Ar, erva e pedra são Terra); 2) sem material, o que se faz (dizer e respirar é Ar; querer e mudar é Fogo; sentir e imaginar é Água; tocar, andar e guardar é Terra); 3) se os livros discordam, a prática fica num lugar só e o cartão avisa o outro elemento.
- **Pontos não mudam.** É só um jeito de achar. O que já era `sobre` um elemento em `praticas.ts` fica no mesmo elemento, e o teste confere.
- **Respostas às dúvidas dele:** queimar ervas e calcinar são Fogo (a fumaça da erva é Ar); plantar e cuidar é Terra; yoga nidra é Água e toca a Terra; meditar no som é Ar. Meditar em silêncio fica no centro, com o éter, e com foco muda de lugar.
- **Nada sobra:** toda prática, guia do Sopro, modelo de ritual e feitiço está num elemento só. Quem criar um novo escolhe o lugar, ou o teste falha. Passe, celebração e transe ficam fora, porque dependem de quem conduz.
- **Base:** as quatro adivinhações dos elementos estão em Tomás de Aquino e em Agrippa. Starhawk dá os quatro elementos a um saquinho de ervas com sopro, chama, água e sal. A visualização aparece no Ar em listas da bruxaria de hoje; aqui fica na Água, e o cartão avisa. A divisão exata é escolha do app.
- **Pontes:** a da proteção ganhou a Umbanda, os Exus e a bolsa de mandinga. A da energia do mundo ganhou a Wicca e a bruxaria de hoje, que levam a uma parte nova da página da Wicca, "A força que se junta" (`?wicca=forca`): juntar, dirigir e devolver. Na versão do app, a erva fica longe da chama.
- **Testes:** `tests/altar/por-elemento.test.mjs`, `tests/altar/explorar.test.mjs` e `tests/altar/wicca.test.mjs`.

### 65. Jing, qi e shen (pedido de Matheus em 27/12/2026)

- **Onde:** na página do Taoismo, logo depois dos três tesouros do Tao Te Ching, com endereço próprio: `/altar?taoismo=jing`. A ficha da alquimia interna leva direto.
- **Os três:** jing, a essência; qi, o sopro; e shen, o espírito. Cada um traz a palavra, o que é, onde fica, o que gasta, um exemplo de hoje, uma pergunta, três gestos e uma cena: a semente, o vapor do arroz e o lago que reflete a Lua.
- **A lamparina de hoje:** o óleo, a chama e a luz mudam com três respostas. A sugestão cuida do mais baixo; no empate, primeiro o óleo. É imagem do app, e o texto diz isso.
- **O caminho de volta:** os quatro passos da alquimia interna num desenho sentado. O app conta, mas não ensina a prática.
- **Não confunda:** os tesouros do capítulo 67, os lugares do corpo, a falta de prova, o sexo sem culpa e o jin do tai chi.
- **Onde as fontes discordam, o texto diz:** os lugares do corpo mudam de escola para escola, e há quem conte três passos, e não quatro.
- **Limites:** não mede saúde nem trata doença. Cansaço de semanas pede consulta, e a tristeza que pesa leva ao 188.
- **Pontos e dados:** nada muda e nada é guardado. Um gesto pode ir para os Encargos, como nas outras páginas.
- **Arquivos:** `lib/altar/guias/tesouros-do-corpo.ts`, `components/altar/TesourosDoCorpo.tsx`, três cenas em `scripts/desenhos/cenas-do-taoismo.mjs` (`--taoismo`), `tests/altar/tesouros-do-corpo.test.mjs`.

### 66. Velas, nós e talismãs por dentro (pedido de Matheus em 27/12/2026)

- **Onde:** `/altar?talismas=<lugar ou cena>`, pela porta Magia do povo em Explorar, por O que é magia e pelas fichas Simpatias, Hoodoo, Promessa e ex-voto, Mau-olhado e figa, Sigilos e Talismãs taoistas. O guia é `lib/altar/guias/talismas.ts`.
- **A oficina é o índice**, com treze lugares: as velas (6), as cores (5), o fogo com cuidado (4), os nós (6), os fios e fitas (5), os talismãs pelo mundo (6), as coisas da sorte (5), do que se faz (6), os sinais (5), a bancada (5), depois de pronto (5), funciona? (6) e o caderno, com a história e as fontes.
- **Cada cena** traz o costume, de onde vem ou como se faz, um exemplo de hoje, uma pergunta e três gestos.
- **A bancada ensina a fazer** (pergunta de Matheus: "vai ensinar a fazer talismas?"): oito fins, sete materiais, nove cores, sete sinais e uma frase. O fim já sugere o resto, a pessoa troca o que quiser e a peça desenhada muda junto. Sai uma receita: o que separar, os passos, onde ele fica e um combinado de "se eu tocar nele, então faço isto". As combinações são sugestões do app, e a página diz isso.
- **Levar ao Altar:** abre a folha Novo objeto que já existe, com nome, tipo, para quê, compromisso e frase preenchidos. Só fica guardado o que a pessoa salva ali. O gesto também pode virar encargo, sem o assunto da página.
- **O talismã é um lembrete.** A página conta o estudo da bola da sorte, de 2010, e a repetição maior de 2014, que não achou o efeito; e o que se mediu dos planos de "se, então".
- **Limites escritos:** não protege de acidente, doença ou violência, não traz sorte garantida e não muda a vontade de outra pessoa. Avisa sobre vela sem ninguém por perto, oxigênio, chumbo, cordão em bebê, símbolo que é de outro povo, medo de ficar sem e quem vende medo, e aponta 193, 180, 190, 192, 188 e o CAPS.
- **Desenhos próprios:** 66 (`scripts/desenhos/cenas-dos-talismas.mjs`), com a opção `--talismas`, e a capa em Explorar. Nenhum mostra orixá, rosto de santo nem a letra de um texto sagrado.
- **Os opostos** (seção 60) passam a citar os dois pilares da Cabala, Misericórdia e Severidade, com o do meio que equilibra, e levam à Árvore da Vida, porque Matheus reparou que eram o mesmo assunto.
- **Pontos e dados:** nada muda. Os dois rituais novos, `fazer-um-talisma` e `uma-vela-com-hora`, valem como qualquer ritual, e a peça vale como qualquer objeto. Testes em `tests/altar/talismas-por-dentro.test.mjs`.

### 67. A Daath, fora da conta (pedido de Matheus em 27/12/2026)

- **Onde:** na ficha da Árvore da Vida. No desenho, o círculo pontilhado ganha o nome e, ao toque, leva ao canto dela, mais abaixo na página. Tela em `components/altar/CantoDaDaath.tsx`, textos em `TEXTOS_DA_DAATH`, no guia `cabala.ts`.
- **Ela não é uma das dez.** Matheus pediu que ficasse claro: não entra na lista, na conta, no "olhar hoje" nem nas situações, e no desenho não tem número, planeta nem cor.
- **O canto conta** por que ela não soma, o que é na cabala judaica e o que é na magia ocidental, com as fontes na tela.
- **Na vida real:** "Do saber ao viver" mostra um assunto em três passos (eu sei, eu entendo, eu vivo) e leva um gesto aos Encargos, sem o assunto da página. É leitura do app, e a tela diz.
- **Pontos e dados:** nada muda. Teste em `tests/altar/lugares.test.mjs`.

### 68. As poções (pedido de Matheus em 27/12/2026)

- **Onde mora:** `/altar?pocoes=…`, dentro da porta "Magia do povo". Textos em `src/lib/altar/guias/pocoes.ts`, tela em `src/components/altar/PaginaDasPocoes.tsx`, desenhos em `public/compendio/pocoes/cenas` (programa `desenhar-cenas.mjs --pocoes`).
- **A estante:** oito lugares que se tocam. Seis prateleiras com três histórias cada (as que curavam, as que dão saber, as que não deixam morrer, as que mandam no outro, as que matam e as que ficam só por fora), o caldeirão e o livro.
- **Limite:** a página conta história. Não ensina nada para beber, não dá dose e não promete cura. Os nomes das plantas perigosas do unguento de voar ficam de fora. Filtro de amor aparece só com a história e o consentimento.
- **Antes de beber:** cinco perguntas para quem ganhou uma garrafada. Marcar tudo não vira aprovação. O Disque-Intoxicação (0800 722 6001) e o 192 ficam à vista.
- **A poção de hoje:** três medidas (base, o que falta, um toque) mudam a cor do caldeirão e viram três gestos comuns, que podem ir para os Encargos. São 54 misturas. Nada fica guardado.
- **Sem pontos.** Ler, marcar e misturar não pagam nada.
- **Ligações:** ponte nova "A bebida que muda", com oito das nove portas; fichas de curandeirismo e banho de ervas; o acervo "Poções, garrafadas e banhos"; os Preparos do Altar. Na ponte, o Santo Daime e a ceia cristã entram como sacramento, e não como poção.
- **Testes:** `tests/altar/pocoes.test.mjs` e `tests/altar/explorar.test.mjs`.

### 69. O céu dos povos daqui (pedido de Matheus em 27/12/2026)

- **Onde:** `/altar?ceu=<figura, estação da cruz, história, passo do rio ou povo>`, pela porta dos povos indígenas em Explorar e pela ponte do céu. É a primeira das páginas dos povos do Brasil; depois vêm Guarani, Yanomami e Encantados, Toré e Jurema. O guia é `lib/altar/guias/ceu.ts`.
- **O céu que gira:** o céu das oito da noite, visto de quem deita no chão, com 222 estrelas em seus lugares de verdade, a Via Láctea e as manchas escuras. A pessoa muda a época do ano e escolhe entre o sul e o norte, ou toca numa figura e o céu gira até ela. "Chegar perto" aumenta a figura. As contas ficam em `ceu-estrelas.ts`, sem internet nem localização.
- **Quatro figuras** do céu tupi-guarani: o Homem Velho, o Veado, a Ema e a Anta do Norte, uma para cada estação. Cada uma traz o nome em guarani, as estrelas numeradas, o que avisa no sul e no norte, a história, quem contou e como achar.
- **Mais quatro partes:** o Cruzeiro do Sul como ponteiro das estações; quatro histórias (o Caminho da Anta, a Onça, a mulher da Lua e o enxame); o ano do povo Desana, em dez passos de chuva, peixe, inseto e roça; e um pouco dos Kaingang, Tukano, Guarani e Tupinambá.
- **Respeito:** cada coisa diz de que povo é e quem contou, com autores indígenas citados pelo nome. O céu dos espíritos, que é dos pajés, fica de fora, e a página diz isso. Não ensina rito, canto de cura nem medicina.
- **O que é escolha nossa:** o contorno das figuras é desenho do app, feito em cima das estrelas que as fontes citam, e elas nem sempre concordam. As fontes estão no fim da página.
- **Desenhos próprios:** quatro cenas e a capa (`scripts/desenhos/cenas-do-ceu.mjs`, com a opção `--ceu`), e as figuras em `ceu-figuras.ts`.
- **Pontos e dados:** nada muda e nada fica guardado. Testes em `tests/altar/ceu.test.mjs`, que conferem cada estrela com o motor de astronomia do app.

### 70. A roda do samsara (pergunta de Matheus em 27/12/2026)

- **Onde mora:** `/altar?budismo=roda`, a nona sala do Budismo, numa pintura pendurada no jardim. Cada cena tem endereço próprio (`?budismo=elo-sede`). Textos e contas em `src/lib/altar/guias/samsara.ts`, tela em `src/components/altar/RodaDoSamsara.tsx`, desenhos em `scripts/desenhos/cenas-do-samsara.mjs` (`--samsara`).
- **Por que no Budismo:** o samsara é da Índia antiga e está também no hinduísmo, no jainismo e no siquismo; a roda pintada (Bhavachakra) é budista. A sala diz isso, conta o que muda em cada religião e liga com o Hinduísmo.
- **A pintura é o índice:** toca-se em qualquer ponto dela, e a cena que está debaixo do dedo abre. São cinco partes e vinte e cinco cenas: os três venenos, as duas metades, os seis mundos, os doze elos e o que fica fora (Yama e a lua). A parte aberta fica acesa. Cada casa da pintura é a própria cena, em miniatura.
- **Na vida real:** exemplo de hoje, pergunta e três gestos em cada cena. Nos mundos, "Em qual mundo você está hoje?". Nos elos, "Onde a corrente se quebra": quatro hábitos comuns em cinco elos, com a pausa depois da sensação. Os gestos levam aos Encargos sem palavra de crença.
- **O que é leitura moderna:** os seis mundos como estados da mente. A tela diz, e lembra que para muitos budistas são lugares de verdade.
- **Limites:** carma não serve para culpar quem sofre; Yama não é o diabo; os infernos levam ao 188 e ao 192, e os fantasmas famintos, ao CAPS e à página de Vícios. O Buda não aparece: fica o assento vazio, como no resto da página.
- **Sem pontos,** e nada fica guardado. Testes em `tests/altar/budismo.test.mjs`.

### 71. Guarani (pedido de Matheus em 27/12/2026)

- **Onde:** `/altar?guarani=<passo da noite, morada, palavra, passo do ano, história ou povo>`, pela porta dos povos indígenas em Explorar, pela ficha dos Guarani, pela página do céu e pela ponte do som. É a segunda das páginas dos povos do Brasil. O guia é `lib/altar/guias/guarani.ts`.
- **Oito partes que se tocam:** a noite que se acende em seis passos; as quatro moradas de onde vêm os espíritos; o nhe'ẽ, a sombra e o que fica por onde se passa, com a chegada do nome; o ano em dois tempos, com o passo de hoje e três milhos; quatro histórias; os bichinhos de madeira; a aldeia em camadas, que se tiram para ver o que vai embora; e os três povos, com as reservas e as retomadas.
- **Quem conta:** autores guaranis, citados pelo nome (Geraldo e Wanderley Moreira, Sandra Benites, Timóteo Verá Tupã Popygua, Ronaldo Barbosa, Maria Cecília Barbosa, Samuel de Souza, Adelino Gonçalves). Os números dos povos são do Instituto Socioambiental, de 2008.
- **"Palavra-alma" não:** Sandra Benites diz que essa tradução, comum nos livros, é um engano. A página usa espírito-nome. A ficha do Compêndio perdeu a história de Tupã com a deusa Arasy, que não vinha desses autores.
- **Respeito:** cantos, rezas, cachimbo e o que se faz na casa de reza ficam de fora, e a página diz isso. O nome não se escolhe numa lista: não há sorteio nem teste de nome.
- **Desenhos próprios:** dezenove cenas e a capa (`scripts/desenhos/cenas-guaranis.mjs`, com a opção `--guarani`).
- **Pontos e dados:** nada muda e nada fica guardado. Testes em `tests/altar/guarani.test.mjs`.

### 72. Yanomami (pedido de Matheus em 27/12/2026)

- **Onde:** `/altar?yanomami=<passo do céu, parte do corpo, xapiri, história, círculo ou olhar>`, e também `roca`, `cesto` e `luta`. Chega-se pela porta dos povos indígenas em Explorar e pela página dos sonhos. É a terceira das páginas dos povos do Brasil. O guia é `lib/altar/guias/yanomami.ts`.
- **Nove partes:** o céu que adoece e sara em cinco passos; a terra como um corpo que se toca; a roça que nasce planta por planta, chamada pelo nome; os xapiri; quatro histórias; a floresta vista de cima, em círculos; o fio preto dos cestos; o que Davi Kopenawa vê em nós; e a linha do tempo da terra e da luta.
- **Quem conta:** Davi Kopenawa, em falas publicadas com o nome dele, com Joseca Yanomami e as mulheres da associação Kumirãyõma. Bruce Albert entra nos círculos da floresta e no massacre de Haximu. Os números são da Sesai (2023) e da Casa de Governo (janeiro de 2026).
- **Respeito:** os cantos, o estudo dos xamãs e o que eles usam ficam de fora, e a página diz isso. A parte dos xapiri não tem "Usar na minha vida", de propósito: um teste confere. Os desenhos são nossos e não copiam os de Joseca Yanomami.
- **Desenhos próprios:** vinte e duas cenas e a capa (`scripts/desenhos/cenas-yanomamis.mjs`, com a opção `--yanomami`).
- **Pontos e dados:** nada muda e nada fica guardado. Testes em `tests/altar/yanomami.test.mjs`.

## Fases

Reorganizadas em 23/12/2026, a pedido de Matheus. Os pontos saíram da fase 1 para o módulo poder ser construído enquanto os valores não são aprovados, e as Sombras ganharam fase própria.

| Fase | Entrega | Depende de |
|---|---|---|
| **1. Altar** | caminhos, criador de rituais, treze modelos, roda do ano (sabás e esbás), práticas, intuição, diário, cartão no Santuário, sincronização. **Sem pontos** | sim do SQL |
| **2. Pontos, ciclos e lutas** (construída em 23/12/2026) | o que paga e quanto, ritual e prática como ciclo, exceções elementares, respiração dos Chakras; no Treinos, selo do elemento, "praticar com o elemento" e as cinco lutas novas. As repetições contadas saíram na fase 4, e o passo ligado a um ciclo, em 24/12/2026 | fase 1; duas confirmações de Matheus |
| **3. Consagrados** (construída em 23/12/2026) | fichas, tipos, poderes, ligação com Espelho e Oráculo, renovação | fase 1 |
| **4. Camada** (construída em 24/12/2026) | intenção, projeção, casa, ervas, sigilo digital, servidor, aviso da Botica; das seções 12 e 14, Presenças, Preparos, repetições e sino | fase 1 |
| **5. Sombras** (construída em 24/12/2026) | os quatro passos, as portas de entrada, o ritual de integração | fase 1 |
| **6. Corpos** | quatro corpos, outros sistemas, aura e manchas, éter, marca das sombras no mago | [ADR-032](ADR-032-Corpos.md): base e aura construídas em 24/12/2026; falta o visual (Fábio) |
| **7. Momento e afinidade** (construída em 24/12/2026) | dias e horas, tendência pelo mapa, títulos | fase 1 |
| **8. Compêndio** (Opus construída em 24/12/2026) | fichas de todas as tradições, temas, Opus | levantamento conferido |
| **9. Outros oráculos** (construída em 24/12/2026) | runas, I Ching e demais | Oráculo |
| **10. Em grupo** (construída em 24/12/2026) | círculos, encontros, presenças e egrégora | [ADR-038](ADR-038-Circulos-do-Altar.md) |

## Decisões em aberto (Matheus)

1. **Nome: decidido, Altar** (23/12/2026). "O altar do dia", no Santuário, já aparece como **"A mesa do dia"**. Nomes que ficaram de fora:

   | Nome | A favor | Contra |
   |---|---|---|
   | Círculo | círculo mágico e círculo de oração | genérico; o Laços já tem círculos |
   | Ara | "altar" em latim, curto | precisa de explicação |
   | Templo | qualquer religião | grande e formal; perto de Santuário |
   | Nemeton | bosque sagrado celta, bonito | de uma tradição só |
   | Atanor | o forno do alquimista | de uma tradição só; perto de Caldeirão |
   | Rito | curto e direto | seco; confunde com Ritual |

   Outros títulos para o Santuário: "Os elementos do dia", "A roda do dia", "O chamado do dia". Já em uso no app: Santuário, Grimório, Oráculo, Caldeirão, Relíquias, Arcano (Cassino).
2. **Pontos (fase 2): decidido** (24/12/2026). A mesma prática paga uma vez por dia, a régua de tempo é a dos Ciclos, e a sessão de Sombra e o ritual de integração pagam cada um a sua prática.
3. **Aura: decidido** (24/12/2026). A cor da Maré passa, a mancha leve vem só do que se largou e vício só com a marca da pessoa.
4. **Nome da obra alquímica: decidido, Magnum Opus** (23/12/2026).
5. **Quem revisa** as fichas das tradições vivas.
6. **Símbolos, números, sons e presenças:** a seção 12 inteira, em especial Presenças na fase 3 e a Goétia só como ficha.
7. **Preparos e transmutação mental:** a seção 14.
8. **Respostas de Matheus em 24/12/2026 ao que foi construído por lógica:**
   - **Mantidos:** a Coragem traz primeiro o encargo vencido; renovação de objeto em 1, 3, 6 ou 12 meses; "Você pratica mais" a partir de cinco registros.
   - **Lutas: decidido e construído.** "Com o elemento" e "como prática espiritual" são marcas separadas, com a divisão da seção Pontuação.
   - **Intenção ao criar e ao editar: decidido e construído.** Campo opcional nos formulários de encargo, ciclo e treino, só para quem já usa o Altar. Vale também nos ciclos que vêm de módulos, menos nos do próprio Altar, que já têm a sua. Não muda pontos.
   - **Localização: decidido e construído.** Ao entrar no app, ele pede a localização uma vez e usa a cidade mais próxima para tudo o que depende do céu: Sol, Lua, estações, hora planetária e luz das cenas. Quem preferir procura a cidade, na entrada ou nas preferências, e a escolha à mão não é trocada sozinha. Guarda só a cidade, no aparelho; a posição exata não é guardada nem enviada. Sem resposta, vale o Recife, como antes. Código em `src/lib/temporal/localizacao.ts` e `sanctuary-city.ts`.
   - **Símbolo como marca: decidido e construído.** Ritual e objeto podem levar um de quatorze símbolos ou um sigilo da pessoa, que aparece como selo no cartão.
   - **Desenho do sigilo: decidido e construído.** O quadro tem linha livre alisada, reta, curva e círculo, pontos de guia que puxam o traço e repetição em volta do centro. Código em `src/lib/altar/desenho.ts`.
   - **Gesto da Sombra:** o app sugere gestos pela origem da sombra (o elemento, e se é falta, excesso ou luz). Os textos ficam como estão, por decisão de Matheus. O encargo do gesto nasce no elemento da sombra.
   - **Runas invertidas: decidido e construído.** A leitura invertida é moderna, dos anos 1970, no estilo do tarô ([Runic magic](https://en.wikipedia.org/wiki/Runic_magic)). Virou opção, desligada por padrão; a escolha fica no aparelho.
   - **Pedras e ervas (pedido de Matheus, 24/12/2026):** duas listas próprias no Compêndio (`?compendio=pedras` e `ervas`), das seções 21 e 22 do levantamento. Cada item diz o que a tradição conta, o cuidado e a fonte; nas ervas, o aviso para bichos vem da lista de tóxicas do Jardim. Sem dose, chá nem promessa, e sem pontos. **Desenhos (pedido de Matheus, 24/12/2026):** cada item tem o seu, em `public/compendio/`, feito pelos programas de `scripts/desenhos` (rodar de novo só se a lista mudar); a lista vira vitrine de três por linha, e o item aberto ocupa a linha inteira. Falta o olhar de Fábio.
   - **Fichas longas (pedido de Matheus, 24/12/2026):** cada uma das 217 tradições tem "História" e "No que acredita", além das práticas. Os textos ficam em `src/lib/altar/fichas/<grupo>.ts`, com as nossas palavras, a partir das fontes da ficha. O teste acusa tradição sem ficha longa. Ficam em rascunho até a revisão dele.
   - **O Sol (ideia de Matheus, 24/12/2026):** tema no Compêndio e práticas "Saudar o Sol" e "Banho de sol" (70/30, Água e Fogo), com aviso de nunca olhar direto para o Sol. **Aprovado por Matheus em 24/12/2026:** as duas não pedem minutos (`semTempo`) e ficam na base, para mais tempo de Sol não valer mais pontos. Como cuidado do corpo, é a "Luz da manhã", na Enfermaria ([ADR-020](ADR-020-Modulo-Enfermaria.md)).
   - **Tradições por dentro (pedido de Matheus, 24/12/2026):** o Hermetismo não se resume a um livro. A página dele traz a vida real primeiro (a lei e a esfera do dia, e "O que você está vivendo?"), depois as ideias, as vertentes por época e quem bebeu dele. As vertentes (`src/lib/altar/vertentes.ts`) saem da lista sem busca, mas guardam id, ficha e a chance de serem escolhidas sozinhas. As sete leis, no Caibalion, e as sete esferas, no Corpus, passam de lado como os chakras (`src/lib/altar/guias/hermetismo.ts`). "Usar na minha vida" leva um gesto para os Encargos, só com o texto do gesto, ou abre um modelo de ritual ("Uma ideia no dia"; na Polaridade, o da transmutação). Pontos pelas regras de sempre. O tema das sete leis saiu dos Temas, e o endereço antigo abre o Caibalion. É o modelo para outras tradições com vertentes. Testes em `tests/altar/guias.test.mjs`.
   - **A Árvore da Vida (pedido de Matheus, 24/12/2026):** mora na Cabala hermética (`src/lib/altar/guias/cabala.ts`), no mesmo formato, e o desenho é o índice. A ordem das telas sobe de Malkuth a Kether, porque o uso na vida começa pelo concreto; a descida é o modelo de ritual "Levar uma ideia até o chão". Planetas, cores, letras e cartas são os da Golden Dawn. As três cabalas **não** viraram vertentes: a judaica pertence a uma religião viva, então a página mostra a origem e leva à ficha de cada uma. O índice dos guias é `src/lib/altar/guias/index.ts`.
   - **Textos em rascunho:** Sombras (menos os gestos), fases da Magnum Opus, tendências, títulos, artes e todo o Compêndio.

## Fora do escopo

- Ensinar rito fechado, feitura, oferenda ou evocação de espíritos.
- Venda de objetos, consultas ou cursos.
- IA que interpreta ou aconselha: IA é funcionalidade futura em todo o app.
- Previsão, diagnóstico espiritual ou nota de "nível espiritual".
