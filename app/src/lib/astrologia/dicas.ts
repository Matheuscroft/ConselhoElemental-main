/**
 * Dicas do dia (ADR-013, fase 4): o céu de hoje e os trânsitos do mapa viram frases curtas de cuidado ou de fluxo,
 * como um horóscopo de reflexão: aponta o aspecto, diz o que ele pode trazer e sugere um gesto. Nada de previsão,
 * saúde, dinheiro ou destino. Textos EM REVISÃO. Nada daqui toca pontos.
 */
import type { AstroId, Posicao } from './astros';
import { nomeDoAstro } from './astros';
import { ASPECTOS, aspectosDosPontos, juntarAspectos, type Aspecto, type CorpoComAspecto, type TipoDeAspecto } from './aspectos';
import type { Ceu } from './ceu';
import { NOME_DO_PONTO_EXTRA, type PontoExtra } from './pontos';
import { temaDoPonto } from './textos';
import type { Transito } from './transitos';
import { indiceDoSigno } from './zodiaco';

export type TomDaDica = 'cuidado' | 'atencao' | 'fluxo';
export interface Dica {
  chave: string;
  tom: TomDaDica;
  /** O conselho, em poucas palavras: "Evite conflitos". */
  titulo: string;
  /** De onde vem: "Marte em quadratura com Saturno". */
  origem: string;
  texto: string;
}

interface Voz { evite: string; excesso: string; aproveite: string; favorece: string; gesto: string }
/** O que cada astro pede, em excesso e em fluxo. */
const VOZ: Record<CorpoComAspecto, Voz> = {
  quiron: { evite: 'Evite se cobrar pelo que ainda dói', excesso: 'sensibilidade à flor da pele e a sensação de não bastar', aproveite: 'Aproveite para cuidar e acolher', favorece: 'escuta, paciência e vontade de ajudar', gesto: 'Vale tratar a si com a gentileza que você daria a um amigo.' },
  lilith: { evite: 'Evite ser do contra só por ser', excesso: 'rebeldia, rejeição e desejos que atropelam o combinado', aproveite: 'Aproveite para dizer o que é verdade para você', favorece: 'franqueza e contato com o que você deseja', gesto: 'Vale nomear o desejo ou o incômodo antes de agir por ele.' },
  sol: { evite: 'Evite se fechar no orgulho', excesso: 'orgulho e vontade de ter razão', aproveite: 'Aproveite para mostrar o que é seu', favorece: 'clareza sobre o que importa e disposição para aparecer', gesto: 'Vale ouvir antes de afirmar e ceder em um ponto sem perder o seu.' },
  lua: { evite: 'Evite reagir no calor da emoção', excesso: 'humor oscilando e coisas pequenas pesando mais', aproveite: 'Aproveite para cuidar de quem importa', favorece: 'sensibilidade para perceber o que você e os outros precisam', gesto: 'Vale esperar a emoção baixar antes de responder.' },
  mercurio: { evite: 'Evite falar ou escrever com pressa', excesso: 'ruídos na conversa, mal-entendidos e respostas atravessadas', aproveite: 'Aproveite para conversar e resolver pendências', favorece: 'raciocínio ágil e facilidade de se explicar', gesto: 'Vale reler antes de enviar e confirmar o que foi combinado.' },
  venus: { evite: 'Evite agradar a qualquer custo', excesso: 'ceder demais e se ressentir em silêncio', aproveite: 'Aproveite para se aproximar das pessoas', favorece: 'gentileza, afeto e vontade de estar junto', gesto: 'Vale dizer com gentileza o que você quer, em vez de ceder calado.' },
  marte: { evite: 'Evite conflitos', excesso: 'pavio curto, atropelos e discussões que crescem por pouco', aproveite: 'Aproveite para agir e tirar tarefas do papel', favorece: 'disposição e coragem para começar', gesto: 'Vale adiar a resposta e gastar a energia em movimento ou numa tarefa.' },
  jupiter: { evite: 'Evite exageros e promessas grandes', excesso: 'promessas maiores do que cabem e esforço subestimado', aproveite: 'Aproveite para planejar em ponto grande', favorece: 'otimismo e abertura para o novo', gesto: 'Vale prometer menos e conferir se cabe na agenda.' },
  saturno: { evite: 'Evite a cobrança dura demais', excesso: 'rigidez, pessimismo e a sensação de que tudo pesa', aproveite: 'Aproveite para organizar e cumprir o combinado', favorece: 'foco, disciplina e paciência com o longo prazo', gesto: 'Vale dividir a tarefa em partes pequenas e se dar uma pausa.' },
  urano: { evite: 'Evite decisões de rompante', excesso: 'imprevistos e vontade de largar tudo de uma vez', aproveite: 'Aproveite para tentar um jeito novo', favorece: 'ideias originais e disposição para mudar a rotina', gesto: 'Vale esperar um dia antes de mudar de rumo.' },
  netuno: { evite: 'Evite decidir no escuro', excesso: 'confusão, idealização e dificuldade de ver as coisas como são', aproveite: 'Aproveite para criar e descansar a mente', favorece: 'imaginação e sensibilidade', gesto: 'Vale pedir uma segunda opinião e deixar o que é importante para depois.' },
  plutao: { evite: 'Evite jogos de poder', excesso: 'intensidade demais, vontade de controlar e velhas feridas voltando', aproveite: 'Aproveite para largar o que já não serve', favorece: 'coragem de olhar fundo e de transformar', gesto: 'Vale perguntar o que você quer controlar e o que dá para soltar.' },
};

