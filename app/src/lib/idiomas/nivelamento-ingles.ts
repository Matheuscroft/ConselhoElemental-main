/**
 * Perguntas do nivelamento de inglês (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Seis blocos de doze perguntas, do A1 ao C2 (o teste sorteia seis de cada bloco, então refazer traz perguntas novas), cada uma ligada a um tópico do mapa (no C2 há só seis tópicos, então ali cada um aparece duas vezes). Critério de escrita: uma só resposta
 * correta em inglês padrão, sem pegadinha de uso regional, e as erradas são erros que quem aprende costuma cometer.
 * Cada linha traz a certa primeiro; o código a coloca num lugar fixo (conferível nos testes), para a certa não ficar
 * sempre na mesma letra.
 */
import type { NivelDe } from './mapa';

type Nivel = NivelDe<'cefr'>;

export interface PerguntaDeNivel {
  id: string;
  nivel: Nivel;
  /** O tópico do mapa que a pergunta confere. */
  topicoId: string;
  enunciado: string;
  /** Sempre quatro. */
  opcoes: readonly [string, string, string, string];
  /** O lugar da resposta certa em `opcoes`. */
  certa: 0 | 1 | 2 | 3;
  /** Mostrada no resultado, em português. */
  explicacao: string;
}

type Linha = [topico: string, enunciado: string, certa: string, erradas: [string, string, string], explicacao: string];

