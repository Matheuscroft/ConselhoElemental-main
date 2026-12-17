---
title: "ADR-012: Módulo Idiomas"
date: "2026-12-10"
status: "Aceito — desenho, nome e pontuação da sessão aprovados por Matheus em 10/12/2026; fase 1 feita no mesmo dia (SQL aplicado com o sim dele)"
---

# ADR-012: Módulo Idiomas

## Contexto

Matheus quer um módulo para acompanhar o estudo de idiomas: guardar os idiomas que a pessoa estuda e o nível em cada um, registrar sessões de estudo e, principalmente, **listar os conteúdos do idioma** (past perfect, condicionais, vocabulário de viagem) para ela indicar o que domina e o que vai estudar. Fica em Comunicação, sem tratar de oratória por enquanto.

A subárea já existe: **Comunicação › Idiomas** (`sub-comunicacao-idiomas`, Ar). A estrutura da Leitura ([ADR-006](ADR-006-Modulo-Leitura.md)) serve de modelo: lá há o livro da vez, aqui o idioma da vez.

## Decisões de Matheus (10/12/2026)

1. Subárea **Idiomas**, dentro de Comunicação. Oratória fica fora por enquanto.
2. O centro do módulo é o **mapa do idioma**: a lista dos conteúdos, em que a pessoa indica o que domina e o que vai estudar.
3. **Começar só com inglês** é aceito. O mínimo desejado é também **espanhol, alemão, italiano, francês, japonês, chinês e coreano**.
4. **Pontuação da sessão**: como a Leitura, base 5 e régua de tempo dos Ciclos, em Ar. **Marcar "domino" não paga nada.**
5. O módulo se chama **Idiomas** (rota `/idiomas`).
6. A **revisão do mapa de inglês fica para depois** e não segura a fase 1: a tela mostra o mapa como "em revisão".

O desenho abaixo foi aceito por ele no mesmo dia. O que ainda depende dele está em "Em aberto".

## Desenho

### O que o app não faz

- **Não dá aula.** O mapa diz o que existe para aprender; lição, áudio e exercício ficam com o curso, o livro ou o aplicativo que a pessoa usa.
- **Não se conecta ao Duolingo.** Não encontramos API oficial; as ferramentas que existem não são oficiais, várias pedem a senha ou o token da pessoa, e os termos do Duolingo proíbem robôs e raspagem para obter conteúdo do serviço (conferido em 10/12/2026). XP e ofensiva também medem uso, não conhecimento. O Duolingo entra como **fonte de estudo** da sessão.
- **Não aplica teste de nível próprio.**

### O mapa do idioma

Cada tópico tem trilha, nível, nome, resumo curto em português e exemplo.

| Trilha | O que tem | Idiomas |
|---|---|---|
| Gramática | Tempos verbais, condicionais, artigos, casos, partículas | Todos |
| Vocabulário | Temas, expressões, combinações | Todos |
| Pronúncia | Sons, ritmo, entonação, pensados para quem fala português do Brasil | Todos |
| Situações | Pedir comida, entrevista, e-mail formal | Todos |
| Escrita | Kana e kanji; hangul; pinyin, tons e caracteres | Japonês, coreano, chinês |

**Estados de um tópico:** não vi, estudando, domino, revisar. A pessoa pode marcar um nível inteiro de uma vez ("domino todo o A1") e corrigir as exceções. Tópico dominado há 30 dias ou mais volta com a pergunta "continua firme?" (Firme, Revisar ou Depois), sem mudar de estado sozinho.

**O mapa é da pessoa:** ela acrescenta, esconde e reordena tópicos. Num idioma sem mapa pronto, monta o próprio (por exemplo, pelo índice do livro que usa).

**Onde fica:** arquivo estático do app, um por idioma, em `src/lib/idiomas/` (formato em `mapa.ts`). Não vai para o servidor. O `id` de um tópico nunca muda nem leva o nível, porque é o que o progresso guarda: a revisão pode trocar o nível ou o texto sem perder o que a pessoa marcou.

**Situação:** um mapa nasce `rascunho` e a tela mostra "em revisão" até alguém que domina o idioma conferir.

### Escalas de nível