/** Quem dá o título da dica: o primeiro da lista que estiver no aspecto. */
const MANDA_NA_TENSAO: readonly CorpoComAspecto[] = ['marte', 'plutao', 'lilith', 'urano', 'saturno', 'quiron', 'netuno', 'mercurio', 'venus', 'jupiter', 'sol', 'lua'];
const MANDA_NO_FLUXO: readonly CorpoComAspecto[] = ['venus', 'jupiter', 'sol', 'mercurio', 'marte', 'lua', 'saturno', 'urano', 'netuno', 'plutao', 'quiron', 'lilith'];
const quemManda = (ordem: readonly CorpoComAspecto[], a: CorpoComAspecto, b: CorpoComAspecto): [CorpoComAspecto, CorpoComAspecto] => ordem.indexOf(a) <= ordem.indexOf(b) ? [a, b] : [b, a];

export const tomDoAspecto = (tipo: TipoDeAspecto): TomDaDica =>
  tipo === 'quadratura' || tipo === 'oposicao' ? 'cuidado' : tipo === 'conjuncao' ? 'atencao' : 'fluxo';

const GESTO: Record<TipoDeAspecto, string> = {
  quadratura: 'Vale fazer uma pausa antes de responder e tratar uma coisa de cada vez.',
  oposicao: 'Vale ouvir o outro lado antes de defender o seu.',
  conjuncao: 'Vale direcionar a energia para uma coisa só.',
  sextil: 'Basta dar o primeiro passo para aproveitar.',
  trigono: 'Vale usar a facilidade sem deixar passar.',
};

/** O texto de um aspecto entre dois astros. O primeiro é o que dá o tom. */
function dicaDoAspecto(a: CorpoComAspecto, b: CorpoComAspecto, tipo: TipoDeAspecto, chave: string, origem: string): Dica {
  const tom = tomDoAspecto(tipo);
  const [primeiro, segundo] = quemManda(tom === 'fluxo' ? MANDA_NO_FLUXO : MANDA_NA_TENSAO, a, b);
  const x = VOZ[primeiro];
  const y = VOZ[segundo];
  if (tom === 'cuidado') {
    return { chave, tom, titulo: x.evite, origem, texto: `Os dois temas se atritam. Pode trazer ${x.excesso}. Do outro lado, ${y.excesso}. ${tipo === 'oposicao' ? `${x.gesto} Vale também ouvir o outro lado antes de defender o seu.` : x.gesto}` };
  }
  if (tom === 'atencao') {
    return { chave, tom, titulo: 'Energia concentrada', origem, texto: `Os dois temas se juntam e agem como um só. Ganham força ${x.favorece} e ${y.favorece}, e também ${x.excesso}. ${GESTO[tipo]}` };
  }
  return { chave, tom, titulo: x.aproveite, origem, texto: `Os dois temas se ajudam. Favorece ${x.favorece} e ${y.favorece}. ${GESTO[tipo]}` };
}