const BLOCOS: readonly (readonly [Nivel, readonly Linha[]])[] = [
  ['A1', [
    ['to-be', 'My brothers ___ at school now.', 'are', ['is', 'am', 'be'], 'O sujeito está no plural, então o verbo to be vai para are.'],
    ['present-simple', 'She ___ coffee every morning.', 'drinks', ['drink', 'drinking', 'is drink'], 'No presente simples, com he, she e it, o verbo ganha -s.'],
    ['articles-basic', 'She is ___ engineer.', 'an', ['a', 'some', 'many'], 'Engineer começa com som de vogal, então usa an. Some e many não combinam com um só.'],
    ['there-is', '___ two parks near my house.', 'There are', ['There is', 'It is', 'They are'], 'Para dizer que existem dois parques, usa there are. They are não serve para dizer que algo existe.'],
    ['v-family', "My mother's sister is my ___.", 'aunt', ['uncle', 'cousin', 'niece'], 'Aunt é tia. Uncle é tio, cousin é primo e niece é sobrinha.'],
    ['can', 'I ___ speak French, but I can speak Spanish.', "can't", ["don't can", 'not can', 'no can'], "A negação de can é can't (ou cannot). Não se usa do com can."],
    ['pronouns', 'I like Tom. I see ___ every day.', 'him', ['he', 'his', 'himself'], 'Depois do verbo, usa-se o pronome objeto: him. He é sujeito e his indica posse.'],
    ['v-numbers-time', 'The day after Monday is ___.', 'Tuesday', ['Sunday', 'Wednesday', 'Friday'], 'Tuesday é terça-feira, o dia depois de segunda.'],
    ['plurals', 'There are three ___ in the garden.', 'children', ['childs', 'childrens', 'child'], 'O plural irregular de child é children.'],
    ['frequency-adverbs', 'I ___ drink tea after dinner. I drink it every day.', 'always', ['never', 'rarely', 'sometimes'], 'Quem faz algo todos os dias faz always. Never, rarely e sometimes dizem o contrário.'],
    ['questions-basic', '___ do you live? In Lisbon.', 'Where', ['Who', 'When', 'What'], 'A resposta é um lugar (em Lisboa), então a pergunta usa where.'],
    ['v-clothes-colours', 'You wear ___ on your hands when it is cold.', 'gloves', ['socks', 'boots', 'hats'], 'Gloves são luvas. Socks e boots vão nos pés, e hats na cabeça.'],
  ]],
  ['A2', [
    ['past-simple', 'Yesterday we ___ to the cinema.', 'went', ['go', 'goes', 'gone'], 'Yesterday pede o passado, e o passado de go é went. Gone é o particípio.'],
    ['comparatives', 'This book is ___ than that one.', 'more interesting', ['interestinger', 'most interesting', 'as interesting'], 'Adjetivos longos formam o comparativo com more, e a comparação usa than.'],
    ['countable-uncountable', "We don't have ___ milk.", 'any', ['many', 'a', 'few'], 'Milk não é contável. Na negação, usa-se any. Many e few são para coisas contáveis, e a não vai com milk.'],
    ['going-to', 'Look at those clouds! It ___ rain.', 'is going to', ['will going', 'goes to', 'going to'], 'Há um sinal agora de que vai acontecer, então usa be going to, e o verbo to be precisa aparecer.'],
    ['v-weather', "It's very ___ today; I need my umbrella.", 'rainy', ['sunny', 'dry', 'hot'], 'Quem precisa de guarda-chuva está num dia chuvoso, rainy.'],
    ['first-conditional', 'If it ___ tomorrow, we will stay at home.', 'rains', ['will rain', 'rain', 'rained'], 'Na primeira condicional, a parte com if fica no presente simples, mesmo falando do futuro.'],
    ['superlatives', 'Mount Everest is ___ mountain in the world.', 'the highest', ['higher', 'highest', 'the most high'], 'O superlativo de adjetivos curtos leva the e -est: the highest.'],
    ['present-perfect-experience', 'Have you ever ___ sushi?', 'eaten', ['ate', 'eat', 'eating'], 'Depois de have, usa-se o particípio passado: eaten.'],
    ['have-to-must', 'You ___ wear a seatbelt in the car. It is the law.', 'must', ['may', 'can', 'would'], 'Para obrigação imposta por lei, usa must (ou have to). May e can dão permissão.'],
    ['time-clauses', 'Call me ___ you arrive at the station.', 'when', ['while', 'during', 'since'], 'When liga duas ações em sequência. While pede uma ação em andamento, e during e since não abrem uma oração assim.'],
    ['v-health', 'I have a terrible ___. I need some medicine for my head.', 'headache', ['toothache', 'backache', 'earache'], 'Headache é dor de cabeça, a que o remédio para a cabeça indica.'],
    ['too-enough', 'She is not old ___ to drive.', 'enough', ['too', 'very', 'much'], 'Enough vem depois do adjetivo: old enough, velha o bastante.'],
  ]],
  ['B1', [
    ['present-perfect-adverbs', 'I have lived here ___ 2019.', 'since', ['for', 'from', 'during'], 'Since marca o ponto de partida (2019). For marcaria a duração, como for five years.'],
    ['second-conditional', 'If I ___ more money, I would travel more.', 'had', ['have', 'would have', 'will have'], 'Na segunda condicional, a parte com if usa o passado simples e a outra usa would.'],
    ['passive-simple', 'The bridge ___ in 1990.', 'was built', ['built', 'is built', 'has built'], 'A ponte recebe a ação (foi construída), então é voz passiva; 1990 pede o passado.'],
    ['relative-defining', 'The woman ___ lives next door is a doctor.', 'who', ['which', 'whose', 'whom'], 'Para pessoas que são sujeito da oração, usa who. Whose indica posse e whom não é sujeito.'],
    ['v-collocations-basic', 'She ___ a mistake in the exam.', 'made', ['did', 'had', 'took'], 'A combinação correta é make a mistake. Do a mistake não se usa.'],
    ['reported-statements', '"I will call you tomorrow," he said. → He said he ___ call me the next day.', 'would', ['will', 'is going to', 'calls'], 'Na fala indireta o verbo recua: will vira would, e the next day pede esse recuo.'],
    ['past-perfect', 'When we arrived, the film ___ already started.', 'had', ['has', 'was', 'have'], 'A ação anterior a outra no passado usa o past perfect: had already started.'],
    ['question-tags', 'You live in Rome, ___?', "don't you", ["aren't you", 'do you', "haven't you"], "A frase é afirmativa no presente simples, então o tag é negativo com do: don't you?"],
    ['dependent-prepositions', 'She is good ___ playing the piano.', 'at', ['in', 'on', 'for'], 'A combinação é good at.'],
    ['gerund-after-preposition', 'He left without ___ goodbye.', 'saying', ['say', 'to say', 'said'], 'Depois de preposição, o verbo vai para -ing: without saying.'],
    ['v-false-friends', 'In English, "to pretend" means ___.', 'to act as if something is true', ['to intend', 'to hope', 'to demand'], 'Pretend é fingir. A ideia de pretender, ter a intenção, é intend.'],
    ['permission-obligation', 'In this country you ___ drive until you are 18.', "aren't allowed to", ["don't have to", "mustn't to", "can't to"], "Aren't allowed to diz que é proibido. Don't have to diria que não é obrigatório, e os outros estão mal formados."],
  ]],
  ['B2', [
    ['third-conditional', 'If she ___ the train, she would have arrived on time.', "hadn't missed", ["didn't miss", "wouldn't have missed", "hasn't missed"], 'Na terceira condicional, a parte com if usa o past perfect (had + particípio).'],
    ['wish-if-only', "I wish I ___ speak Japanese, but I can't.", 'could', ['can', 'would', 'will'], 'Wish sobre o presente pede o passado: can vira could.'],
    ['modals-past-deduction', 'The lights are off. They ___ gone to bed.', 'must have', ['must has', 'must to have', 'must be'], 'Para concluir algo sobre o passado, usa must have + particípio. Depois de modal, o verbo não varia.'],
    ['v-idioms-common', "He's been working day and night. I think he's ___ the midnight oil.", 'burning', ['lighting', 'using', 'spending'], 'Burn the midnight oil é a expressão para trabalhar até muito tarde.'],
    ['passive-reporting', 'He is said ___ the richest man in the town.', 'to be', ['being', 'that is', 'to being'], 'A estrutura é is said + to + verbo: he is said to be.'],
    ['contrast-advanced', '___ the heavy rain, the match went ahead.', 'Despite', ['Although', 'However', 'Whereas'], 'Despite vem antes de um substantivo (the heavy rain). Although pediria uma oração completa.'],
    ['future-perfect', 'By the time you read this, I ___ already left.', 'will have', ['will', 'have', 'would'], 'Algo que estará concluído antes de um momento futuro usa will have + particípio.'],
    ['modals-past-regret', 'I failed the exam. I ___ studied harder.', 'should have', ['must have', 'might have', 'shall have'], 'Para lamentar o que não foi feito, usa should have + particípio.'],
    ['mixed-conditionals', 'If I had taken that job, I ___ in London now.', 'would be living', ['would have lived', 'will live', 'lived'], 'Uma condição do passado com resultado no presente (now) usa would + verbo no presente.'],
    ['be-used-to', "I've lived in the UK for a year, so I'm ___ driving on the left.", 'used to', ['use to', 'used', 'using to'], 'Be used to + -ing quer dizer estar acostumado. Use to sozinho não combina com be.'],
    ['reporting-verbs', 'She ___ him of stealing the money.', 'accused', ['blamed', 'told', 'said'], 'Accuse someone of + -ing é a estrutura. Blame usa for, e tell e say não combinam com of.'],
    ['v-collocations-advanced', 'The company has ___ a significant profit this year.', 'made', ['done', 'taken', 'put'], 'A combinação é make a profit.'],
  ]],
  ['C1', [
    ['inversion-negative', 'Never ___ such a beautiful sunset.', 'have I seen', ['I have seen', 'I saw', 'did I seen'], 'Depois de never no início da frase, o auxiliar vem antes do sujeito: have I seen.'],
    ['inversion-conditionals', '___ you need any help, please call me.', 'Should', ['Would', 'Might', 'Did'], 'Should you need equivale a if you need e é a forma formal sem o if.'],
    ['cleft-sentences', '___ I really need is a long holiday.', 'What', ['That', 'Which', 'It'], 'What I need is... é a estrutura que destaca o que se precisa.'],
    ['participle-clauses', '___ the door, she realised she had forgotten her keys.', 'Having locked', ['Having been locked', 'Locked', 'Been locking'], 'A ação de trancar veio antes e quem tranca é ela: having locked.'],
    ['v-connotation', 'Which word has the most negative meaning for someone who does not like spending money?', 'stingy', ['thrifty', 'economical', 'frugal'], 'Stingy é pejorativo (sovina). Thrifty, economical e frugal são elogios ou neutros.'],
    ['unreal-past', "It's high time you ___ about your future.", 'thought', ['think', 'will think', 'have thought'], "Depois de it's high time, usa-se o passado simples, mesmo falando do presente."],
    ['emphatic-do', 'I know you think I forgot, but I ___ remember to lock the door.', 'did', ['do', 'was', 'had'], 'Did + verbo enfatiza: eu lembrei, sim. É o passado, então did.'],
    ['cohesion', 'The results were poor; ___, the team decided to continue the project.', 'nevertheless', ['therefore', 'moreover', 'consequently'], 'Nevertheless marca contraste (mesmo assim). Therefore e consequently dariam a consequência, e moreover soma.'],
    ['hedging', 'Which sentence is the most cautious?', 'It could be argued that prices may rise.', ['Prices will rise.', 'Prices are certain to rise.', 'Prices must rise.'], 'Could be argued e may suavizam a afirmação, o que chamamos de hedging. As outras são firmes.'],
    ['v-academic', 'The study aims to ___ the effect of sleep on memory.', 'investigate', ['invent', 'imply', 'insist'], 'Investigate é investigar, estudar. Invent é inventar, imply é sugerir e insist é insistir.'],
    ['v-informal', `In British informal English, "I'm knackered" means ___.`, "I'm very tired", ["I'm very angry", "I'm very hungry", "I'm very happy"], 'Knackered é gíria britânica para exausto.'],
    ['passive-advanced', 'He ___ to have been born in Spain.', 'is believed', ['believes', 'is believing', 'was believing'], 'A estrutura é is believed to have been: acredita-se que ele nasceu na Espanha.'],
  ]],
  ['C2', [
    ['full-inversion', 'Here ___ the results of the survey.', 'come', ['comes', 'is coming', 'to come'], 'Depois de here no início, o verbo vem antes do sujeito e concorda com ele: the results (plural), então come.'],
    ['so-such-inversion', 'So ___ that everyone left the room.', 'loud was the noise', ['was the noise loud', 'the noise was loud', 'loud the noise was'], 'Com so + adjetivo no início, a ordem se inverte: So loud was the noise that...'],
    ['formal-literary', 'Little ___ she know that the letter would change her life.', 'did', ['does', 'had', 'was'], 'Little did she know é a forma literária; o auxiliar did vem antes do sujeito.'],
    ['register-control', 'Which word completes the sentence in the most formal register? We regret to ___ you that the post has been filled.', 'inform', ['tell', 'let', 'say'], 'Inform é o registro mais formal. Tell também é correto, mas é neutro.'],
    ['v-wordplay', '"Time flies like an arrow; fruit flies like a banana." The joke works because "flies" is ___.', 'both a verb and a noun', ['always a noun', 'an adjective', 'a preposition'], 'Na primeira parte, flies é verbo (voa). Na segunda, fruit flies é substantivo (moscas-das-frutas).'],
    ['v-culture', '"To meet your Waterloo" means to ___.', 'suffer a decisive defeat', ['win a great victory', 'travel to Belgium', 'make a lasting friend'], 'Waterloo foi a derrota final de Napoleão; a expressão diz sofrer uma derrota decisiva.'],
    ['full-inversion', 'Out of the cave ___ a huge bear.', 'came', ['come', 'coming', 'to come'], 'Com uma expressão de lugar no início, o verbo vem antes do sujeito: came a huge bear.'],
    ['so-such-inversion', 'Such ___ his anger that he could not speak.', 'was', ['were', 'did', 'had'], 'Such + was + sujeito é a inversão. O sujeito his anger é singular, então was.'],
    ['formal-literary', 'Not until the next morning ___ the damage.', 'did they discover', ['they discovered', 'they did discover', 'discovered they'], 'Depois de not until no início, o auxiliar vem antes do sujeito: did they discover.'],
    ['register-control', 'Which is the most informal way to say "I do not agree"?', 'No way!', ['I beg to differ.', 'I am afraid I cannot concur.', 'I hold a different view.'], 'No way! é coloquial. As outras são educadas e formais.'],
    ['v-wordplay', '"I used to be a banker, but I lost interest." The humour comes from the double meaning of ___.', 'interest', ['banker', 'used', 'lost'], 'Interest é interesse e também juros, o que casa com banker.'],
    ['v-culture', 'Someone who is "a Scrooge" is ___.', 'mean with money', ['very generous', 'always cheerful', 'extremely brave'], 'Scrooge é o avarento do conto de Natal de Dickens.'],
  ]],
];

/** Onde cada certa cai: uma volta fixa pelas quatro letras, para cada uma ser a certa o mesmo tanto de vezes. */
const lugarDaCerta = (indice: number): 0 | 1 | 2 | 3 => ((indice * 3 + 1) % 4) as 0 | 1 | 2 | 3;

export const PERGUNTAS_DE_NIVEL_INGLES: readonly PerguntaDeNivel[] = BLOCOS.flatMap(([nivel, linhas], bloco) => linhas.map(([topico, enunciado, certa, erradas, explicacao], i) => {
  const indice = bloco * 12 + i, lugar = lugarDaCerta(indice);
  const opcoes = [...erradas];
  opcoes.splice(lugar, 0, certa);
  return { id: `en-nivel-${nivel.toLowerCase()}-${i + 1}`, nivel, topicoId: `en-${topico}`, enunciado, opcoes: opcoes as unknown as PerguntaDeNivel['opcoes'], certa: lugar, explicacao };
}));
