/**
 * Mapa do italiano (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Os níveis são aproximados. A gramática de A1 a B2 foi comparada com o sílabo de italiano da Universidade de Gênova
 * (Centro Linguístico). O C1, o C2, o vocabulário, a pronúncia e as situações são proposta do app, sem essa
 * comparação. Onde o app e a fonte divergem, `conferir` diz como.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'cefr'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'cefr'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `it-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_ITALIANO: MapaDeIdioma<'cefr'> = {
  idioma: 'it',
  nome: 'Italiano',
  escala: 'cefr',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', 'A1', [
      ['pronomi-soggetto', 'Pronomi soggetto, tu e Lei', 'Quem faz, e o tratamento formal', 'Lei è di qui?'],
      ['nomi', 'Genere e numero dei nomi', 'Os finais -o, -a, -e e seus plurais', 'il libro, i libri; la chiave, le chiavi'],
      ['articoli', 'Articoli: il, lo, la, un, uno', 'Qual artigo vai antes de cada som', 'lo studente, gli amici'],
      ['aggettivi', 'Aggettivi e accordo', 'Combinar com o nome, e o caso de bello', 'una bella casa, un bel posto'],
      ['essere-avere', 'Essere e avere', 'Os dois verbos de base', 'Ho trent’anni. Sono brasiliano.'],
      ['presente-regolare', 'Presente: verbi regolari', 'As três conjugações, com -isc-', 'Abito qui e capisco un po’.'],
      ['presente-irregolare', 'Presente: verbi irregolari', 'Andare, dare, dire, fare, stare, uscire, venire', 'Vado a piedi. Che fai?'],
      ['modali', 'Dovere, potere, volere, sapere', 'Obrigação, possibilidade, vontade e saber', 'Posso entrare?'],
      ['riflessivi', 'Verbi riflessivi', 'O que se faz consigo', 'Mi alzo alle sette.'],
      ['piacere', 'Mi piace, mi piacciono', 'O que agrada vira o sujeito', 'Mi piacciono i gatti.'],
      ['c-e', 'C’è e ci sono', 'Dizer que algo existe ou há', 'C’è un bar qui vicino?'],
      ['stare-gerundio', 'Stare + gerundio, stare per', 'Está fazendo e está para fazer', 'Sto mangiando. Sto per uscire.'],
      ['preposizioni-luogo', 'Preposizioni: in, a, da', 'Onde se está e para onde se vai', 'Vado in Italia, a Roma, dal medico.'],
    ]),
    ...bloco('gramatica', 'A2', [
      ['passato-prossimo', 'Passato prossimo: essere o avere', 'O passado e a escolha do auxiliar', 'Sono andato. Ho mangiato.', 'O sílabo de Gênova já mostra no A1 só para reconhecer.'],
      ['participi', 'Participi passati irregolari', 'Fatto, detto, visto, preso', 'Che cosa hai fatto?'],
      ['imperfetto', 'Imperfetto', 'Como era e o que se fazia sempre', 'Da piccolo giocavo fuori.'],
      ['passato-imperfetto', 'Passato prossimo o imperfetto', 'Fato pontual ou cenário', 'Dormivo quando hai chiamato.'],
      ['preposizioni-articolate', 'Preposizioni articolate', 'A preposição grudada no artigo', 'nel parco, sul tavolo, dello zio'],
      ['preposizioni-tempo', 'Preposizioni di tempo e luogo', 'Su, tra, fra, per, da quando', 'Torno tra un’ora.'],
      ['possessivi', 'Possessivi, anche in famiglia', 'Com artigo, menos com parente no singular', 'la mia casa, mia madre'],
      ['dimostrativi', 'Questo e quello', 'Perto e longe', 'Quel palazzo è antico.'],
      ['pronomi-diretti', 'Pronomi diretti', 'Trocar a coisa por pronome', 'Il caffè? Lo prendo dopo.'],
      ['ci-vuole', 'Ci vuole, ci vogliono', 'Quanto tempo ou o que é preciso', 'Ci vogliono due ore.'],
      ['avverbi-tempo', 'Prima, poi, mentre, allora', 'Ordenar acontecimentos', 'Prima studio, poi esco.'],
    ]),
    ...bloco('gramatica', 'B1', [
      ['pronomi-indiretti', 'Pronomi indiretti', 'A quem se faz', 'Gli ho scritto ieri.', 'O sílabo de Gênova já mostra no A1 e no A2 para reconhecer.'],
      ['ne', 'La particella ne', 'Quantidade e assunto, sem igual no português', 'Quanti ne vuoi? Ne prendo due.'],
      ['futuro', 'Futuro semplice', 'Planos, promessas e suposição', 'Saranno le otto.'],
      ['futuro-anteriore', 'Futuro anteriore', 'O que já terá acontecido', 'Quando avrò finito, ti chiamo.'],
      ['periodo-ipotetico-1', 'Periodo ipotetico del I tipo', 'O que vai acontecer se', 'Se piove, resto a casa.'],
      ['condizionale-presente', 'Condizionale presente', 'Desejo, conselho e pedido educado', 'Vorrei un caffè.'],
      ['condizionale-passato', 'Condizionale passato', 'O que teria feito', 'Sarei venuto volentieri.'],
      ['imperativo', 'Imperativo, anche con pronomi', 'Instruções, informais e formais', 'Dimmi. Si accomodi.', 'O sílabo de Gênova começa a mostrar no A1.'],
      ['si-impersonale', 'Si impersonale e passivante', 'Falar sem dizer quem faz', 'In Italia si mangia bene.'],
      ['comparativi', 'Comparativi e superlativi', 'Mais que, tão quanto, o mais, e os irregulares', 'È il migliore di tutti.'],
      ['relativi', 'Pronomi relativi: che, cui, il quale', 'Ligar duas frases', 'La città in cui vivo.'],
      ['indefiniti', 'Indefiniti: ogni, qualche, nessuno', 'Cada, algum, ninguém', 'Ho qualche dubbio.'],
      ['verbi-aspettuali', 'Cominciare a, smettere di, riuscire a', 'Começar, parar e conseguir', 'Non riesco a dormire.'],
      ['fare-lasciare', 'Fare e lasciare + infinito', 'Mandar fazer e deixar', 'Mi fai ridere.'],
    ]),
    ...bloco('gramatica', 'B2', [
      ['trapassato-prossimo', 'Trapassato prossimo', 'O passado antes do passado', 'Ero già uscito.'],
      ['congiuntivo-presente-passato', 'Congiuntivo presente e passato', 'Opinião, dúvida e desejo', 'Credo che sia tardi.', 'O sílabo de Gênova já mostra o presente no B1 para reconhecer.'],
      ['congiuntivo-imperfetto', 'Congiuntivo imperfetto e trapassato', 'O mesmo, no passado', 'Pensavo che fosse tuo.'],
      ['indicativo-congiuntivo', 'Indicativo o congiuntivo', 'O que pede cada modo', 'So che viene. Spero che venga.'],
      ['periodo-ipotetico-2', 'Periodo ipotetico del II tipo', 'Situação imaginária', 'Se avessi tempo, viaggerei.'],
      ['concordanza', 'Concordanza dei tempi', 'Que tempo vem depois de qual', 'Disse che sarebbe venuto.'],
      ['discorso-indiretto', 'Discorso indiretto', 'Contar o que disseram', 'Mi ha chiesto dove abitassi.'],
      ['pronomi-combinati', 'Pronomi combinati', 'Dois pronomes juntos', 'Glielo porto domani.'],
      ['passivo', 'Forma passiva', 'Foco no que sofreu a ação', 'La legge è stata approvata.'],
      ['gerundio', 'Gerundio presente e passato', 'Tempo, causa e condição numa palavra', 'Avendo finito, sono uscito.'],
      ['infinito', 'Infinito presente e passato', 'O verbo como substantivo', 'Dopo aver mangiato, riposo.'],
      ['congiunzioni', 'Congiunzioni con indicativo e congiuntivo', 'Benché, affinché, nonostante', 'Benché piova, esco.'],
    ]),
    ...bloco('gramatica', 'C1', [
      ['periodo-ipotetico-3', 'Periodo ipotetico del III tipo e misto', 'O que teria acontecido se', 'Se l’avessi saputo, sarei venuto.'],
      ['passato-remoto', 'Passato remoto', 'O passado dos livros e de parte da Itália', 'Dante nacque a Firenze.'],
      ['passivo-venire-andare', 'Passivo con venire e andare', 'Outras passivas', 'Il modulo va firmato.'],
      ['frasi-scisse', 'Frasi scisse e dislocazioni', 'Destacar uma parte da frase', 'Il pane, lo compro io.'],
      ['pronominali', 'Verbi pronominali: cavarsela, andarsene', 'Verbos com ci, ne e la grudados', 'Me ne vado. Ce la faccio.'],
      ['connettivi', 'Connettivi testuali', 'Costurar um texto longo', 'Tuttavia, d’altronde, dunque.'],
      ['nominalizzazione', 'Nominalizzazione', 'Verbo que vira substantivo no texto formal', 'L’aumento dei prezzi preoccupa.'],
    ]),
    ...bloco('gramatica', 'C2', [
      ['forme-letterarie', 'Forme letterarie e burocratiche', 'Congiunções raras e o italiano de repartição', 'Qualora lo desideri…'],
      ['variazione', 'Variazione regionale e parlata', 'O que muda na fala de cada região', 'A me mi pare.'],
      ['registro-control', 'Cambiare registro', 'A mesma ideia em tons diferentes', 'La prego di scusarmi… / Scusa, eh.'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', 'A1', [
      ['v-dati', 'Dati personali', 'Nome, idade, país, profissão', 'cognome, celibe, indirizzo'],
      ['v-numeri', 'Numeri, date e ore', 'Números, horas, dias e meses', 'le nove e un quarto'],
      ['v-famiglia', 'Famiglia e persone', 'Família e aparência', 'nipote, alto, capelli ricci'],
      ['v-casa', 'La casa', 'Cômodos e móveis', 'cucina, scaffale, di sopra'],
      ['v-cibo', 'Cibo e bevande', 'Comida, bebida e refeições', 'colazione, cucchiaio, sete'],
      ['v-citta', 'La città e i trasporti', 'Lugares, ruas e como chegar', 'incrocio, fermata, semaforo'],
    ]),
    ...bloco('vocabulario', 'A2', [
      ['v-viaggi', 'Viaggi e vacanze', 'Viagem, hospedagem e passeios', 'biglietto, binario, valigia'],
      ['v-spesa', 'Spesa e soldi', 'Compras, preço e pagamento', 'sconto, resto, scontrino'],
      ['v-salute', 'Il corpo e la salute', 'Corpo, sintomas e remédios', 'raffreddore, febbre, farmacia'],
      ['v-tempo-libero', 'Sport e tempo libero', 'Lazer, esporte e música', 'calcio, palestra, gita'],
      ['v-falsi-amici', 'Falsi amici', 'Parecem português e não são', 'burro, salire, squisito, guardare'],
    ]),
    ...bloco('vocabulario', 'B1', [
      ['v-sentimenti', 'Sentimenti e carattere', 'Emoções e jeito de ser', 'arrabbiato, timido, entusiasta'],
      ['v-lavoro', 'Lavoro e studio', 'Emprego, currículo e curso', 'colloquio, laurea, stipendio'],
      ['v-ambiente', 'Ambiente', 'Clima, poluição e reciclagem', 'raccolta differenziata, riciclo'],
      ['v-media', 'Notizie, cinema e televisione', 'Notícias, filmes e séries', 'telegiornale, trama, puntata'],
      ['v-collocazioni', 'Fare, dare, prendere, mettere', 'Que verbo anda com que palavra', 'fare la doccia, dare una mano'],
      ['v-formazione', 'Prefissi e suffissi', 'Formar palavras a partir de outras', 'inutile, sfortunato, casetta'],
    ]),
    ...bloco('vocabulario', 'B2', [
      ['v-economia', 'Economia e azienda', 'Negócios, finanças e reuniões', 'fatturato, assumere, rimborso'],
      ['v-politica', 'Politica e giustizia', 'Governo, leis e voto', 'legge, tribunale, elezioni'],
      ['v-tecnologia', 'Tecnologia e comunicazione', 'Aparelhos, redes e siglas', 'scaricare, connessione'],
      ['v-arte', 'Arte e cultura', 'Mostras, períodos e crítica', 'mostra, affresco, restauro'],
      ['v-modi-di-dire', 'Modi di dire e proverbi', 'Expressões que todo mundo usa', 'in bocca al lupo, non vedo l’ora'],
    ]),
    ...bloco('vocabulario', 'C1', [
      ['v-accademico', 'Lessico accademico', 'Artigos, relatórios e ensaios', 'ambito, pertanto, ovvero'],
      ['v-colloquiale', 'Italiano colloquiale', 'Conversa entre amigos e internet', 'boh, figata, mica'],
      ['v-sfumature', 'Sfumature e connotazione', 'Palavras próximas com peso diferente', 'magro, snello, secco'],
      ['v-gesti', 'Gesti e segnali discorsivi', 'O que se diz com a mão e com uma sílaba', 'ma dai, insomma, figurati'],
    ]),
    ...bloco('vocabulario', 'C2', [
      ['v-riferimenti', 'Riferimenti culturali e citazioni', 'Alusões a livros, filmes e história', 'fare il don Abbondio'],
      ['v-umorismo', 'Ironia e giochi di parole', 'Duplo sentido e ironia', 'doppio senso, battuta'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', 'A1', [
      ['p-alfabeto', 'Alfabeto e spelling', 'Soletrar nome e e-mail', 'acca, i lunga, kappa, ipsilon'],
      ['p-c-g', 'C e G', 'Quando o som é duro ou chiado', 'casa, cena; gatto, giro; chi, ghiaccio'],
      ['p-doppie', 'Consonanti doppie', 'A consoante longa muda a palavra', 'nono e nonno, pala e palla'],
      ['p-gli-gn', 'Gli e gn', 'Parecidos com lh e nh', 'famiglia, bagno'],
      ['p-finale', 'Vocali finali', 'O e no fim não vira "i", nem o o vira "u"', 'latte, vino'],
    ]),
    ...bloco('pronuncia', 'A2', [
      ['p-d-t', 'D e T senza fricativa', 'Di e ti não viram "dji" e "tchi"', 'dire, tipo'],
      ['p-l-r', 'L e R', 'O l no fim da sílaba não vira "u", e o r vibra', 'alto, Roma'],
      ['p-z-sc', 'Z e SC', 'Os dois sons do z e o chiado de sci', 'pizza, zero, uscire'],
      ['p-accento', 'Accento tonico', 'A sílaba forte, que quase nunca é escrita', 'città, telefono, farmacia'],
    ]),
    ...bloco('pronuncia', 'B1', [
      ['p-nasali', 'Senza nasali', 'Não nasalizar a vogal antes de m e n', 'pane, campo'],
      ['p-intonazione', 'Intonazione', 'Perguntar, afirmar e exclamar', 'Vieni? Vieni. Vieni!'],
    ]),
    ...bloco('pronuncia', 'B2', [
      ['p-raddoppiamento', 'Raddoppiamento tra parole', 'Consoante que se alonga de uma palavra para outra', 'a casa, tre cani'],
      ['p-accenti', 'Accenti regionali', 'Como se fala no norte, no centro e no sul', 'bene, perché'],
    ]),
    ...bloco('pronuncia', 'C1', [
      ['p-intenzione', 'Intonazione e intenzione', 'Mostrar ironia, dúvida ou surpresa', 'Ah, sì? Ah, sì.'],
    ]),
    // Situações
    ...bloco('situacoes', 'A1', [
      ['s-presentarmi', 'Me apresentar', 'Dizer quem é, de onde vem e o que faz', 'Ciao, mi chiamo Leo. Sono brasiliano.'],
      ['s-ordinare', 'Pedir comida e bebida', 'Café, restaurante e conta', 'Il conto, per favore.'],
      ['s-ripetere', 'Pedir para repetir', 'Dizer que não entendeu', 'Scusi, può ripetere?'],
      ['s-comprare', 'Comprar e perguntar o preço', 'Loja e mercado', 'Quanto costa?'],
    ]),
    ...bloco('situacoes', 'A2', [
      ['s-indicazioni', 'Pedir e dar direções', 'Achar um lugar na cidade', 'Vada dritto e giri a destra.'],
      ['s-viaggio', 'Aeroporto, trem e hotel', 'Embarque, passagem e quarto', 'Ho una prenotazione.'],
      ['s-medico', 'Explicar um sintoma', 'Médico e farmácia', 'Ho mal di gola.'],
      ['s-invito', 'Combinar um programa', 'Convidar, aceitar e recusar', 'Sei libero sabato?'],
    ]),
    ...bloco('situacoes', 'B1', [
      ['s-racconto', 'Contar uma história', 'O que aconteceu, em ordem', 'Non sai cosa mi è successo.'],
      ['s-opinione', 'Dar opinião e discordar', 'Dizer o que pensa e por quê', 'Capisco, però secondo me…'],
      ['s-telefono', 'Falar ao telefone', 'Sem ver quem está falando', 'Pronto, chi parla?'],
      ['s-reclamo', 'Reclamar e resolver', 'Serviço ruim, cobrança errada', 'Vorrei un rimborso.'],
      ['s-email', 'E-mail formal', 'Pedir informação ou se candidatar', 'Le scrivo per chiedere…'],
    ]),
    ...bloco('situacoes', 'B2', [
      ['s-colloquio', 'Entrevista de emprego', 'Falar da experiência e responder na hora', 'Nel mio ultimo lavoro…'],
      ['s-riunione', 'Reunião e apresentação', 'Apresentar, interromper e negociar', 'Posso aggiungere una cosa?'],
      ['s-saggio', 'Texto de opinião', 'Argumentos dos dois lados e conclusão', 'In conclusione, ritengo che…'],
      ['s-film', 'Ver filme sem legenda', 'Acompanhar a fala em velocidade normal', 'Che cosa ha detto?'],
    ]),
    ...bloco('situacoes', 'C1', [
      ['s-dibattito', 'Debater um tema difícil', 'Defender, ceder e rebater', 'Hai ragione in parte, tuttavia…'],
      ['s-relazione', 'Escrever relatório ou artigo', 'Texto longo, claro e bem organizado', 'I dati indicano che…'],
      ['s-conferenza', 'Acompanhar aula ou palestra', 'Entender sem roteiro e tomar notas', 'Il relatore lascia intendere che…'],
    ]),
    ...bloco('situacoes', 'C2', [
      ['s-mediare', 'Resumir e mediar', 'Explicar a alguém o que outros disseram', 'Quello che intende è…'],
      ['s-letteratura', 'Ler literatura no original', 'Estilo, ironia e o que fica nas entrelinhas', 'Il narratore non è affidabile.'],
    ]),
  ],
};