| Idioma | Escala do mapa | Observação |
|---|---|---|
| Inglês, espanhol, italiano, francês, alemão | A1 a C2 (CEFR) | O CEFR descreve o que a pessoa consegue fazer; não diz em que nível cai cada regra. O nível dos tópicos é aproximado. |
| Japonês | JLPT, N5 a N1 | A organização da prova não publica lista oficial de kanji, vocabulário e gramática. O mapa será montado por material de curso. |
| Coreano | TOPIK, 1 a 6 | A conferir ao montar o mapa. |
| Chinês | HSK novo, 1 a 6 e 7–9 | O programa novo saiu em novembro de 2025. As fontes divergem sobre a data da primeira prova mundial nesse formato (a mais citada é 13/12/2026). Conferir no site oficial ao montar o mapa. |

**Kanji e caracteres** não viram um tópico cada: entram como contador ou em blocos por nível.

### Nível da pessoa

Três coisas separadas, nunca somadas num número só:

1. **Mapa:** quantos tópicos de cada nível ela domina ("B1: 12 de 26 em gramática").
2. **Habilidades:** uma checklist curta de "consigo fazer…" para ouvir, ler, conversar, falar e escrever, de A1 a C2 em todos os idiomas. Serve para conferir o mapa: dá para conhecer a regra do past perfect e ainda travar ao usá-la. Refazer a cada 2 ou 3 meses, por sugestão discreta. Base: grade de autoavaliação do Conselho da Europa, que tem tradução oficial em português; o site pede a tradução oficial e a citação dos direitos. **Conferido em 15/12/2026:** a página da grade diz que se devem usar as traduções oficiais e citar o direito autoral, mas não diz que o texto pode ser embutido num aplicativo, e os termos de uso do site não puderam ser lidos (o site recusa leitura automática). **Decisão:** não copiar a grade; as frases da autoavaliação guiada são próprias, na ideia dos níveis A1 a C2, em `autoavaliacao.ts`, com o link da grade oficial na tela. Usar o texto oficial só com permissão por escrito do Conselho da Europa. A autoavaliação guiada vale para os idiomas de escala CEFR (a aba Habilidades traz "Me ajudar a avaliar" em cada habilidade; a sugestão é o último nível com duas de três frases marcadas, sem pular nenhum, e só vale se a pessoa aceitar). Japonês, coreano e chinês têm desde 16/12/2026 frases próprias nas escalas deles (JLPT, TOPIK e HSK, em `autoavaliacao-japones.ts`, `-coreano.ts` e `-chines.ts`), que também falam da escrita; a tela diz que são uma proposta do app, e não a descrição oficial da prova, e no japonês que o JLPT só mede leitura e escuta.
3. **Provas e certificados:** nome, data e nota, informados pela pessoa (fase 3).
4. **Nivelamento** (inglês, espanhol, italiano, francês, alemão, japonês e chinês, 15/12/2026; coreano, 16/12/2026): um teste de múltipla escolha, de gramática e vocabulário, que estima o nível na escala do idioma (A1 a C2, N5 a N1, HSK 1 a 7–9, TOPIK 1 a 6). Nos idiomas de escrita própria entra também a leitura dos caracteres. É uma estimativa e não um certificado: ouvir e falar não entram, e escrever só como leitura. Não dá pontos, e marcar "domino" a partir dele também não paga.
   - **Perguntas:** 72 por idioma (12 por nível), cada uma ligada a um tópico do mapa, em `nivelamento-ingles.ts`, `nivelamento-espanhol.ts`, `nivelamento-italiano.ts`, `nivelamento-frances.ts`, `nivelamento-alemao.ts` e `nivelamento-japones.ts` (60 perguntas), `nivelamento-chines.ts` (84 perguntas) e `nivelamento-coreano.ts` (72 perguntas; como o mapa do coreano é o menos firme, as perguntas acompanham se um tópico mudar de nível), 12 por nível, montadas por `nivelamento-banco.ts`. Rascunho, sem revisão de quem domina o idioma; a tela avisa. Onde o mapa tem poucos tópicos de gramática e vocabulário (C1 e C2), alguns se repetem. O teste sorteia 6 por nível.
   - **Regra:** começa no A1 e sobe um bloco por vez. O bloco passa com 4 acertos e o teste para com 3 erros no mesmo bloco; "não sei" conta como erro. O nível estimado é o último bloco aprovado.
   - **Resultado:** nível, acertos por bloco e as perguntas erradas com a explicação. Oferece, sem marcar nada sozinho, os tópicos de gramática e vocabulário dos níveis abaixo como "domino" e os errados como "estudando".
   - **Dados:** dentro do registro do idioma (`nivelamentoEmCurso` e `nivelamentos`, os últimos 20), sem migração. O sorteio vai num texto só e não numa lista, porque a junção entre aparelhos trata listas como conjuntos. Guarda só o resumo dos testes feitos.