const nomeDoCorpo = (corpo: CorpoComAspecto): string => corpo === 'quiron' || corpo === 'lilith' ? NOME_DO_PONTO_EXTRA[corpo] : nomeDoAstro(corpo);
const tituloDoAspecto = (a: CorpoComAspecto, b: CorpoComAspecto, tipo: TipoDeAspecto): string =>
  `${nomeDoCorpo(a)} em ${ASPECTOS[tipo].nome.toLowerCase()} com ${nomeDoCorpo(b)}`;

/** A Lua muda de signo a cada dois dias e dá o clima do dia. */
const LUA_NO_DIA: readonly [string, string][] = [
  ['Evite decidir no impulso', 'As emoções chegam rápidas e a paciência fica curta. Pode trazer respostas atravessadas e discussões por pouco. Vale respirar antes de responder e gastar a energia em movimento.'],
  ['Vá no seu ritmo', 'A vontade é de calma e conforto, e a pressa incomoda mais que o normal. Pode trazer teimosia e resistência a mudar de plano. Vale buscar algo que dê conforto e não forçar mudanças.'],
  ['Evite dispersar', 'A mente acelera, com muita conversa e pouca profundidade. Pode trazer inquietação e várias coisas começadas. Vale escolher duas prioridades e anotar o resto.'],
  ['Cuide de quem importa', 'A sensibilidade sobe e o humor absorve o clima em volta. Pode trazer mágoa por pouco e vontade de se recolher. Vale dizer o que sente com calma e ficar perto de quem é de confiança.'],
  ['Evite disputar atenção', 'Vem a vontade de brilhar e de ser reconhecido. Pode trazer orgulho ferido e drama desnecessário. Vale elogiar alguém e fazer algo criativo.'],
  ['Evite a cobrança excessiva', 'O olho vai para o detalhe e a vontade é de ajeitar tudo. Pode trazer crítica demais, a si e aos outros. Vale terminar tarefas pequenas e deixar o perfeito de lado.'],
  ['Evite adiar o que precisa ser dito', 'Busca-se harmonia a todo custo. Pode trazer indecisão e dificuldade de dizer não. Vale conversar com calma e dizer a própria preferência.'],
  ['Evite remoer', 'As emoções ficam fundas e reservadas. Pode trazer desconfiança, ciúme e vontade de guardar tudo. Vale escolher uma pessoa para se abrir ou escrever o que sente.'],
  ['Evite prometer demais', 'O ânimo sobe e a vontade é de espaço. Pode trazer franqueza demais e planos grandes demais. Vale sair, aprender algo e conferir se o plano cabe nos dias.'],
  ['Evite se cobrar sem pausa', 'O foco vai para o dever e a emoção fica contida. Pode trazer frieza e a sensação de peso. Vale cumprir uma tarefa importante e reservar um momento de descanso.'],
  ['Respeite o seu espaço', 'Vem a vontade de liberdade e um olhar de fora. Pode trazer distanciamento e teimosia nas próprias ideias. Vale conversar com amigos e testar um jeito diferente.'],
  ['Evite absorver o clima dos outros', 'Sensibilidade e imaginação em alta. Pode trazer confusão, cansaço e vontade de fugir. Vale criar, ouvir música e deixar decisões importantes para outro dia.'],
];

const RETROGRADOS: Partial<Record<AstroId, [string, string]>> = {
  mercurio: ['Revise antes de enviar', 'Com Mercúrio retrógrado, pode haver ruído na comunicação, atrasos e mal-entendidos. Vale reler mensagens, confirmar combinados e retomar o que ficou pendente em vez de começar do zero.'],
  venus: ['Vá devagar nos vínculos', 'Com Vênus retrógrada, os afetos pedem reavaliação, e antigos contatos podem voltar. Vale olhar com calma o que e quem importa antes de decidir.'],
  marte: ['Poupe a energia', 'Com Marte retrógrado, a ação anda mais devagar e a irritação pode se voltar para dentro. Vale rever o plano e não forçar o que não anda.'],
};