### Sessão de estudo

- Um ciclo do **idioma da vez** (`sourceModule: 'modulo_idiomas'`, `sourceRefId` com o id do idioma), com o idioma trocável no cartão, como o livro na Leitura. O ciclo é um só e pode ter um idioma ou vários em sequência (`ciclo` em cada idioma é a posição): depois de cada sessão a vez passa ao próximo, sem meta e sem trava, e a pessoa escolhe outro no dia se quiser (Matheus, 11/12/2026). Pelo Executar, com cronômetro, ou pelo checkbox, com o tempo previsto.
- Ao fechar, a pessoa informa, tudo opcional: **tópico** do mapa, **habilidades** praticadas e **fonte** (Duolingo, aula, livro, série, conversa, outra). Pode mudar o estado do tópico ali mesmo.
- Nada disso muda os pontos da sessão.

### Tela (`/idiomas`)

- Idiomas em cartões com bandeira e saudação, com o da vez em destaque: horas da semana, nível desejado e tópicos em estudo.
- Cada idioma tem página própria (`/idiomas/:idiomaId`, pedido de Matheus em 11/12/2026).
- Dentro do idioma: o mapa por nível, com filtro por trilha e por estado; "estudar agora" no tópico; habilidades; sessões recentes.
- Aviso quando o estudo não bate com o foco ("sua meta é conversar, mas 90% do tempo foi leitura"), sem cobrança. O foco é o campo "Quero praticar mais" do idioma (habilidades); o aviso olha os últimos 28 dias e só fala com 5 sessões que informaram a habilidade, quando menos de um quarto tocou o foco.
- Cartão no Santuário e cartão nos Ciclos.
- Interface nova (Fábio, 17/12/2026): o idioma é uma torre, cada nível um andar e cada tópico uma janela. O próximo tópico sugerido é o que está em estudo há mais tempo, depois o que pede revisão, depois o primeiro que ainda não viu (`lib/idiomas/torre.ts`); o escolhido fica só no aparelho, para sugerir na hora de contar o que estudou. A sessão continua se concluindo e pagando nos Ciclos.

### Dados

- Tabela por registro no esquema `progress_sync` para os idiomas da pessoa (motivo, nível desejado) e o progresso dos tópicos. Decidido na fase 1: tabela `languages`, uma linha por idioma, com as marcas e os tópicos próprios dentro dela.
- Tópico, habilidades e fonte da sessão ficam na conclusão do ciclo, como a página e o foco da Leitura.
- **O SQL é mostrado a Matheus antes de ser aplicado.**

## Pontuação

Aprovado por Matheus em 10/12/2026:

- **Sessão de estudo:** base 5 e régua de tempo dos Ciclos, em Ar (Comunicação › Idiomas). Tópico, habilidades e fonte não mudam os pontos.
- **Marcar "domino" não paga.** Quem marca é a própria pessoa; pagar premiaria marcar caixinhas.

Confirmado por Matheus em 10/12/2026: o ciclo de Idiomas **entra na Harmonia do dia, e Faísca e marcos de consistência valem**, como na Leitura.

Aprovado por Matheus em 15/12/2026: **livro lido em outro idioma** paga um pagamento só, pela Leitura, com Idiomas (Comunicação › Idiomas) como área secundária, 70/30. Vale ao ligar o livro ao idioma (com a caixa marcada, que é o padrão); desligar ou remover o idioma devolve a área sugerida pelo gênero, a menos que outro idioma ainda use o livro. Sessões já feitas não mudam.

Sugerido, ainda sem aprovação explícita (não implementar antes do "sim" dele):

| Pergunta | Sugestão |
|---|---|
| Há bônus à parte, por horas praticadas ou prova comprovada? | Nenhum por enquanto. |

A linha de Idiomas está na seção 1.1 do [capítulo 02](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md).

## Fases

0. **Mapa do inglês.** Rascunho de 10/12/2026 em `src/lib/idiomas/mapa-ingles.ts`: 189 tópicos (111 de gramática, 37 de vocabulário, 17 de pronúncia, 24 de situações). A revisão fica para depois (decisão 6). Ainda não aparece em nenhuma tela.
1. **Base, só com inglês:** cadastro do idioma, mapa com estados, ciclo, sessão com tópico, habilidade e fonte, tela, cartões, dados no servidor, testes. Idioma sem mapa pronto já pode ser criado com tópicos próprios.
2. **Outros mapas:** espanhol, italiano e francês (parecidos entre si e com o português); alemão; japonês, coreano e chinês, com a trilha de escrita.
3. **Conveniência** (publicada em 11/12/2026): nível por habilidade, provas e certificados, palavras e frases da pessoa com revisão espaçada (caixas de 1, 3, 7, 14, 30 e 60 dias; esquecer volta amanhã), livros da Biblioteca ligados ao idioma e exportação em JSON e CSV. Tudo dentro do registro do idioma, sem pontos. O pagamento 70/30 de livro lido em outro idioma foi aprovado e publicado em 15/12/2026.
4. **Nivelamento** (inglês, espanhol, italiano, francês, alemão, japonês e chinês, publicado em 15/12/2026; coreano, em 16/12/2026): ver "Nível da pessoa", item 4. Os oito idiomas do mapa têm perguntas.

## Como o rascunho do inglês foi feito

- **Gramática, A1 a B2:** comparada com o [programa da Universidade de Palermo](https://www.unipa.it/strutture/cla/.content/documenti/20230308-ENGLISH-SYLLABUS.pdf), feito sobre o English Profile.
- **Gramática, A1 a C1:** comparada com as listas do [LearnEnglish, do British Council](https://learnenglish.britishcouncil.org/free-resources/grammar).
- **Sem comparação com fonte:** todo o C2, o vocabulário, a pronúncia e as situações.
- Só nomes de tópicos foram comparados. Resumos e exemplos são do app.
- Tópicos em que as fontes puxam para outro nível têm o campo `conferir`, que é por onde a revisão deve começar.

## Como os rascunhos de espanhol, italiano e francês foram feitos

Feitos em 10/12/2026, com as mesmas regras do inglês (`mapa-espanhol.ts`, `mapa-italiano.ts`, `mapa-frances.ts`): 123, 124 e 126 tópicos.

- **Espanhol:** tempos verbais, pronomes e tipos de oração comparados com os títulos do [inventário de gramática do Plano Curricular do Instituto Cervantes](https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/02_gramatica_inventario_a1-a2.htm), A1 a C2.
- **Italiano:** gramática de A1 a B2 comparada com o [sílabo da Universidade de Gênova](https://unige.it/sites/unige.it/files/documents/sillabo_300920.pdf).
- **Francês:** gramática de A1 a B2 comparada com um [resumo da digiSchool](https://www.digischool.fr/articles/fle/grammaire-delf-a1-a2-b1-b2/) do inventário CIEP/Eaquals, não com o inventário em si. É a comparação mais fraca das três.
- **Sem comparação com fonte:** o resto da gramática, o vocabulário, a pronúncia e as situações.

## Como os rascunhos de alemão, japonês, coreano e chinês foram feitos

Feitos em 10/12/2026, com as mesmas regras (`mapa-alemao.ts`, `mapa-japones.ts`, `mapa-coreano.ts`, `mapa-chines.ts`). Japonês, coreano e chinês têm a trilha de escrita e, nos primeiros níveis, exemplo com a leitura em letras latinas (coreano e japonês) ou pinyin (chinês). O chinês usa caracteres simplificados.

- **Alemão:** gramática de A1 a C1 comparada com os [temas por curso do Centro de Línguas da Universidade de Viena](https://sprachenzentrum.univie.ac.at/index.php?L=1&id=544).
- **Japonês:** gramática de N5 a N2 comparada com o [guia do JLPT no Wikibooks](https://en.wikibooks.org/wiki/JLPT_Guide/JLPT_N5_Grammar), colaborativo. O JLPT não publica lista oficial.
- **Coreano:** padrões de 1 a 4 comparados com as listas do [TOPIK Guide](https://www.topikguide.com/complete-topik-grammar-list-beginner-level-with-explanations/), que só separam iniciante de [intermediário](https://www.topikguide.com/topik-intermediate-grammar-list/). **É o mapa com níveis menos confiáveis.**
- **Chinês:** gramática de 1 a 6 comparada com o [Mandarin Temple](https://mandarintemple.com/chinese-grammar/hsk-1), que diz seguir o programa do HSK 3.0 de novembro de 2025; o programa oficial não foi conferido.
- **Sem comparação com fonte:** os níveis mais altos, o vocabulário, a escrita, a pronúncia e as situações.

## Em aberto (decisão de Matheus)

- Quem revisa o mapa de inglês e os próximos, e quando.
- Se a checklist de habilidades entra já na base (pelo desenho acima, fica para depois do mapa).