const PESSOAIS: readonly CorpoComAspecto[] = ['sol', 'lua', 'mercurio', 'venus', 'marte'];
const ORBE_DA_DICA = 3;
const LIMITE = { cuidado: 2, atencao: 1, fluxo: 2 } as const;

/** As dicas do céu de agora, sem precisar de cadastro: a Lua, os aspectos mais fechados e os retrógrados rápidos. */
export function dicasDoCeu(ceu: Ceu, pontos: readonly PontoExtra[] = []): Dica[] {
  const lua = ceu.posicoes.find(posicao => posicao.id === 'lua')!;
  const [titulo, texto] = LUA_NO_DIA[indiceDoSigno(lua.longitude)];
  const dicas: Dica[] = [{ chave: 'lua-do-dia', tom: 'atencao', titulo, origem: 'Lua do dia', texto }];

  const todos = juntarAspectos<Aspecto<CorpoComAspecto>>(ceu.aspectos, aspectosDosPontos(ceu.posicoes, pontos));
  const candidatos = todos.filter(aspecto => aspecto.orbe <= ORBE_DA_DICA && (PESSOAIS.includes(aspecto.a) || PESSOAIS.includes(aspecto.b)));
  const feitos = { cuidado: 0, atencao: 0, fluxo: 0 };
  const dosAspectos: Dica[] = [];
  for (const aspecto of candidatos) {
    const tom = tomDoAspecto(aspecto.tipo);
    if (feitos[tom] >= LIMITE[tom]) continue;
    feitos[tom] += 1;
    dosAspectos.push(dicaDoAspecto(aspecto.a, aspecto.b, aspecto.tipo, `${aspecto.a}-${aspecto.tipo}-${aspecto.b}`, tituloDoAspecto(aspecto.a, aspecto.b, aspecto.tipo)));
  }
  const ordem: Record<TomDaDica, number> = { cuidado: 0, atencao: 1, fluxo: 2 };
  dicas.push(...dosAspectos.sort((x, y) => ordem[x.tom] - ordem[y.tom]));

  ceu.posicoes.filter((posicao: Posicao) => posicao.retrogrado && RETROGRADOS[posicao.id]).forEach(posicao => {
    const [t, x] = RETROGRADOS[posicao.id]!;
    dicas.push({ chave: `retrogrado-${posicao.id}`, tom: 'cuidado', titulo: t, origem: `${posicao.nome} retrógrado`, texto: x });
  });
  return dicas;
}

const POUCAS_PESSOAIS = 3;

/** As dicas do mapa: os trânsitos em curso, na ordem em que vieram (do mais forte ao mais leve). */
export function dicasDoMapa(transitos: readonly Transito[], nomeDoPonto: (ponto: Transito['ponto']) => string): Dica[] {
  return transitos.filter(t => t.situacao === 'agora').slice(0, POUCAS_PESSOAIS).map(t => {
    const tom = tomDoAspecto(t.tipo);
    const voz = VOZ[t.astro];
    const origem = `${nomeDoCorpo(t.astro)} em ${ASPECTOS[t.tipo].nome.toLowerCase()} com ${['lua', 'venus', 'lilith'].includes(t.ponto) ? 'a sua' : 'o seu'} ${nomeDoPonto(t.ponto)}`;
    const tema = temaDoPonto(t.ponto);
    if (tom === 'cuidado') return { chave: t.chave, tom, titulo: voz.evite, origem, texto: `Pode trazer ${voz.excesso}, e o que está em jogo é ${tema}. ${t.tipo === 'oposicao' ? `${voz.gesto} Vale também ouvir o outro lado antes de defender o seu.` : voz.gesto}` };
    if (tom === 'atencao') return { chave: t.chave, tom, titulo: 'Energia concentrada', origem, texto: `Ganham força ${voz.favorece}, ligados a ${tema}, e também ${voz.excesso}. ${GESTO[t.tipo]}` };
    return { chave: t.chave, tom, titulo: voz.aproveite, origem, texto: `Favorece ${voz.favorece}, ligados a ${tema}. ${GESTO[t.tipo]}` };
  });
}
